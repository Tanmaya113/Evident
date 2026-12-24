import { Injectable } from '@nestjs/common';
import { prisma, Prisma } from '@evident/database';

import { VerificationResult } from '../ai-gateway/interfaces/ai-provider.interface';
import { ClaimWithRelations } from '../claim/claim.repository';

export interface ClaimRunData {
  text: string;
  position: number;
  /** Null when the check itself failed: the claim is then "not checked". */
  verification: VerificationResult | null;
}

export type VerificationWithEvidence = Prisma.VerificationGetPayload<{
  include: {
    evidence: true;
  };
}>;

@Injectable()
export class VerificationRepository {
  /**
   * Find verification for a claim ID including evidence items.
   */
  async findByClaimId(
    claimId: string,
  ): Promise<VerificationWithEvidence | null> {
    return prisma.verification.findUnique({
      where: { claimId },
      include: {
        evidence: true,
      },
    });
  }

  /**
   * Replace all existing verification data for a session in an atomic Prisma transaction.
   * Ensures previously verified claims/verifications/evidence are wiped and replaced
   * cleanly upon a successful pipeline run, preventing orphaned or partial records.
   */
  async replaceVerificationRunTransaction(
    sessionId: string,
    transcriptId: string,
    runData: ClaimRunData[],
  ): Promise<ClaimWithRelations[]> {
    return prisma.$transaction(
      async (tx) => {
        // 1. Delete all existing claims for session (cascades to verifications and evidence)
        await tx.claim.deleteMany({
          where: { sessionId },
        });

        // 2. Insert new claims, verifications, and evidence
        for (const item of runData) {
          await this.insertClaim(tx, sessionId, transcriptId, item);
        }

        // 3. Query and return the fresh claims with verifications and evidence
        return tx.claim.findMany({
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
      },
      // The default of 5 s is too short for a long run on a remote database
      { timeout: 60_000 },
    );
  }

  /**
   * Add claims after the existing ones, keeping earlier results.
   * Returns only the new claims.
   */
  async appendClaims(
    sessionId: string,
    transcriptId: string,
    runData: ClaimRunData[],
  ): Promise<ClaimWithRelations[]> {
    return prisma.$transaction(async (tx) => {
      const last = await tx.claim.aggregate({
        where: { sessionId },
        _max: { position: true },
      });
      const offset = last._max.position ?? 0;

      const ids: string[] = [];
      for (const [idx, item] of runData.entries()) {
        ids.push(
          await this.insertClaim(tx, sessionId, transcriptId, {
            ...item,
            position: offset + idx + 1,
          }),
        );
      }
      return tx.claim.findMany({
        where: { id: { in: ids } },
        include: { verification: { include: { evidence: true } } },
        orderBy: { position: 'asc' },
      });
    });
  }

  private async insertClaim(
    tx: Prisma.TransactionClient,
    sessionId: string,
    transcriptId: string,
    { text, position, verification }: ClaimRunData,
  ): Promise<string> {
    const claim = await tx.claim.create({
      data: {
        sessionId,
        transcriptId,
        text,
        position,
        ...(verification && {
          verification: {
            create: {
              verdict: verification.verdict,
              confidence: verification.confidence,
              explanation: verification.explanation,
              evidence: {
                create: verification.evidence.map((e) => ({
                  title: e.title,
                  url: e.url,
                  publisher: e.publisher,
                  snippet: e.snippet,
                })),
              },
            },
          },
        }),
      },
    });
    return claim.id;
  }
}
