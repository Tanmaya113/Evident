import { Module } from '@nestjs/common';

import { StorageModule } from '../storage/storage.module';

import { SessionController } from './session.controller';
import { SessionService } from './session.service';
import { SessionRepository } from './session.repository';

@Module({
  imports: [StorageModule],
  controllers: [SessionController],
  providers: [SessionService, SessionRepository],
  exports: [SessionService],
})
export class SessionModule {}
