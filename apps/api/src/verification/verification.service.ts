import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { SessionStatus, TimelineEventType } from '@evident/shared';

import { SessionService } from '../session/session.service';
import { TranscriptService } from '../transcript/transcript.service';
import { AiGatewayService } from '../ai-gateway/ai-gateway.service';
import { ClaimWithRelations } from '../claim/claim.repository';

import {
  VerificationRepository,
  ClaimRunData,
  VerificationWithEvidence,
} from './verification.repository';

@Injectable()
export class VerificationService {
  constructor(
    private readonly verificationRepository: VerificationRepository,
    private readonly sessionService: SessionService,
    private readonly transcriptService: TranscriptService,
    private readonly aiGatewayService: AiGatewayService,
  ) {}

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
   * 4. Verify each claim sequentially via AI Gateway
   * 5. Persist claims, verifications, and evidence atomically in a database transaction
   * 6. Emit VERIFICATION_COMPLETED timeline event
   * 7. Return verified claims with verifications and evidence
   */
  async verifySession(
    sessionId: string,
    userId: string,
  ): Promise<ClaimWithRelations[]> {
    // 1. Session ownership and status validation
    const session = await this.sessionService.getSession(sessionId, userId);
    if ((session.status as string) === (SessionStatus.ARCHIVED as string)) {
      throw new BadRequestException('Cannot verify an archived session.');
    }

    // 2. Transcript validation
    const transcript = await this.transcriptService.getTranscript(
      sessionId,
      userId,
    );
    if (!transcript || !transcript.content || !transcript.content.trim()) {
      throw new BadRequestException(
        'Transcript is empty or missing for this session.',
      );
    }

    // 3. Log pipeline start in timeline
    await this.sessionService.addTimelineEntry(
      sessionId,
      TimelineEventType.VERIFICATION_STARTED,
      'Evidence Verification Pipeline started.',
    );

    // 4. Claim Detection
    const detectedClaims = await this.aiGatewayService.detectClaims(
      transcript.content,
    );

    await this.sessionService.addTimelineEntry(
      sessionId,
      TimelineEventType.CLAIMS_DETECTED,
      `Detected ${detectedClaims.length} factual claim(s) for verification.`,
    );

    if (detectedClaims.length === 0) {
      await this.sessionService.addTimelineEntry(
        sessionId,
        TimelineEventType.VERIFICATION_COMPLETED,
        'Verification pipeline completed with 0 claims.',
      );
      return [];
    }

    // 5. Claim Verification (sequential execution)
    const runData: ClaimRunData[] = [];
    for (const claim of detectedClaims) {
      const verification = await this.aiGatewayService.verifyClaim(claim.text);
      runData.push({
        text: claim.text,
        position: claim.position,
        verification,
      });
    }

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
      `Verification pipeline completed successfully for ${verifiedClaims.length} claim(s).`,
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
