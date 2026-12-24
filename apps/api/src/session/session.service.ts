import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Session, TimelineEntry, TimelineEventType } from '@evident/database';
import { SessionStatus } from '@evident/shared';

import { StorageProvider } from '../storage/storage.types';

import { SessionRepository, SessionWithRelations } from './session.repository';
import { CreateSessionDto, UpdateSessionDto } from './dtos';

/**
 * Allowed session status transitions, keyed by the current status.
 *
 * State machine (per implementation plan):
 *   DRAFT  → ACTIVE
 *   ACTIVE → COMPLETED | FAILED
 *   COMPLETED | FAILED → ARCHIVED
 *   ARCHIVED → COMPLETED (restore)
 *
 * Sessions other than live ones become COMPLETED when a check finishes.
 */
const VALID_TRANSITIONS: Partial<Record<SessionStatus, SessionStatus[]>> = {
  [SessionStatus.DRAFT]: [SessionStatus.ACTIVE],
  [SessionStatus.ACTIVE]: [SessionStatus.COMPLETED, SessionStatus.FAILED],
  [SessionStatus.COMPLETED]: [SessionStatus.ARCHIVED],
  [SessionStatus.FAILED]: [SessionStatus.ARCHIVED],
  [SessionStatus.ARCHIVED]: [SessionStatus.COMPLETED],
};

@Injectable()
export class SessionService {
  constructor(
    private readonly sessionRepository: SessionRepository,
    @Inject('STORAGE_PROVIDER') private readonly storage: StorageProvider,
  ) {}

  /**
   * Create a new session for a user.
   * Automatically generates a SESSION_CREATED timeline entry.
   */
  async createSession(
    userId: string,
    dto: CreateSessionDto,
  ): Promise<SessionWithRelations> {
    const data = {
      title: dto.title,
      description: dto.description ?? null,
      sessionType: dto.sessionType,
      status: SessionStatus.DRAFT,
      user: { connect: { id: userId } },
    };

    const timelineEntry = {
      timestamp: new Date(),
      eventType: TimelineEventType.SESSION_CREATED,
      message: `Session "${dto.title}" created with type ${dto.sessionType}.`,
    };

    return this.sessionRepository.createSession(data, timelineEntry);
  }

  /**
   * Return all sessions for a user.
   */
  async getSessions(userId: string): Promise<Session[]> {
    return this.sessionRepository.findAllByUserId(userId);
  }

  /**
   * Return a single session, enforcing ownership.
   */
  async getSession(
    sessionId: string,
    userId: string,
  ): Promise<SessionWithRelations> {
    const session = await this.sessionRepository.findById(sessionId);
    if (!session) {
      throw new NotFoundException(`Session ${sessionId} not found.`);
    }
    if (session.userId !== userId) {
      throw new ForbiddenException('You do not have access to this session.');
    }
    return session;
  }

  /**
   * Return a single session WITHOUT an ownership check.
   * Internal use only (e.g. report sharing resolves a session from a share
   * token before any user context exists). Callers must enforce their own
   * access control before exposing session data.
   */
  async getSessionById(
    sessionId: string,
  ): Promise<SessionWithRelations | null> {
    return this.sessionRepository.findById(sessionId);
  }

  /**
   * Update a session's title/description and/or status.
   * Status changes must follow the approved state machine.
   * Automatically appends SESSION_UPDATED or STATUS_CHANGED timeline entries.
   */
  async updateSession(
    sessionId: string,
    userId: string,
    dto: UpdateSessionDto,
  ): Promise<SessionWithRelations> {
    const session = await this.getSession(sessionId, userId);

    const updateData: Record<string, unknown> = {};
    const timelineMessages: string[] = [];
    let primaryEventType: TimelineEventType = TimelineEventType.SESSION_UPDATED;

    if (dto.title !== undefined && dto.title !== session.title) {
      updateData['title'] = dto.title;
      timelineMessages.push(`Title changed to "${dto.title}".`);
    }

    if (
      dto.description !== undefined &&
      dto.description !== session.description
    ) {
      updateData['description'] = dto.description;
      timelineMessages.push('Description updated.');
    }

    if (dto.status !== undefined) {
      this.assertValidTransition(session.status as SessionStatus, dto.status);
      updateData['status'] = dto.status;
      primaryEventType = TimelineEventType.STATUS_CHANGED;

      if (dto.status === SessionStatus.ACTIVE) {
        updateData['startedAt'] = new Date();
      } else if (
        (dto.status === SessionStatus.COMPLETED ||
          dto.status === SessionStatus.FAILED) &&
        !session.completedAt // restoring keeps the original date
      ) {
        updateData['completedAt'] = new Date();
      }

      timelineMessages.push(
        `Status transitioned from ${session.status} to ${dto.status}.`,
      );
    }

    if (Object.keys(updateData).length === 0) {
      return session;
    }

    const timelineEntry = {
      timestamp: new Date(),
      eventType: primaryEventType,
      message: timelineMessages.join(' '),
    };

    const updated = await this.sessionRepository.updateSession(
      sessionId,
      updateData,
      timelineEntry,
    );
    if (dto.status === SessionStatus.COMPLETED) {
      await this.sessionRepository.clearTranscriptIfNotSaved(sessionId);
    }
    return updated;
  }

  /**
   * Permanently delete a session with its files. Enforces ownership.
   */
  async deleteSession(sessionId: string, userId: string): Promise<void> {
    const session = await this.getSession(sessionId, userId); // ownership check
    // Files first: once the row is gone their keys are unrecoverable
    for (const media of session.mediaFiles) {
      await this.storage.delete(media.storageKey);
    }
    await this.sessionRepository.delete(sessionId);
  }

  /** Record that a check finished, and drop the transcript if not wanted. */
  async finishCheck(sessionId: string): Promise<void> {
    await this.sessionRepository.markChecked(sessionId);
    await this.sessionRepository.clearTranscriptIfNotSaved(sessionId);
  }

  /**
   * Return the chronological timeline for a session, enforcing ownership.
   */
  async getTimeline(
    sessionId: string,
    userId: string,
  ): Promise<TimelineEntry[]> {
    await this.getSession(sessionId, userId); // ownership check
    return this.sessionRepository.findTimeline(sessionId);
  }

  /**
   * Append a single timeline entry to a session.
   * Used by sibling services (TranscriptService, MediaService) to record events
   * without coupling them to the session repository directly.
   */
  async addTimelineEntry(
    sessionId: string,
    eventType: TimelineEventType,
    message: string,
  ): Promise<void> {
    await this.sessionRepository.updateSession(
      sessionId,
      {},
      {
        timestamp: new Date(),
        eventType,
        message,
      },
    );
  }

  // ─── Private ───────────────────────────────────────────────────────────────

  private assertValidTransition(
    current: SessionStatus,
    next: SessionStatus,
  ): void {
    const allowed = VALID_TRANSITIONS[current];
    if (!allowed || !allowed.includes(next)) {
      throw new BadRequestException(
        `Invalid status transition: ${current} → ${next}. ` +
          `Allowed transitions from ${current}: ${(allowed ?? []).join(', ') || 'none'}.`,
      );
    }
  }
}
