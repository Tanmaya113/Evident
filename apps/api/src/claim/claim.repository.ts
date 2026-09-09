import { Injectable } from '@nestjs/common';
import { prisma, Claim, Prisma } from '@evident/database';

export type ClaimWithRelations = Prisma.ClaimGetPayload<{
  include: {
    verification: {
      include: {
        evidence: true;
      };
    };
  };
}>;

@Injectable()
export class ClaimRepository {
  /**
   * Bulk insert claims for a session.
   */
  async createClaims(
    claims: {
      sessionId: string;
      transcriptId: string;
      text: string;
      position: number;
    }[],
  ): Promise<Claim[]> {
    const created: Claim[] = [];
    for (const c of claims) {
      const record = await prisma.claim.create({
        data: {
          sessionId: c.sessionId,
          transcriptId: c.transcriptId,
          text: c.text,
          position: c.position,
        },
      });
      created.push(record);
    }
    return created;
  }

  /**
   * Delete all claims for a session.
   * Cascades to verifications and evidence via database relations.
   */
  async deleteBySessionId(sessionId: string): Promise<void> {
    await prisma.claim.deleteMany({
      where: { sessionId },
    });
  }

  /**
   * Find all claims for a session, including verifications and evidence.
   */
  async findAllBySessionId(sessionId: string): Promise<ClaimWithRelations[]> {
    return prisma.claim.findMany({
      where: { sessionId },
      include: {
        verification: {
          include: {
            evidence: true,
          },
        },
      },
      orderBy: { position: 'asc' },
    });
  }

  /**
   * Find a single claim by ID with verification and evidence.
   */
  async findById(claimId: string): Promise<ClaimWithRelations | null> {
    return prisma.claim.findUnique({
      where: { id: claimId },
      include: {
        verification: {
          include: {
            evidence: true,
          },
        },
      },
    });
  }
}
