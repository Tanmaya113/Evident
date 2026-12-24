import {
  ConflictException,
  HttpException,
  Injectable,
  Logger,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { prisma } from '@evident/database';
import { ProcessingStatus } from '@evident/shared';

import { ProcessingOrchestratorService } from '../orchestrator/processing-orchestrator.service';

import {
  JobType,
  TranscriptionJobData,
  VerificationJobData,
  JobPayload,
} from './interfaces/job.interface';

/** Also tells a queued transcription from a queued verification on resume. */
const TRANSCRIPTION_QUEUED_PROGRESS = 10;

@Injectable()
export class JobQueueService implements OnApplicationBootstrap {
  private readonly logger = new Logger(JobQueueService.name);

  constructor(private readonly orchestrator: ProcessingOrchestratorService) {}

  /** Jobs run inside this process; interrupted ones resume at startup. */
  getQueueModeName(): string {
    return 'InMemoryQueue';
  }

  onApplicationBootstrap(): void {
    void this.resumeInterruptedJobs();
  }

  /**
   * Restart work a previous process left unfinished. Without this a restart
   * would leave those sessions "processing" forever. Assumes a single API
   * instance: a second one would pick up jobs the first is still running.
   */
  async resumeInterruptedJobs(): Promise<number> {
    try {
      const sessions = await prisma.session.findMany({
        where: {
          deletedAt: null,
          processingStatus: { in: ['QUEUED', 'TRANSCRIBING', 'VERIFYING'] },
        },
        include: {
          transcript: { select: { id: true } },
          mediaFiles: { orderBy: { uploadedAt: 'desc' }, take: 1 },
        },
      });

      for (const session of sessions) {
        const base = { sessionId: session.id, userId: session.userId };
        const media = session.mediaFiles[0];
        const wasTranscribing =
          session.processingStatus === 'TRANSCRIBING' ||
          (session.processingStatus === 'QUEUED' &&
            session.processingProgress === TRANSCRIPTION_QUEUED_PROGRESS);

        if (wasTranscribing && media) {
          await this.enqueueTranscription(
            {
              ...base,
              mediaFileId: media.id,
              storageKey: media.storageKey,
            },
            true,
          );
        } else if (session.transcript) {
          await this.enqueueVerification(base, true);
        } else {
          await this.orchestrator.handleProcessingFailure(
            session.id,
            new Error('Processing was interrupted. Please start it again.'),
          );
        }
      }
      if (sessions.length > 0) {
        this.logger.log(`Resumed ${sessions.length} interrupted job(s).`);
      }
      return sessions.length;
    } catch (err) {
      this.logger.error(
        `Could not resume interrupted jobs: ${err instanceof Error ? err.message : String(err)}`,
      );
      return 0;
    }
  }

  /**
   * Queue an asynchronous transcription job for audio/video media.
   */
  async enqueueTranscription(
    data: TranscriptionJobData,
    resume = false,
  ): Promise<void> {
    this.logger.log(
      `Enqueueing TRANSCRIPTION job for session ${data.sessionId}...`,
    );

    await this.reserve(data.sessionId, TRANSCRIPTION_QUEUED_PROGRESS, resume);

    const payload: JobPayload = {
      id: `job_tx_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      type: JobType.TRANSCRIPTION,
      data,
      attempts: 0,
      maxRetries: 3,
      createdAt: new Date(),
    };

    void this.dispatch(payload);
  }

  /**
   * Queue an asynchronous verification job.
   */
  async enqueueVerification(
    data: VerificationJobData,
    resume = false,
  ): Promise<void> {
    this.logger.log(
      `Enqueueing VERIFICATION job for session ${data.sessionId}...`,
    );

    await this.reserve(data.sessionId, 15, resume);

    const payload: JobPayload = {
      id: `job_ver_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      type: JobType.VERIFICATION,
      data,
      attempts: 0,
      maxRetries: 3,
      createdAt: new Date(),
    };

    void this.dispatch(payload);
  }

  /**
   * Mark the session as queued. The check and the write are one statement, so
   * two simultaneous requests cannot both start a job for the same session.
   */
  private async reserve(
    sessionId: string,
    processingProgress: number,
    resume: boolean,
  ): Promise<void> {
    const { count } = await prisma.session.updateMany({
      where: {
        id: sessionId,
        ...(resume
          ? {}
          : {
              processingStatus: {
                notIn: ['QUEUED', 'TRANSCRIBING', 'VERIFYING'],
              },
            }),
      },
      data: {
        processingStatus: ProcessingStatus.QUEUED,
        processingProgress,
        processingError: null,
      },
    });
    if (count === 0) {
      throw new ConflictException('This session is already being processed.');
    }
  }

  /**
   * Internal job dispatcher with exponential backoff retries.
   */
  private async dispatch(job: JobPayload): Promise<void> {
    job.attempts += 1;

    try {
      if (job.type === JobType.TRANSCRIPTION) {
        await this.orchestrator.processTranscription(
          job.data as TranscriptionJobData,
        );
        // From here on a retry must not transcribe again: it costs money, and
        // the recording may already be deleted
        job.type = JobType.VERIFICATION;
        job.attempts = 1;
      }
      await this.orchestrator.processVerification(job.data);
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      this.logger.warn(
        `Job ${job.id} (${job.type}) failed attempt ${job.attempts}/${job.maxRetries}: ${error.message}`,
      );

      // A rejected input stays rejected, however often it is tried
      const permanent = err instanceof HttpException && err.getStatus() < 500;
      if (!permanent && job.attempts < job.maxRetries) {
        const backoffMs = Math.pow(2, job.attempts - 1) * 1000;
        this.logger.log(`Retrying job ${job.id} in ${backoffMs}ms...`);
        await new Promise((resolve) => setTimeout(resolve, backoffMs));
        await this.dispatch(job);
      } else {
        // Nobody awaits this job, so an error here would end the process. It
        // happens when the session was deleted meanwhile or the database is
        // down; in the latter case the job resumes at the next start.
        await this.orchestrator
          .handleProcessingFailure(
            job.data.sessionId,
            error,
            job.type === JobType.TRANSCRIPTION
              ? (job.data as TranscriptionJobData)
              : undefined,
          )
          .catch((e: unknown) =>
            this.logger.error(
              `Could not record the failure of job ${job.id}: ${e instanceof Error ? e.message : String(e)}`,
            ),
          );
      }
    }
  }
}
