import { Injectable, NotFoundException } from '@nestjs/common';

import { SessionService } from '../session/session.service';

import { ClaimRepository, ClaimWithRelations } from './claim.repository';

@Injectable()
export class ClaimService {
  constructor(
    private readonly claimRepository: ClaimRepository,
    private readonly sessionService: SessionService,
  ) {}

  /**
   * Retrieve all claims for a session, verifying session ownership.
   */
  async getClaimsBySession(
    sessionId: string,
    userId: string,
  ): Promise<ClaimWithRelations[]> {
    await this.sessionService.getSession(sessionId, userId); // ownership check
    return this.claimRepository.findAllBySessionId(sessionId);
  }

  /**
   * Retrieve a single claim by ID, verifying session ownership.
   */
  async getClaimById(
    claimId: string,
    userId: string,
  ): Promise<ClaimWithRelations> {
    const claim = await this.claimRepository.findById(claimId);
    if (!claim) {
      throw new NotFoundException(`Claim ${claimId} not found.`);
    }

    await this.sessionService.getSession(claim.sessionId, userId); // ownership check
    return claim;
  }
}
