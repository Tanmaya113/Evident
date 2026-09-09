import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { Transcript } from '@evident/database';
import { TimelineEventType, SessionStatus } from '@evident/shared';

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
  ): Promise<Transcript> {
    const session = await this.sessionService.getSession(sessionId, userId);
    this.assertSessionAcceptsMedia(session.status as SessionStatus);

    const wordCount = this.countWords(dto.content);

    const transcript = await this.transcriptRepository.upsert(sessionId, {
      content: dto.content,
      language: dto.language ?? 'en',
      wordCount,
    });

    await this.sessionService.addTimelineEntry(
      sessionId,
      TimelineEventType.TRANSCRIPT_ADDED,
      `Transcript added/updated (${wordCount.toLocaleString()} words).`,
    );

    return transcript;
  }

  /**
   * Fetch the transcript for a session, enforcing ownership.
   */
  async getTranscript(sessionId: string, userId: string): Promise<Transcript> {
    await this.sessionService.getSession(sessionId, userId); // ownership check
    const transcript =
      await this.transcriptRepository.findBySessionId(sessionId);
    if (!transcript) {
      throw new NotFoundException(
        `No transcript found for session ${sessionId}.`,
      );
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

    const existing = await this.transcriptRepository.findBySessionId(sessionId);
    if (!existing) {
      throw new NotFoundException(
        `No transcript found for session ${sessionId}.`,
      );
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
      `Transcript updated (${wordCount.toLocaleString()} words).`,
    );

    return updated;
  }

  /**
   * Delete the transcript for a session.
   */
  async deleteTranscript(sessionId: string, userId: string): Promise<void> {
    await this.sessionService.getSession(sessionId, userId); // ownership check
    const existing = await this.transcriptRepository.findBySessionId(sessionId);
    if (!existing) {
      throw new NotFoundException(
        `No transcript found for session ${sessionId}.`,
      );
    }
    await this.transcriptRepository.delete(sessionId);
  }

  // ─── Private helpers ────────────────────────────────────────────────────────

  private countWords(text: string): number {
    return text.trim().split(/\s+/).filter(Boolean).length;
  }

  private assertSessionAcceptsMedia(status: SessionStatus): void {
    if (status === SessionStatus.ARCHIVED) {
      throw new BadRequestException(
        'Cannot add a transcript to an archived session.',
      );
    }
  }
}
