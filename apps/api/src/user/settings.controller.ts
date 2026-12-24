import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import {
  ApiResponse,
  UserSettingsDto,
  Language,
  Theme,
  AIProvider,
} from '@evident/shared';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';

import { UserService } from './user.service';
import { UpdateUserSettingsDto } from './dtos';
import { CurrentUser, RequestUser } from './current-user.decorator';

@ApiTags('settings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller({ path: 'settings', version: '1' })
export class SettingsController {
  constructor(private readonly userService: UserService) {}

  @Get()
  @ApiOperation({
    summary: 'Get current user settings',
    description:
      'Returns the preferences and settings for the authenticated user.',
  })
  @ApiOkResponse({
    description: 'User settings retrieved successfully.',
  })
  async getSettings(
    @CurrentUser() user: RequestUser,
  ): Promise<ApiResponse<UserSettingsDto>> {
    const settings = await this.userService.getSettings(user.id);
    return {
      success: true,
      data: {
        id: settings.id,
        userId: settings.userId,
        language: settings.language as unknown as Language,
        theme: settings.theme as unknown as Theme,
        defaultAIProvider: settings.defaultAIProvider as unknown as AIProvider,
        notificationsEnabled: settings.notificationsEnabled,
        timeZone: settings.timeZone,
        createdAt: settings.createdAt,
        updatedAt: settings.updatedAt,
      },
    };
  }

  @Patch()
  @ApiOperation({
    summary: 'Update current user settings',
    description:
      'Updates and returns the preferences for the authenticated user.',
  })
  @ApiOkResponse({
    description: 'User settings updated successfully.',
  })
  async updateSettings(
    @CurrentUser() user: RequestUser,
    @Body() data: UpdateUserSettingsDto,
  ): Promise<ApiResponse<UserSettingsDto>> {
    const settings = await this.userService.updateSettings(user.id, data);
    return {
      success: true,
      data: {
        id: settings.id,
        userId: settings.userId,
        language: settings.language as unknown as Language,
        theme: settings.theme as unknown as Theme,
        defaultAIProvider: settings.defaultAIProvider as unknown as AIProvider,
        notificationsEnabled: settings.notificationsEnabled,
        timeZone: settings.timeZone,
        createdAt: settings.createdAt,
        updatedAt: settings.updatedAt,
      },
    };
  }
}
