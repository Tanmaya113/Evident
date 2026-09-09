import { randomBytes } from 'crypto';

import { Injectable } from '@nestjs/common';
import { prisma, SessionShare } from '@evident/database';

/**
 * SessionShareRepository — persistence for report share tokens.
 */
@Injectable()
export class SessionShareRepository {
  /**
   * Find the share record for a session, if one exists.
   */
  async findBySessionId(sessionId: string): Promise<SessionShare | null> {
    return prisma.sessionShare.findUnique({
      where: { sessionId },
    });
  }

  /**
   * Find a share record by its public token.
   */
  async findByToken(token: string): Promise<SessionShare | null> {
    return prisma.sessionShare.findUnique({
      where: { token },
    });
  }

  /**
   * Create a share record with a fresh unguessable token.
   */
  async create(sessionId: string): Promise<SessionShare> {
    return prisma.sessionShare.create({
      data: {
        sessionId,
        token: this.generateToken(),
        visibility: 'ANYONE',
      },
    });
  }

  /**
   * Revoke (delete) the share record for a session.
   * The token stops resolving immediately afterwards.
   */
  async deleteBySessionId(sessionId: string): Promise<void> {
    await prisma.sessionShare.deleteMany({
      where: { sessionId },
    });
  }

  private generateToken(): string {
    // 32 random bytes, URL-safe — 256 bits of entropy
    return randomBytes(32).toString('base64url');
  }
}
