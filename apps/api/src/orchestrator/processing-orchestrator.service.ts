import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';

import { Inject, Injectable, Logger } from '@nestjs/common';
import { prisma } from '@evident/database';
import { ProcessingStatus, TimelineEventType } from '@evident/shared';

import { SpeechService } from '../speech/speech.service';
import { TranscriptService } from '../transcript/transcript.service';
import { VerificationService } from '../verification/verification.service';
import { SessionService } from '../session/session.service';
import { StorageProvider } from '../storage/storage.types';
import {
  TranscriptionJobData,
  VerificationJobData,
} from '../queue/interfaces/job.interface';

@Injectable()
export class ProcessingOrchestratorService {
  private readonly logger = new Logger(ProcessingOrchestratorService.name);

  constructor(
    private readonly speechService: SpeechService,
    private readonly transcriptService: TranscriptService,
    private readonly verificationService: VerificationService,
    private readonly sessionService: SessionService,
    @Inject('STORAGE_PROVIDER') private readonly storage: StorageProvider,
  ) {}

  /**
   * Execute background transcription for an audio or video file,
   * then automatically proceed to verification.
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
      'Audio/Video transcription started.',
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

      // 4. Save transcript
      await this.transcriptService.upsertTranscript(sessionId, userId, {
        content: result.content,
        language: result.language,
      });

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

    // 5. Automatically proceed to verification
    await this.processVerification({ sessionId, userId });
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
    await this.sessionService.addTimelineEntry(
      sessionId,
      TimelineEventType.VERIFICATION_QUEUED,
      'Verification pipeline queued for execution.',
    );

    // 2. Run Evidence Verification Pipeline
    const verifiedClaims = await this.verificationService.verifySession(
      sessionId,
      userId,
    );

    // 3. Complete pipeline: status COMPLETED, progress 100%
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
  ): Promise<void> {
    const errorMessage =
      error?.message || 'Background processing encountered a critical failure.';
    this.logger.error(
      `[Orchestrator] Processing failed for session ${sessionId}: ${errorMessage}`,
    );

    await this.updateSessionProgress(
      sessionId,
      ProcessingStatus.FAILED,
      0,
      errorMessage,
    );

    await this.sessionService.addTimelineEntry(
      sessionId,
      TimelineEventType.VERIFICATION_FAILED,
      `Processing failed: ${errorMessage}`,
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
