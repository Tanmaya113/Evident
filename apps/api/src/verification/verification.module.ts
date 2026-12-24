import { forwardRef, Module } from '@nestjs/common';

import { SessionModule } from '../session/session.module';
import { TranscriptModule } from '../transcript/transcript.module';
import { ClaimModule } from '../claim/claim.module';
import { EvidenceModule } from '../evidence/evidence.module';
import { AiGatewayModule } from '../ai-gateway/ai-gateway.module';
import { JobQueueModule } from '../queue/job-queue.module';

import { VerificationRepository } from './verification.repository';
import { VerificationService } from './verification.service';
import { LiveController } from './live.controller';
import { LiveService } from './live.service';
import { VerificationController } from './verification.controller';

@Module({
  imports: [
    SessionModule,
    TranscriptModule,
    ClaimModule,
    EvidenceModule,
    AiGatewayModule,
    forwardRef(() => JobQueueModule),
  ],
  controllers: [VerificationController, LiveController],
  providers: [VerificationRepository, VerificationService, LiveService],
  exports: [VerificationRepository, VerificationService],
})
export class VerificationModule {}
