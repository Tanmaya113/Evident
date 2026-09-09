import { Module } from '@nestjs/common';

import { LocalStorageProvider } from './storage.service';

/**
 * StorageModule
 *
 * Provides the LocalStorageProvider (dev) under the StorageProvider injection token.
 * Replace LocalStorageProvider with S3StorageProvider in a future sprint.
 */
@Module({
  providers: [
    {
      provide: 'STORAGE_PROVIDER',
      useClass: LocalStorageProvider,
    },
  ],
  exports: ['STORAGE_PROVIDER'],
})
export class StorageModule {}
