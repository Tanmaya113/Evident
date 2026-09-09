import { forwardRef, Module } from '@nestjs/common';

import { SpeechModule } from '../speech/speech.module';
import { TranscriptModule } from '../transcript/transcript.module';
import { VerificationModule } from '../verification/verification.module';
import { SessionModule } from '../session/session.module';
import { StorageModule } from '../storage/storage.module';

import { ProcessingOrchestratorService } from './processing-orchestrator.service';

@Module({
  imports: [
    SpeechModule,
    TranscriptModule,
    forwardRef(() => VerificationModule),
    SessionModule,
    StorageModule,
  ],
  providers: [ProcessingOrchestratorService],
  exports: [ProcessingOrchestratorService],
})
export class OrchestratorModule {}
