import { Injectable, NotFoundException } from '@nestjs/common';
import {
  ClaimWithVerificationDto,
  EvidenceDto,
  SessionReportDto,
  ShareInfoDto,
  VerdictCounts,
  VerificationDto,
  VerificationVerdict,
} from '@evident/shared';

import { SessionService } from '../session/session.service';
import { isDemoExplanation } from '../ai-gateway/providers/mock.provider';
import { ClaimRepository } from '../claim/claim.repository';

import { SessionShareRepository } from './session-share.repository';

/** Read per call: .env is only loaded after this module has been imported. */
function webOrigin(): string {
  const origin =
    process.env['WEB_APP_URL'] ||
    process.env['CORS_ORIGIN'] ||
    'http://localhost:3000';
  return origin.replace(/\/+$/, '');
}

/**
 * ReportService
 *
 * Aggregates a session's claims, verifications, and evidence into a
 * structured report and manages share tokens for public read-only access.
 */
@Injectable()
export class ReportService {
  constructor(
    private readonly sessionService: SessionService,
    private readonly claimRepository: ClaimRepository,
    private readonly shareRepository: SessionShareRepository,
  ) {}

  // ─── Report assembly ────────────────────────────────────────────────────────

  /**
   * Build the verification report for a session, enforcing ownership.
   */
  async getReport(
    sessionId: string,
    userId: string,
  ): Promise<SessionReportDto> {
    const session = await this.sessionService.getSession(sessionId, userId);
    const claims = await this.claimRepository.findAllBySessionId(sessionId);

    return this.buildReport(session, claims);
  }

  // ─── Share management ───────────────────────────────────────────────────────

  /**
   * Create (or return the existing) share link for a session report.
   */
  async createShare(sessionId: string, userId: string): Promise<ShareInfoDto> {
    await this.sessionService.getSession(sessionId, userId); // ownership check

    const existing = await this.shareRepository.findBySessionId(sessionId);
    const share = existing ?? (await this.shareRepository.create(sessionId));

    return this.toShareInfo(
      share.id,
      share.token,
      share.visibility,
      share.createdAt,
    );
  }

  /**
   * Read the current share info for a session, if any.
   */
  async getShare(
    sessionId: string,
    userId: string,
  ): Promise<ShareInfoDto | null> {
    await this.sessionService.getSession(sessionId, userId); // ownership check

    const share = await this.shareRepository.findBySessionId(sessionId);
    if (!share) return null;
    return this.toShareInfo(
      share.id,
      share.token,
      share.visibility,
      share.createdAt,
    );
  }

  /**
   * Revoke a session's share link. The token stops resolving immediately.
   */
  async revokeShare(sessionId: string, userId: string): Promise<void> {
    await this.sessionService.getSession(sessionId, userId); // ownership check
    await this.shareRepository.deleteBySessionId(sessionId);
  }

  // ─── Public (token-based) access ─────────────────────────────────────────────

  /**
   * Resolve a share token to the session report for unauthenticated readers.
   * Only ANYONE-visibility shares resolve; OWNER-visibility tokens 404.
   */
  async getSharedReport(token: string): Promise<SessionReportDto> {
    const share = await this.shareRepository.findByToken(token);
    if (!share || share.visibility !== 'ANYONE') {
      throw new NotFoundException('Report not found or link has been revoked.');
    }

    const session = await this.sessionService.getSessionById(share.sessionId);
    if (!session) {
      throw new NotFoundException('Report not found or link has been revoked.');
    }
    const claims = await this.claimRepository.findAllBySessionId(
      share.sessionId,
    );

    return this.buildReport(session, claims);
  }

  // ─── Internals ──────────────────────────────────────────────────────────────

