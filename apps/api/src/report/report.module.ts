import { Module } from '@nestjs/common';

import { SessionModule } from '../session/session.module';
import { ClaimModule } from '../claim/claim.module';

import { ReportService } from './report.service';
import { SessionShareRepository } from './session-share.repository';
import { ReportController } from './report.controller';
import { PublicReportController } from './public-report.controller';

@Module({
  imports: [SessionModule, ClaimModule],
  controllers: [ReportController, PublicReportController],
  providers: [ReportService, SessionShareRepository],
  exports: [ReportService],
})
export class ReportModule {}
