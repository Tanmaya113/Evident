import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { LocalStorageProvider } from './local-storage.provider';
import { S3StorageProvider } from './s3-storage.provider';

/**
 * StorageModule
 *
 * Selects the storage backend at boot from the STORAGE_PROVIDER env var:
 *   - LOCAL (default): filesystem storage under STORAGE_LOCAL_DIR
 *   - S3: any S3-compatible bucket (AWS S3, MinIO, R2, B2, …)
 *
 * Consumers inject the 'STORAGE_PROVIDER' token typed as StorageProvider.
 */
@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: 'STORAGE_PROVIDER',
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const driver = configService.get<string>('STORAGE_PROVIDER') || 'LOCAL';
        return driver === 'S3'
          ? new S3StorageProvider(configService)
          : new LocalStorageProvider(configService);
      },
    },
  ],
  exports: ['STORAGE_PROVIDER'],
})
export class StorageModule {}
