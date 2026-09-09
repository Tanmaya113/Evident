import { Module } from '@nestjs/common';

import { SessionModule } from '../session/session.module';

import { TranscriptController } from './transcript.controller';
import { TranscriptService } from './transcript.service';
import { TranscriptRepository } from './transcript.repository';

@Module({
  imports: [SessionModule],
  controllers: [TranscriptController],
  providers: [TranscriptService, TranscriptRepository],
  exports: [TranscriptService],
})
export class TranscriptModule {}
