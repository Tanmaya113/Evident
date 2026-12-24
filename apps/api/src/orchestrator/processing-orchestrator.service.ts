import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';

import {
  BadRequestException,
  HttpException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { prisma } from '@evident/database';
import { ProcessingStatus, TimelineEventType } from '@evident/shared';

import { SpeechService } from '../speech/speech.service';
import { TranscriptService } from '../transcript/transcript.service';
import { VerificationService } from '../verification/verification.service';
import { SessionService } from '../session/session.service';
import { UserService } from '../user/user.service';
import { StorageProvider } from '../storage/storage.types';
import {
  TranscriptionJobData,
  VerificationJobData,
} from '../queue/interfaces/job.interface';

/** What went wrong, in words that help the user; details go to the log. */
function userMessage(error: Error): string {
  if (error instanceof HttpException && error.getStatus() < 500) {
    return error.message;
  }
  if (/quota|rate.?limit|429|RESOURCE_EXHAUSTED/i.test(error.message)) {
    return 'The AI service has reached its usage limit. Try again later.';
  }
  if (/api.?key|unauthori[sz]ed|permission|\b40[13]\b/i.test(error.message)) {
    return "The AI service rejected this server's key. The administrator needs to fix it.";
  }
  return 'Something went wrong while processing. Please try again.';
}

@Injectable()
export class ProcessingOrchestratorService {
  private readonly logger = new Logger(ProcessingOrchestratorService.name);

  constructor(
    private readonly speechService: SpeechService,
    private readonly transcriptService: TranscriptService,
    private readonly verificationService: VerificationService,
    private readonly sessionService: SessionService,
    private readonly userService: UserService,
    @Inject('STORAGE_PROVIDER') private readonly storage: StorageProvider,
  ) {}

  /**
   * Execute background transcription for an audio or video file.
   * The queue continues with verification once this succeeds.
   */
  async processTranscription(data: TranscriptionJobData): Promise<void> {
    const { sessionId, userId, mediaFileId, storageKey } = data;
    this.logger.log(
      `[Orchestrator] Starting transcription for session ${sessionId}...`,
    );

    // 1. Update status: TRANSCRIBING, progress 25%
    await this.updateSessionProgress(
      sessionId,
      ProcessingStatus.TRANSCRIBING,
      25,
      null,
    );
    await this.sessionService.addTimelineEntry(
      sessionId,
      TimelineEventType.TRANSCRIPTION_STARTED,
      'Transcription started.',
    );

    // 2. Read media bytes from the configured storage backend
    const fileBuffer = await this.storage.download(storageKey);

    // 3. Transcribe speech using the active SpeechProvider. The buffer is
    //    materialised to a temp file so providers that need a real path (OpenAI
    //    SDK stream, Gemini fs read) work identically across local-disk and
    //    object-storage backends.
    const tempDir = await fs.mkdtemp(
      path.join(os.tmpdir(), 'evident-transcribe-'),
    );
    const tempFilePath = path.join(tempDir, path.basename(storageKey));
    try {
      await fs.writeFile(tempFilePath, fileBuffer);
      const result = await this.speechService.transcribe(
        mediaFileId,
        tempFilePath,
      );

      if (!result.content.trim()) {
        throw new BadRequestException('No speech was found in this recording.');
      }

      // 4. Save transcript
      await this.transcriptService.upsertTranscript(
        sessionId,
        userId,
        { content: result.content, language: result.language },
        { fromJob: true },
      );

      await this.sessionService.addTimelineEntry(
        sessionId,
        TimelineEventType.TRANSCRIPTION_COMPLETED,
        `Transcription completed (${result.content.split(/\s+/).length} words).`,
      );
    } finally {
      await fs
        .rm(tempDir, { recursive: true, force: true })
        .catch(() => undefined);
    }

    await this.discardRecordingIfNotSaved(data);
  }

  /**
   * Honour "Keep recordings: off": the file is only needed until its
   * transcription succeeded or finally failed. A failed deletion must not fail the whole job.
   */
  private async discardRecordingIfNotSaved(
    data: TranscriptionJobData,
  ): Promise<void> {
    try {
      const privacy = await this.userService.getPrivacyProfile(data.userId);
      if (privacy.saveRecordings) return;

      await this.storage.delete(data.storageKey);
      await prisma.mediaFile.deleteMany({ where: { id: data.mediaFileId } });
      await this.sessionService.addTimelineEntry(
        data.sessionId,
        TimelineEventType.MEDIA_REMOVED,
        'Recording deleted (your privacy setting).',
      );
    } catch (err) {
      this.logger.error(
        `Could not discard recording ${data.mediaFileId}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  /**
   * Execute background claim detection and evidence verification for a session.
   */
  async processVerification(data: VerificationJobData): Promise<void> {
    const { sessionId, userId } = data;
    this.logger.log(
      `[Orchestrator] Starting verification for session ${sessionId}...`,
    );

    // 1. Update status: VERIFYING, progress 60%
    await this.updateSessionProgress(
      sessionId,
      ProcessingStatus.VERIFYING,
      60,
      null,
    );
    // 2. Run Evidence Verification Pipeline
    const verifiedClaims = await this.verificationService.verifySession(
      sessionId,
      userId,
      (done, total) =>
        this.updateSessionProgress(
          sessionId,
          ProcessingStatus.VERIFYING,
          60 + Math.round((done / total) * 35),
          null,
        ),
    );

    // 3. Complete pipeline: status COMPLETED, progress 100%
    await this.sessionService.finishCheck(sessionId);
    await this.updateSessionProgress(
      sessionId,
      ProcessingStatus.COMPLETED,
      100,
      null,
    );

    this.logger.log(
      `[Orchestrator] Verification completed for session ${sessionId} with ${verifiedClaims.length} claim(s).`,
    );
  }

  /**
   * Handle background job processing failure.
   * Preserves previous verification results intact while recording FAILED status and error.
   */
  async handleProcessingFailure(
    sessionId: string,
    error: Error,
    transcription?: TranscriptionJobData,
  ): Promise<void> {
    this.logger.error(
      `[Orchestrator] Processing failed for session ${sessionId}: ${error.message}`,
    );
    const errorMessage = userMessage(error);
    // There is no retry for a recording, so it must not outlive the failure
    if (transcription) {
      await this.discardRecordingIfNotSaved(transcription);
    }

    await this.updateSessionProgress(
      sessionId,
      ProcessingStatus.FAILED,
      0,
      errorMessage,
    );

    await this.sessionService.addTimelineEntry(
      sessionId,
      TimelineEventType.VERIFICATION_FAILED,
      errorMessage,
    );
  }

  /**
   * Update session processing status, progress percentage, and error field in database.
   */
  private async updateSessionProgress(
    sessionId: string,
    processingStatus: ProcessingStatus,
    processingProgress: number,
    processingError: string | null,
  ): Promise<void> {
    await prisma.session.update({
      where: { id: sessionId },
      data: {
        processingStatus: processingStatus,
        processingProgress,
        processingError,
      },
    });
  }
}
