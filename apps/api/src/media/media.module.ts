import { forwardRef, Module } from '@nestjs/common';

import { SessionModule } from '../session/session.module';
import { StorageModule } from '../storage/storage.module';
import { JobQueueModule } from '../queue/job-queue.module';

import { MediaController } from './media.controller';
import { MediaService } from './media.service';
import { MediaRepository } from './media.repository';

@Module({
  imports: [SessionModule, StorageModule, forwardRef(() => JobQueueModule)],
  controllers: [MediaController],
  providers: [MediaService, MediaRepository],
  exports: [MediaService],
})
export class MediaModule {}
