import { Injectable } from '@nestjs/common';
import {
  prisma,
  Prisma,
  Session,
  TimelineEntry,
  MediaFile,
} from '@evident/database';

export type SessionWithRelations = Session & {
  timelineEvents: TimelineEntry[];
  mediaFiles: MediaFile[];
};

@Injectable()
export class SessionRepository {
  /**
   * Create a new session along with its initial timeline entry in a transaction.
   */
  async createSession(
    data: Prisma.SessionCreateInput,
    timelineEntry: Prisma.TimelineEntryCreateWithoutSessionInput,
  ): Promise<SessionWithRelations> {
    return prisma.$transaction(async (tx) => {
      const session = await tx.session.create({
        data,
        include: { timelineEvents: true, mediaFiles: true },
      });

      await tx.timelineEntry.create({
        data: {
          ...timelineEntry,
          session: { connect: { id: session.id } },
        },
      });

      return tx.session.findUniqueOrThrow({
        where: { id: session.id },
        include: { timelineEvents: true, mediaFiles: true },
      });
    });
  }

  /**
   * List all non-deleted sessions belonging to a user, ordered by most recent first.
   */
  async findAllByUserId(userId: string): Promise<Session[]> {
    return prisma.session.findMany({
      where: { userId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Find a single session by ID. Returns null when not found or soft-deleted.
   */
  async findById(id: string): Promise<SessionWithRelations | null> {
    return prisma.session.findFirst({
      where: { id, deletedAt: null },
      include: { timelineEvents: true, mediaFiles: true },
    });
  }

  /**
   * Update session fields and append a timeline entry, wrapped in a transaction.
   */
  async updateSession(
    id: string,
    data: Prisma.SessionUpdateInput,
    timelineEntry: Prisma.TimelineEntryCreateWithoutSessionInput,
  ): Promise<SessionWithRelations> {
    return prisma.$transaction(async (tx) => {
      await tx.session.update({ where: { id }, data });

      await tx.timelineEntry.create({
        data: {
          ...timelineEntry,
          session: { connect: { id } },
        },
      });

      return tx.session.findUniqueOrThrow({
        where: { id },
        include: { timelineEvents: true, mediaFiles: true },
      });
    });
  }

  /** A finished check completes every session that is not an open live one. */
  async markChecked(sessionId: string): Promise<void> {
    await prisma.session.updateMany({
      where: {
        id: sessionId,
        sessionType: { not: 'LIVE' },
        status: { in: ['DRAFT', 'ACTIVE', 'FAILED'] },
      },
      data: { status: 'COMPLETED', completedAt: new Date() },
    });
  }

  /**
   * Empty the transcript of a completed session when its owner turned
   * "Store transcripts" off.
   * The row stays because verified claims reference it.
   */
  async clearTranscriptIfNotSaved(sessionId: string): Promise<void> {
    await prisma.transcript.updateMany({
      where: {
        sessionId,
        session: {
          status: 'COMPLETED',
          user: { privacyProfile: { saveTranscripts: false } },
        },
      },
      data: { content: '', wordCount: 0 },
    });
  }

  /** Permanently delete a session; everything attached to it cascades. */
  async delete(id: string): Promise<void> {
    await prisma.session.delete({ where: { id } });
  }

  /**
   * Find all timeline entries for a session, ordered chronologically.
   */
  async findTimeline(sessionId: string): Promise<TimelineEntry[]> {
    return prisma.timelineEntry.findMany({
      where: { sessionId },
      orderBy: { timestamp: 'asc' },
    });
  }
}
