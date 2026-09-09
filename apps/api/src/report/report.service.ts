import { Injectable, NotFoundException } from '@nestjs/common';
import {
  ClaimWithVerificationDto,
  EvidenceDto,
  VerificationDto,
  VerificationVerdict,
} from '@evident/shared';

import { SessionService } from '../session/session.service';
import { ClaimRepository } from '../claim/claim.repository';

import { SessionShareRepository } from './session-share.repository';

// ─── Report DTOs ───────────────────────────────────────────────────────────────

/** Verdict tally keyed by VerificationVerdict. */
export type VerdictCounts = Record<VerificationVerdict, number>;

export interface SessionReportDto {
  session: {
    id: string;
    title: string;
    description: string | null;
    sessionType: string;
    status: string;
    createdAt: string;
    completedAt: string | null;
  };
  generatedAt: string;
  summary: {
    totalClaims: number;
    verifiedClaims: number;
    verdictCounts: VerdictCounts;
    averageConfidence: number | null;
    overallVerdict: VerificationVerdict | null;
  };
  claims: ClaimWithVerificationDto[];
}

export interface ShareInfoDto {
  shareId: string;
  url: string;
  visibility: 'OWNER' | 'ANYONE';
  createdAt: string;
}

const PUBLIC_WEB_ORIGIN =
  process.env['NEXT_PUBLIC_APP_URL'] ?? 'http://localhost:3000';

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

    const verified = mappedClaims.filter((c) => c.verification !== null);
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
        overallVerdict: this.deriveOverallVerdict(
          verdictCounts,
          verified.length,
        ),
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
   * Single "headline" verdict for the report:
   * mostly-true when the weighted majority leans TRUE/MOSTLY_TRUE, etc.
   */
  private deriveOverallVerdict(
    counts: VerdictCounts,
    verifiedTotal: number,
  ): VerificationVerdict | null {
    if (verifiedTotal === 0) return null;

    const TRUE_FAMILY =
      counts[VerificationVerdict.TRUE] +
      counts[VerificationVerdict.MOSTLY_TRUE];
    const FALSE_FAMILY =
      counts[VerificationVerdict.FALSE] +
      counts[VerificationVerdict.MISLEADING];
    const PARTLY = counts[VerificationVerdict.PARTLY_TRUE];
    const UNKNOWN = counts[VerificationVerdict.NOT_ENOUGH_EVIDENCE];

    const max = Math.max(TRUE_FAMILY, FALSE_FAMILY, PARTLY, UNKNOWN);
    if (max === 0) return null;

    if (TRUE_FAMILY === max) return VerificationVerdict.MOSTLY_TRUE;
    if (FALSE_FAMILY === max) return VerificationVerdict.FALSE;
    if (PARTLY === max) return VerificationVerdict.PARTLY_TRUE;
    return VerificationVerdict.NOT_ENOUGH_EVIDENCE;
  }

  private toShareInfo(
    shareId: string,
    token: string,
    visibility: 'OWNER' | 'ANYONE',
    createdAt: Date,
  ): ShareInfoDto {
    return {
      shareId,
      url: `${PUBLIC_WEB_ORIGIN}/reports/${token}`,
      visibility,
      createdAt: createdAt.toISOString(),
    };
  }
}
