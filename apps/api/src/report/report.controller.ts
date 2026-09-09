import {
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ApiResponse } from '@evident/shared';

import { DevUserGuard } from '../user/dev-user.guard';
import { CurrentUser, RequestUser } from '../user/current-user.decorator';

import {
  ReportService,
  SessionReportDto,
  ShareInfoDto,
} from './report.service';

@ApiTags('reports')
@ApiBearerAuth()
@UseGuards(DevUserGuard)
@Controller({ path: 'sessions/:sessionId/report', version: '1' })
export class ReportController {
  constructor(private readonly reportService: ReportService) {}

  // ─── GET /sessions/:sessionId/report ─────────────────────────────────────────

  @Get()
  @ApiOperation({
    summary: 'Get the structured verification report for a session',
    description:
      'Aggregates claims, verdicts, confidence, and evidence into a structured report.',
  })
  @ApiParam({ name: 'sessionId', description: 'Session ID' })
  @ApiOkResponse({ description: 'Report assembled.' })
  async getReport(
    @Param('sessionId') sessionId: string,
    @CurrentUser() user: RequestUser,
  ): Promise<ApiResponse<SessionReportDto>> {
    const report = await this.reportService.getReport(sessionId, user.id);
    return { success: true, data: report };
  }

  // ─── POST /sessions/:sessionId/report/share ──────────────────────────────────

  @Post('share')
  @ApiOperation({
    summary: 'Create (or return) a public share link for this report',
  })
  @ApiParam({ name: 'sessionId', description: 'Session ID' })
  @ApiOkResponse({ description: 'Share link available.' })
  async createShare(
    @Param('sessionId') sessionId: string,
    @CurrentUser() user: RequestUser,
  ): Promise<ApiResponse<ShareInfoDto>> {
    const share = await this.reportService.createShare(sessionId, user.id);
    return { success: true, data: share };
  }

  // ─── GET /sessions/:sessionId/report/share ───────────────────────────────────

  @Get('share')
  @ApiOperation({
    summary: 'Read the current share link info for this report',
  })
  @ApiParam({ name: 'sessionId', description: 'Session ID' })
  @ApiOkResponse({ description: 'Share info or null when not shared.' })
  async getShare(
    @Param('sessionId') sessionId: string,
    @CurrentUser() user: RequestUser,
  ): Promise<ApiResponse<ShareInfoDto | null>> {
    const share = await this.reportService.getShare(sessionId, user.id);
    return { success: true, data: share };
  }

  // ─── DELETE /sessions/:sessionId/report/share ────────────────────────────────

  @Delete('share')
  @ApiOperation({
    summary: 'Revoke the public share link for this report',
    description: 'The token stops resolving immediately.',
  })
  @ApiParam({ name: 'sessionId', description: 'Session ID' })
  @ApiNoContentResponse({ description: 'Share link revoked.' })
  async revokeShare(
    @Param('sessionId') sessionId: string,
    @CurrentUser() user: RequestUser,
  ): Promise<void> {
    await this.reportService.revokeShare(sessionId, user.id);
  }
}
