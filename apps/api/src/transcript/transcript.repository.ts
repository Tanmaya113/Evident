import { Injectable } from '@nestjs/common';
import { prisma, Prisma, Transcript } from '@evident/database';

@Injectable()
export class TranscriptRepository {
  /**
   * Upsert a transcript for a session.
   * Creates a new one if none exists; updates content + wordCount + language if one does.
   */
  async upsert(
    sessionId: string,
    data: { content: string; language?: string | null; wordCount: number },
  ): Promise<Transcript> {
    // Conditionally spread language so `undefined` is never passed as a value.
    // Prisma's exactOptionalPropertyTypes rejects keys explicitly set to undefined.
    const updateData: Prisma.TranscriptUpdateInput = {
      content: data.content,
      wordCount: data.wordCount,
      ...(data.language !== undefined ? { language: data.language } : {}),
    };

    return prisma.transcript.upsert({
      where: { sessionId },
      create: {
        session: { connect: { id: sessionId } },
        content: data.content,
        language: data.language ?? 'en',
        wordCount: data.wordCount,
      },
      update: updateData,
    });
  }

  /**
   * Find the transcript for a session. Returns null if none exists.
   */
  async findBySessionId(sessionId: string): Promise<Transcript | null> {
    return prisma.transcript.findUnique({ where: { sessionId } });
  }

  /**
   * Update individual fields of an existing transcript.
   * Accepts a loose record so callers can build payloads dynamically without
   * hitting Prisma's exactOptionalPropertyTypes constraint.
   */
  async update(
    sessionId: string,
    data: Prisma.TranscriptUpdateInput | Record<string, unknown>,
  ): Promise<Transcript> {
    return prisma.transcript.update({
      where: { sessionId },
      data: data,
    });
  }

  /**
   * Delete the transcript for a session.
   */
  async delete(sessionId: string): Promise<void> {
    await prisma.transcript.delete({ where: { sessionId } });
  }

  /**
   * Append text in the database itself, so overlapping calls cannot
   * overwrite each other's words.
   */
  async append(
    sessionId: string,
    text: string,
    wordCount: number,
  ): Promise<Transcript> {
    return prisma.$transaction(async (tx) => {
      await tx.transcript.createMany({
        data: { sessionId, content: '' },
        skipDuplicates: true,
      });
      await tx.$executeRaw`
        UPDATE "transcript"
        SET "content" = CASE WHEN "content" = '' THEN ${text}
                             ELSE "content" || E'\\n' || ${text} END,
            "word_count" = "word_count" + ${wordCount},
            "updated_at" = NOW()
        WHERE "session_id" = ${sessionId}`;
      return tx.transcript.findUniqueOrThrow({ where: { sessionId } });
    });
  }
}
