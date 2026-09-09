import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { prisma } from '@evident/database';
import { ProcessingStatus } from '@evident/shared';

import { ProcessingOrchestratorService } from '../orchestrator/processing-orchestrator.service';

import {
  JobType,
  TranscriptionJobData,
  VerificationJobData,
  JobPayload,
} from './interfaces/job.interface';

@Injectable()
export class JobQueueService {
  private readonly logger = new Logger(JobQueueService.name);
  private readonly isRedisConfigured: boolean;
  private readonly queueModeName: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly orchestrator: ProcessingOrchestratorService,
  ) {
    const redisHost = this.configService.get<string>('REDIS_HOST');
    const redisUrl = this.configService.get<string>('REDIS_URL');

    this.isRedisConfigured = Boolean(redisHost || redisUrl);
    this.queueModeName = this.isRedisConfigured
      ? 'BullMQ (Redis)'
      : 'InMemoryQueue';

    this.logger.log(
      `JobQueueService initialized in ${this.queueModeName} mode.`,
    );
  }

  getQueueModeName(): string {
    return this.queueModeName;
  }

  /**
   * Queue an asynchronous transcription job for audio/video media.
   */
  async enqueueTranscription(data: TranscriptionJobData): Promise<void> {
    this.logger.log(
      `Enqueueing TRANSCRIPTION job for session ${data.sessionId}...`,
    );

    // Set initial QUEUED status
    await prisma.session.update({
      where: { id: data.sessionId },
      data: {
        processingStatus: ProcessingStatus.QUEUED,
        processingProgress: 10,
        processingError: null,
      },
    });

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
  async enqueueVerification(data: VerificationJobData): Promise<void> {
    this.logger.log(
      `Enqueueing VERIFICATION job for session ${data.sessionId}...`,
    );

    // Set initial QUEUED status
    await prisma.session.update({
      where: { id: data.sessionId },
      data: {
        processingStatus: ProcessingStatus.QUEUED,
        processingProgress: 15,
        processingError: null,
      },
    });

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
   * Internal job dispatcher with exponential backoff retries.
   */
  private async dispatch(job: JobPayload): Promise<void> {
    job.attempts += 1;

    try {
      if (job.type === JobType.TRANSCRIPTION) {
        await this.orchestrator.processTranscription(
          job.data as TranscriptionJobData,
        );
      } else if (job.type === JobType.VERIFICATION) {
        await this.orchestrator.processVerification(job.data);
      }
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      this.logger.warn(
        `Job ${job.id} (${job.type}) failed attempt ${job.attempts}/${job.maxRetries}: ${error.message}`,
      );

      if (job.attempts < job.maxRetries) {
        const backoffMs = Math.pow(2, job.attempts - 1) * 1000;
        this.logger.log(`Retrying job ${job.id} in ${backoffMs}ms...`);
        await new Promise((resolve) => setTimeout(resolve, backoffMs));
        await this.dispatch(job);
      } else {
        const sessionId = (job.data as TranscriptionJobData).sessionId;
        await this.orchestrator.handleProcessingFailure(sessionId, error);
      }
    }
  }
}
