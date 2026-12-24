import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiProperty,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ApiResponse } from '@evident/shared';
import { IsString } from 'class-validator';

import { AuthService } from '../auth/auth.service';
import { AuthResponseDto, ChangePasswordDto } from '../auth/dtos';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser, RequestUser } from '../user/current-user.decorator';

import { AccountService } from './account.service';

export class DeleteAccountDto {
  @ApiProperty({ description: 'Current password, as confirmation' })
  @IsString()
  password!: string;
}

@ApiTags('account')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Throttle({ default: { limit: 10, ttl: 60_000 } })
@Controller({ path: 'users/me', version: '1' })
export class AccountController {
  constructor(
    private readonly accountService: AccountService,
    private readonly authService: AuthService,
  ) {}

  @Get('export')
  @ApiOperation({ summary: 'Download all data stored about the current user' })
  async exportData(
    @CurrentUser() user: RequestUser,
  ): Promise<ApiResponse<unknown>> {
    return {
      success: true,
      data: await this.accountService.exportData(user.id),
    };
  }

  @Patch('password')
  @ApiOperation({
    summary: 'Change the password',
    description: 'Returns a new token; all earlier tokens stop working.',
  })
  async changePassword(
    @CurrentUser() user: RequestUser,
    @Body() dto: ChangePasswordDto,
  ): Promise<ApiResponse<AuthResponseDto>> {
    return {
      success: true,
      data: await this.authService.changePassword(user.id, dto),
    };
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Permanently delete the account and everything in it',
  })
  async deleteAccount(
    @CurrentUser() user: RequestUser,
    @Body() dto: DeleteAccountDto,
  ): Promise<void> {
    await this.accountService.deleteAccount(user.id, dto.password);
  }
}
