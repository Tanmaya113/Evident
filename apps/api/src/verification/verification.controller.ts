import {
  Controller,
  Post,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ApiResponse as ApiEnvelope } from '@evident/shared';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../user/current-user.decorator';
import { ClaimService } from '../claim/claim.service';
import { JobQueueService } from '../queue/job-queue.service';

import { VerificationService } from './verification.service';
import { VerificationWithEvidence } from './verification.repository';

@ApiTags('Verification')
@Controller({ version: '1' })
@UseGuards(JwtAuthGuard)
export class VerificationController {
  constructor(
    private readonly verificationService: VerificationService,
    private readonly jobQueueService: JobQueueService,
    private readonly claimService: ClaimService,
  ) {}

  @Post('sessions/:id/verify')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary: 'Queue Evidence Verification Pipeline for a session',
  })
  @ApiParam({ name: 'id', description: 'Session ID' })
  @ApiResponse({
    status: 202,
    description: 'Verification pipeline queued for background execution',
  })
  @ApiResponse({
    status: 400,
    description: 'Session archived or transcript missing/empty',
  })
  @ApiResponse({ status: 404, description: 'Session not found' })
  async verifySession(
    @Param('id') sessionId: string,
    @CurrentUser() user: { id: string },
  ): Promise<ApiEnvelope<{ queued: boolean; message: string }>> {
    await this.verificationService.assertCanVerify(sessionId, user.id);
    await this.jobQueueService.enqueueVerification({
      sessionId,
      userId: user.id,
    });
    return {
      success: true,
      data: {
        queued: true,
        message: 'Verification pipeline queued for background execution.',
      },
    };
  }

  @Get('claims/:id/verification')
  @ApiOperation({
    summary: 'Get verification details and evidence for a specific claim',
  })
  @ApiParam({ name: 'id', description: 'Claim ID' })
  @ApiResponse({
    status: 200,
    description: 'Verification and evidence for claim',
  })
  @ApiResponse({ status: 404, description: 'Verification or claim not found' })
  async getClaimVerification(
    @Param('id') claimId: string,
    @CurrentUser() user: { id: string },
  ): Promise<ApiEnvelope<VerificationWithEvidence>> {
    await this.claimService.getClaimById(claimId, user.id); // ownership check
    const verification =
      await this.verificationService.getVerificationByClaimId(claimId);
    return {
      success: true,
      data: verification,
    };
  }
}
