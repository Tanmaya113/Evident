import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ApiResponse, SessionReportDto } from '@evident/shared';

import { ReportService } from './report.service';

/**
 * PublicController — unauthenticated read-only report access via share token.
 *
 * No guard: access is granted solely by possession of the unguessable token.
 * Tokens can be revoked by the owner at any time via the authenticated API.
 */
@ApiTags('reports')
@Controller({ path: 'reports', version: '1' })
export class PublicReportController {
  constructor(private readonly reportService: ReportService) {}

  @Get(':token')
  @ApiOperation({
    summary: 'Fetch a shared session report by its public token',
    description:
      'Public, read-only access. Only ANYONE-visibility shares resolve; ' +
      'revoked or owner-only tokens return 404.',
  })
  @ApiParam({ name: 'token', description: 'Unguessable share token' })
  @ApiOkResponse({ description: 'Shared report.' })
  async getSharedReport(
    @Param('token') token: string,
  ): Promise<ApiResponse<SessionReportDto>> {
    const report = await this.reportService.getSharedReport(token);
    if (!report) {
      throw new NotFoundException('Report not found or link has been revoked.');
    }
    return { success: true, data: report };
  }
}
