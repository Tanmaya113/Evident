import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { OrchestratorModule } from '../orchestrator/orchestrator.module';

import { JobQueueService } from './job-queue.service';

@Module({
  imports: [ConfigModule, OrchestratorModule],
  providers: [JobQueueService],
  exports: [JobQueueService],
})
export class JobQueueModule {}
