import {
  Injectable,
  BadRequestException,
  ConflictException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { isBusy, SessionStatus, TimelineEventType } from '@evident/shared';

import { SessionService } from '../session/session.service';
import { TranscriptService } from '../transcript/transcript.service';
import { ClaimResult } from '../ai-gateway/interfaces/ai-provider.interface';
import { AiGatewayService, MAX_CLAIMS } from '../ai-gateway/ai-gateway.service';
import { ClaimWithRelations } from '../claim/claim.repository';

import {
  VerificationRepository,
  ClaimRunData,
  VerificationWithEvidence,
} from './verification.repository';

/** Claims checked at the same time; keeps free-tier AI quotas usable. */
const CONCURRENCY = 3;

@Injectable()
export class VerificationService {
  private readonly logger = new Logger(VerificationService.name);

  constructor(
    private readonly verificationRepository: VerificationRepository,
    private readonly sessionService: SessionService,
    private readonly transcriptService: TranscriptService,
    private readonly aiGatewayService: AiGatewayService,
  ) {}

  /**
   * Reject a verification request that cannot succeed, before it is queued.
   */
  async assertCanVerify(sessionId: string, userId: string): Promise<void> {
    const session = await this.sessionService.getSession(sessionId, userId);
    if ((session.status as string) === (SessionStatus.ARCHIVED as string)) {
      throw new BadRequestException('An archived session cannot be checked.');
    }
    if (isBusy(session.processingStatus)) {
      throw new ConflictException('This session is already being processed.');
    }
    const transcript = await this.transcriptService.getTranscript(
      sessionId,
      userId,
    );
    if (!transcript?.content?.trim()) {
      throw new BadRequestException('Add a transcript before checking claims.');
    }
  }

  /**
   * Check claims a few at a time, in order. A claim whose check keeps failing
   * is reported as unchecked; if every one fails, the run itself fails.
   */
  async checkClaims(
    claims: ClaimResult[],
    onProgress?: (done: number, total: number) => Promise<void>,
  ): Promise<ClaimRunData[]> {
    const results = new Array<ClaimRunData>(claims.length);
    let next = 0;
    let done = 0;
    let failures = 0;
    let lastError: unknown;

    const worker = async (): Promise<void> => {
      while (next < claims.length) {
        const index = next++;
        const claim = claims[index]!;
        try {
          results[index] = {
            ...claim,
            verification: await this.aiGatewayService.verifyClaim(claim.text),
          };
        } catch (err) {
          failures += 1;
          lastError = err;
          this.logger.error(
            `Claim check failed: ${err instanceof Error ? err.message : String(err)}`,
          );
          results[index] = { ...claim, verification: null };
        }
        done += 1;
        await onProgress?.(done, claims.length);
      }
    };
    await Promise.all(
      Array.from({ length: Math.min(CONCURRENCY, claims.length) }, worker),
    );

    if (claims.length > 0 && failures === claims.length) {
      throw lastError instanceof Error
        ? lastError
        : new Error('The AI provider failed for every claim.');
    }
    return results;
  }

  /**
   * Execute the complete Evidence Verification Pipeline for a session.
   *
   * Validations:
   * - Session exists and belongs to user
   * - Session status is not ARCHIVED
   * - Transcript exists and is non-empty
   *
   * Steps:
   * 1. Emit VERIFICATION_STARTED timeline event
   * 2. Detect claims via AI Gateway
   * 3. Emit CLAIMS_DETECTED timeline event
   * 4. Verify the claims via AI Gateway, a few at a time
   * 5. Persist claims, verifications, and evidence atomically in a database transaction
   * 6. Emit VERIFICATION_COMPLETED timeline event
   * 7. Return verified claims with verifications and evidence
   */
  async verifySession(
    sessionId: string,
    userId: string,
    onProgress?: (done: number, total: number) => Promise<void>,
  ): Promise<ClaimWithRelations[]> {
    // 1. Session ownership and status validation
    const session = await this.sessionService.getSession(sessionId, userId);
    if ((session.status as string) === (SessionStatus.ARCHIVED as string)) {
      throw new BadRequestException('An archived session cannot be checked.');
    }

    // 2. Transcript validation
    const transcript = await this.transcriptService.getTranscript(
      sessionId,
      userId,
    );
    if (!transcript || !transcript.content || !transcript.content.trim()) {
      throw new BadRequestException('Add a transcript before checking claims.');
    }

    // 3. Log pipeline start in timeline
    await this.sessionService.addTimelineEntry(
      sessionId,
      TimelineEventType.VERIFICATION_STARTED,
      'Started checking the transcript.',
    );

    // 4. Claim Detection
    const allClaims = await this.aiGatewayService.detectClaims(
      transcript.content,
    );
    const detectedClaims = allClaims.slice(0, MAX_CLAIMS);

    await this.sessionService.addTimelineEntry(
      sessionId,
      TimelineEventType.CLAIMS_DETECTED,
      allClaims.length > MAX_CLAIMS
        ? `Found more than ${MAX_CLAIMS} claims. Only the first ${MAX_CLAIMS} are checked.`
        : `Found ${detectedClaims.length} factual claim(s).`,
    );

    if (detectedClaims.length === 0) {
      // Drop results of an earlier transcript version
      await this.verificationRepository.replaceVerificationRunTransaction(
        sessionId,
        transcript.id,
        [],
      );
      await this.sessionService.addTimelineEntry(
        sessionId,
        TimelineEventType.VERIFICATION_COMPLETED,
        'Finished: the transcript contains no factual claims.',
      );
      return [];
    }

    // 5. Claim Verification
    const runData = await this.checkClaims(detectedClaims, onProgress);

    // 6. Save in atomic transaction (replaces old verification snapshot)
    const verifiedClaims =
      await this.verificationRepository.replaceVerificationRunTransaction(
        sessionId,
        transcript.id,
        runData,
      );

    // 7. Log pipeline completion in timeline
    await this.sessionService.addTimelineEntry(
      sessionId,
      TimelineEventType.VERIFICATION_COMPLETED,
      `Finished checking ${verifiedClaims.length} claim(s).`,
    );

    return verifiedClaims;
  }

  /**
   * Retrieve verification details for a claim by claim ID.
   */
  async getVerificationByClaimId(
    claimId: string,
  ): Promise<VerificationWithEvidence> {
    const verification =
      await this.verificationRepository.findByClaimId(claimId);
    if (!verification) {
      throw new NotFoundException(
        `Verification for claim ${claimId} not found.`,
      );
    }
    return verification;
  }
}
