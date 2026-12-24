import {
  Injectable,
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Transcript } from '@evident/database';
import { isBusy, TimelineEventType, SessionStatus } from '@evident/shared';

import { SessionService } from '../session/session.service';

import { TranscriptRepository } from './transcript.repository';
import { CreateTranscriptDto, UpdateTranscriptDto } from './dtos';

@Injectable()
export class TranscriptService {
  constructor(
    private readonly transcriptRepository: TranscriptRepository,
    private readonly sessionService: SessionService,
  ) {}

  /**
   * Create or replace the transcript for a session.
   * Enforces session ownership and guards against archived/deleted sessions.
   * Uses upsert — a session can never have more than one transcript.
   */
  async upsertTranscript(
    sessionId: string,
    userId: string,
    dto: CreateTranscriptDto,
    { fromJob = false } = {},
  ): Promise<Transcript> {
    const session = await this.sessionService.getSession(sessionId, userId);
    this.assertSessionAcceptsMedia(session.status as SessionStatus);
    if (!fromJob) this.assertNotBusy(session.processingStatus);
    if (!dto.content.trim()) {
      throw new BadRequestException('The transcript is empty.');
    }

    const wordCount = this.countWords(dto.content);

    const transcript = await this.transcriptRepository.upsert(sessionId, {
      content: dto.content,
      language: dto.language ?? 'en',
      wordCount,
    });

    await this.sessionService.addTimelineEntry(
      sessionId,
      TimelineEventType.TRANSCRIPT_ADDED,
      `Transcript saved (${wordCount.toLocaleString()} words).`,
    );

    return transcript;
  }

  /**
   * Add text to the end of the transcript, creating it when missing.
   * Callers must have checked ownership and session state.
   */
  async appendTranscript(sessionId: string, text: string): Promise<Transcript> {
    return this.transcriptRepository.append(
      sessionId,
      text,
      this.countWords(text),
    );
  }

  /**
   * Fetch the transcript for a session, enforcing ownership.
   */
  async getTranscript(sessionId: string, userId: string): Promise<Transcript> {
    await this.sessionService.getSession(sessionId, userId); // ownership check
    const transcript =
      await this.transcriptRepository.findBySessionId(sessionId);
    if (!transcript) {
      throw new NotFoundException('This session has no transcript.');
    }
    return transcript;
  }

  /**
   * Update content or language of an existing transcript.
   */
  async updateTranscript(
    sessionId: string,
    userId: string,
    dto: UpdateTranscriptDto,
  ): Promise<Transcript> {
    const session = await this.sessionService.getSession(sessionId, userId);
    this.assertSessionAcceptsMedia(session.status as SessionStatus);
    this.assertNotBusy(session.processingStatus);

    const existing = await this.transcriptRepository.findBySessionId(sessionId);
    if (!existing) {
      throw new NotFoundException('This session has no transcript.');
    }

    const newContent = dto.content ?? existing.content;
    const wordCount = this.countWords(newContent);

    // Only include fields that are explicitly provided — Prisma's
    // exactOptionalPropertyTypes rejects keys set to `undefined`.
    const updatePayload: Record<string, unknown> = { wordCount };
    if (dto.content !== undefined) updatePayload['content'] = dto.content;
    if (dto.language !== undefined) updatePayload['language'] = dto.language;

    const updated = await this.transcriptRepository.update(
      sessionId,
      updatePayload,
    );

    await this.sessionService.addTimelineEntry(
      sessionId,
      TimelineEventType.TRANSCRIPT_ADDED,
      `Transcript saved (${wordCount.toLocaleString()} words).`,
    );

    return updated;
  }

  /**
   * Delete the transcript for a session.
   */
  async deleteTranscript(sessionId: string, userId: string): Promise<void> {
    const session = await this.sessionService.getSession(sessionId, userId);
    this.assertNotBusy(session.processingStatus);
    const existing = await this.transcriptRepository.findBySessionId(sessionId);
    if (!existing) {
      throw new NotFoundException('This session has no transcript.');
    }
    await this.transcriptRepository.delete(sessionId);
  }

  // ─── Private helpers ────────────────────────────────────────────────────────

  private countWords(text: string): number {
    return text.trim().split(/\s+/).filter(Boolean).length;
  }

  private assertNotBusy(processingStatus: string): void {
    if (isBusy(processingStatus)) {
      throw new ConflictException(
        'Wait until the current check has finished before changing the transcript.',
      );
    }
  }

  private assertSessionAcceptsMedia(status: SessionStatus): void {
    if (status === SessionStatus.ARCHIVED) {
      throw new BadRequestException(
        'Cannot add a transcript to an archived session.',
      );
    }
  }
}
