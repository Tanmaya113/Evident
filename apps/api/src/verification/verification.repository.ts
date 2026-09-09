import { Injectable } from '@nestjs/common';
import { prisma, Prisma } from '@evident/database';

import { VerificationResult } from '../ai-gateway/interfaces/ai-provider.interface';
import { ClaimWithRelations } from '../claim/claim.repository';

export interface ClaimRunData {
  text: string;
  position: number;
  verification: VerificationResult;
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
    return prisma.$transaction(async (tx) => {
      // 1. Delete all existing claims for session (cascades to verifications and evidence)
      await tx.claim.deleteMany({
        where: { sessionId },
      });

      // 2. Insert new claims, verifications, and evidence
      for (const item of runData) {
        const claim = await tx.claim.create({
          data: {
            sessionId,
            transcriptId,
            text: item.text,
            position: item.position,
          },
        });

        const verification = await tx.verification.create({
          data: {
            claimId: claim.id,
            verdict: item.verification.verdict,
            confidence: item.verification.confidence,
            explanation: item.verification.explanation,
          },
        });

        if (
          item.verification.evidence &&
          item.verification.evidence.length > 0
        ) {
          for (const ev of item.verification.evidence) {
            await tx.evidence.create({
              data: {
                verificationId: verification.id,
                title: ev.title,
                url: ev.url,
                publisher: ev.publisher,
                snippet: ev.snippet,
              },
            });
          }
        }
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
    });
  }
}
