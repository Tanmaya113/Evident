import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { ApiResponse as ApiEnvelope } from '@evident/shared';

import { DevUserGuard } from '../user/dev-user.guard';
import { CurrentUser } from '../user/current-user.decorator';

import { ClaimService } from './claim.service';
import { ClaimWithRelations } from './claim.repository';

@ApiTags('Claims')
@Controller({ version: '1' })
@UseGuards(DevUserGuard)
export class ClaimController {
  constructor(private readonly claimService: ClaimService) {}

  @Get('sessions/:id/claims')
  @ApiOperation({ summary: 'Get all factual claims for a session' })
  @ApiParam({ name: 'id', description: 'Session ID' })
  @ApiResponse({
    status: 200,
    description: 'List of session claims with verifications and evidence',
  })
  @ApiResponse({ status: 404, description: 'Session not found' })
  async getSessionClaims(
    @Param('id') sessionId: string,
    @CurrentUser() user: { id: string },
  ): Promise<ApiEnvelope<ClaimWithRelations[]>> {
    const claims = await this.claimService.getClaimsBySession(
      sessionId,
      user.id,
    );
    return {
      success: true,
      data: claims,
    };
  }

  @Get('claims/:id')
  @ApiOperation({ summary: 'Get details for a single claim by ID' })
  @ApiParam({ name: 'id', description: 'Claim ID' })
  @ApiResponse({
    status: 200,
    description: 'Claim details with verification and evidence',
  })
  @ApiResponse({ status: 404, description: 'Claim not found' })
  async getClaim(
    @Param('id') claimId: string,
    @CurrentUser() user: { id: string },
  ): Promise<ApiEnvelope<ClaimWithRelations>> {
    const claim = await this.claimService.getClaimById(claimId, user.id);
    return {
      success: true,
      data: claim,
    };
  }
}
