import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ApiResponse, PrivacyProfileDto } from '@evident/shared';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';

import { UserService } from './user.service';
import { UpdatePrivacyProfileDto } from './dtos';
import { CurrentUser, RequestUser } from './current-user.decorator';

@ApiTags('privacy')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller({ path: 'privacy', version: '1' })
export class PrivacyController {
  constructor(private readonly userService: UserService) {}

  @Get()
  @ApiOperation({
    summary: 'Get current user privacy profile',
    description:
      'Returns the privacy choices and data retention rules for the authenticated user.',
  })
  @ApiOkResponse({
    description: 'Privacy profile retrieved successfully.',
  })
  async getPrivacy(
    @CurrentUser() user: RequestUser,
  ): Promise<ApiResponse<PrivacyProfileDto>> {
    const privacy = await this.userService.getPrivacyProfile(user.id);
    return {
      success: true,
      data: {
        id: privacy.id,
        userId: privacy.userId,
        saveRecordings: privacy.saveRecordings,
        saveTranscripts: privacy.saveTranscripts,
        analyticsConsent: privacy.analyticsConsent,
        retentionDays: privacy.retentionDays,
        retentionEnforced: process.env['RETENTION_PURGE_ENABLED'] === 'true',
        createdAt: privacy.createdAt,
        updatedAt: privacy.updatedAt,
      },
    };
  }

  @Patch()
  @ApiOperation({
    summary: 'Update current user privacy profile',
    description:
      'Updates and returns the privacy choices for the authenticated user.',
  })
  @ApiOkResponse({
    description: 'Privacy profile updated successfully.',
  })
  async updatePrivacy(
    @CurrentUser() user: RequestUser,
    @Body() data: UpdatePrivacyProfileDto,
  ): Promise<ApiResponse<PrivacyProfileDto>> {
    const privacy = await this.userService.updatePrivacyProfile(user.id, data);
    return {
      success: true,
      data: {
        id: privacy.id,
        userId: privacy.userId,
        saveRecordings: privacy.saveRecordings,
        saveTranscripts: privacy.saveTranscripts,
        analyticsConsent: privacy.analyticsConsent,
        retentionDays: privacy.retentionDays,
        retentionEnforced: process.env['RETENTION_PURGE_ENABLED'] === 'true',
        createdAt: privacy.createdAt,
        updatedAt: privacy.updatedAt,
      },
    };
  }
}