  private buildReport(
    session: {
      id: string;
      title: string;
      description: string | null;
      sessionType: string;
      status: string;
      createdAt: Date;
      completedAt: Date | null;
    },
    claims: {
      id: string;
      sessionId: string;
      transcriptId: string;
      text: string;
      position: number;
      createdAt: Date;
      verification: {
        id: string;
        claimId: string;
        verdict: string;
        confidence: number;
        explanation: string;
        createdAt: Date;
        evidence: {
          id: string;
          verificationId: string;
          title: string;
          url: string;
          publisher: string;
          snippet: string;
          createdAt: Date;
        }[];
      } | null;
    }[],
  ): SessionReportDto {
    const mappedClaims: ClaimWithVerificationDto[] = claims.map((c) => ({
      id: c.id,
      sessionId: c.sessionId,
      transcriptId: c.transcriptId,
      text: c.text,
      position: c.position,
      createdAt: c.createdAt,
      verification: c.verification
        ? this.mapVerification(c.verification)
        : null,
    }));

    // Undecided claims carry no confidence in either direction
    const verified = mappedClaims.filter(
      (c) =>
        c.verification &&
        c.verification.verdict !== VerificationVerdict.NOT_ENOUGH_EVIDENCE,
    );
    const verdictCounts = this.tallyVerdicts(mappedClaims);
    const confidences = verified
      .map((c) => c.verification?.confidence ?? null)
      .filter((v): v is number => v !== null);

    return {
      session: {
        id: session.id,
        title: session.title,
        description: session.description,
        sessionType: session.sessionType,
        status: session.status,
        createdAt: session.createdAt.toISOString(),
        completedAt: session.completedAt?.toISOString() ?? null,
      },
      generatedAt: new Date().toISOString(),
      checkedAt:
        claims
          .map((c) => c.createdAt.toISOString())
          .sort()
          .at(-1) ?? null,
      demo: mappedClaims.some((c) =>
        isDemoExplanation(c.verification?.explanation ?? ''),
      ),
      summary: {
        totalClaims: mappedClaims.length,
        verifiedClaims: verified.length,
        verdictCounts,
        averageConfidence:
          confidences.length > 0
            ? Math.round(
                confidences.reduce((sum, v) => sum + v, 0) / confidences.length,
              )
            : null,
        overallVerdict: this.deriveOverallVerdict(verdictCounts),
      },
      claims: mappedClaims,
    };
  }

  private mapVerification(v: {
    id: string;
    claimId: string;
    verdict: string;
    confidence: number;
    explanation: string;
    createdAt: Date;
    evidence: {
      id: string;
      verificationId: string;
      title: string;
      url: string;
      publisher: string;
      snippet: string;
      createdAt: Date;
    }[];
  }): VerificationDto {
    const evidence: EvidenceDto[] = v.evidence.map((e) => ({
      id: e.id,
      verificationId: e.verificationId,
      title: e.title,
      url: e.url,
      publisher: e.publisher,
      snippet: e.snippet,
      createdAt: e.createdAt,
    }));
    return {
      id: v.id,
      claimId: v.claimId,
      verdict: v.verdict as VerificationVerdict,
      confidence: v.confidence,
      explanation: v.explanation,
      createdAt: v.createdAt,
      evidence,
    };
  }

  private tallyVerdicts(claims: ClaimWithVerificationDto[]): VerdictCounts {
    const counts = Object.fromEntries(
      Object.values(VerificationVerdict).map((v) => [v, 0]),
    ) as VerdictCounts;

    for (const claim of claims) {
      if (claim.verification) {
        counts[claim.verification.verdict] += 1;
      }
    }
    return counts;
  }

  /**
   * Single "headline" verdict: how accurate the decided claims are on average.
   * TRUE and FALSE are reserved for reports without any exception, and without
   * a verdict on at least half of the claims there is no headline to give.
   */
  private deriveOverallVerdict(
    counts: VerdictCounts,
  ): VerificationVerdict | null {
    const accuracy: [VerificationVerdict, number][] = [
      [VerificationVerdict.TRUE, 1],
      [VerificationVerdict.MOSTLY_TRUE, 0.75],
      [VerificationVerdict.PARTLY_TRUE, 0.5],
      [VerificationVerdict.MISLEADING, 0.25],
      [VerificationVerdict.FALSE, 0],
    ];
    const undecided = counts[VerificationVerdict.NOT_ENOUGH_EVIDENCE];
    const decided = accuracy.reduce((sum, [v]) => sum + counts[v], 0);
    if (decided + undecided === 0) return null;
    if (decided < undecided) return VerificationVerdict.NOT_ENOUGH_EVIDENCE;

    const only = accuracy.find(([v]) => counts[v] === decided);
    if (only) return only[0];

    const score =
      accuracy.reduce((sum, [v, a]) => sum + a * counts[v], 0) / decided;
    if (score >= 0.65) return VerificationVerdict.MOSTLY_TRUE;
    if (score >= 0.35) return VerificationVerdict.PARTLY_TRUE;
    return VerificationVerdict.MISLEADING;
  }

  private toShareInfo(
    shareId: string,
    token: string,
    visibility: 'OWNER' | 'ANYONE',
    createdAt: Date,
  ): ShareInfoDto {
    return {
      shareId,
      url: `${webOrigin()}/reports/${token}`,
      visibility,
      createdAt: createdAt.toISOString(),
    };
  }
}
