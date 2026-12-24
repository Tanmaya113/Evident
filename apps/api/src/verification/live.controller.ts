import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Post,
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
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ClaimWithRelations } from '../claim/claim.repository';
import { CurrentUser, RequestUser } from '../user/current-user.decorator';

import { LiveService } from './live.service';

export class LiveSegmentDto {
  @ApiProperty({
    description: 'The next stretch of transcribed speech',
    example: 'The Great Wall of China is visible from space.',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  text!: string;
}

@ApiTags('live')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller({ path: 'sessions/:id/live', version: '1' })
export class LiveController {
  constructor(private readonly liveService: LiveService) {}

  @Post('segments')
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Add live speech and fact-check the claims in it',
    description:
      'Appends to the transcript and returns only the claims newly found in this segment.',
  })
  async addSegment(
    @Param('id') sessionId: string,
    @CurrentUser() user: RequestUser,
    @Body() dto: LiveSegmentDto,
  ): Promise<ApiResponse<ClaimWithRelations[]>> {
    const claims = await this.liveService.addSegment(
      sessionId,
      user.id,
      dto.text,
    );
    return { success: true, data: claims };
  }
}
