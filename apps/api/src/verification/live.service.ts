import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import {
  isBusy,
  SessionStatus,
  SessionType,
  TimelineEventType,
} from '@evident/shared';

import { AiGatewayService } from '../ai-gateway/ai-gateway.service';
import { ClaimWithRelations } from '../claim/claim.repository';
import { ClaimService } from '../claim/claim.service';
import { SessionService } from '../session/session.service';
import { TranscriptService } from '../transcript/transcript.service';

import { VerificationRepository } from './verification.repository';
import { VerificationService } from './verification.service';

/** Claims are compared without case, punctuation or spacing. */
function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/**
 * LiveService — fact-checks speech while it happens.
 *
 * Each call carries the next stretch of speech. It is appended to the session
 * transcript, and claims not seen before in the session are checked and added
 * to the existing ones (a full "Verify" run replaces them instead).
 */
@Injectable()
export class LiveService {
  constructor(
    private readonly sessionService: SessionService,
    private readonly transcriptService: TranscriptService,
    private readonly claimService: ClaimService,
    private readonly aiGateway: AiGatewayService,
    private readonly verificationService: VerificationService,
    private readonly verificationRepository: VerificationRepository,
  ) {}

  async addSegment(
    sessionId: string,
    userId: string,
    rawText: string,
  ): Promise<ClaimWithRelations[]> {
    const text = rawText.trim();
    if (!text) throw new BadRequestException('The segment is empty.');

    const session = await this.sessionService.getSession(sessionId, userId);
    if ((session.sessionType as string) !== (SessionType.LIVE as string)) {
      throw new BadRequestException('This is not a live session.');
    }
    if (isBusy(session.processingStatus)) {
      // A full run replaces all claims, so new ones would be lost
      throw new ConflictException('This session is already being processed.');
    }
    if ((session.status as string) === (SessionStatus.DRAFT as string)) {
      await this.sessionService.updateSession(sessionId, userId, {
        status: SessionStatus.ACTIVE,
      });
    } else if (
      (session.status as string) !== (SessionStatus.ACTIVE as string)
    ) {
      throw new BadRequestException('This live session has ended.');
    }

    // Saved first, so speech is never lost when the check below fails
    const transcript = await this.transcriptService.appendTranscript(
      sessionId,
      text,
    );

    const detected = await this.aiGateway.detectClaims(text);
    const known = new Set(
      (await this.claimService.getClaimsBySession(sessionId, userId)).map((c) =>
        normalize(c.text),
      ),
    );
    const fresh = detected.filter((c) => {
      const key = normalize(c.text);
      if (known.has(key)) return false;
      known.add(key);
      return true;
    });
    if (fresh.length === 0) return [];

    const checked = await this.verificationService.checkClaims(fresh);
    const created = await this.verificationRepository.appendClaims(
      sessionId,
      transcript.id,
      checked,
    );
    await this.sessionService.addTimelineEntry(
      sessionId,
      TimelineEventType.CLAIMS_DETECTED,
      `Checked ${created.length} claim(s) live.`,
    );
    return created;
  }
}
