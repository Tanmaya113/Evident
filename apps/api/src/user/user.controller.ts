import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ApiResponse, UserDto } from '@evident/shared';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';

import { UserService } from './user.service';
import { UpdateUserDto } from './dtos';
import { CurrentUser, RequestUser } from './current-user.decorator';

@ApiTags('users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller({ path: 'users', version: '1' })
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('me')
  @ApiOperation({
    summary: 'Get current user profile',
    description:
      'Returns the profile details of the currently authenticated user.',
  })
  @ApiOkResponse({
    description: 'User profile retrieved successfully.',
  })
  async getMe(@CurrentUser() user: RequestUser): Promise<ApiResponse<UserDto>> {
    const profile = await this.userService.getMe(user.id);
    return {
      success: true,
      data: {
        id: profile.id,
        email: profile.email,
        displayName: profile.displayName,
        avatarUrl: profile.avatarUrl,
        createdAt: profile.createdAt,
        updatedAt: profile.updatedAt,
        deletedAt: profile.deletedAt,
      },
    };
  }

  @Patch('me')
  @ApiOperation({
    summary: 'Update current user profile',
    description:
      'Updates and returns the profile details of the authenticated user.',
  })
  @ApiOkResponse({
    description: 'User profile updated successfully.',
  })
  async updateMe(
    @CurrentUser() user: RequestUser,
    @Body() data: UpdateUserDto,
  ): Promise<ApiResponse<UserDto>> {
    const profile = await this.userService.updateMe(user.id, data);
    return {
      success: true,
      data: {
        id: profile.id,
        email: profile.email,
        displayName: profile.displayName,
        avatarUrl: profile.avatarUrl,
        createdAt: profile.createdAt,
        updatedAt: profile.updatedAt,
        deletedAt: profile.deletedAt,
      },
    };
  }
}
