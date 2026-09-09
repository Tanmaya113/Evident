import { Module } from '@nestjs/common';

import { SessionModule } from '../session/session.module';

import { ClaimRepository } from './claim.repository';
import { ClaimService } from './claim.service';
import { ClaimController } from './claim.controller';

@Module({
  imports: [SessionModule],
  controllers: [ClaimController],
  providers: [ClaimRepository, ClaimService],
  exports: [ClaimRepository, ClaimService],
})
export class ClaimModule {}
