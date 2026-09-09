import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { StorageProvider } from './storage.types';

/**
 * S3-compatible object storage provider.
 *
 * Works with AWS S3 and any S3-compatible endpoint (MinIO, Cloudflare R2,
 * Backblaze B2, …) selected via STORAGE_S3_ENDPOINT.
 *
 * Environment variables (validated in common/config/env.validation.ts):
 *   STORAGE_PROVIDER=S3
 *   STORAGE_S3_BUCKET       — target bucket name
 *   STORAGE_S3_REGION       — AWS region (e.g. us-east-1)
 *   STORAGE_S3_ENDPOINT     — custom endpoint URL for S3-compatible services (optional)
 *   STORAGE_S3_ACCESS_KEY   — access key id
 *   STORAGE_S3_SECRET_KEY   — secret access key
 *   STORAGE_S3_FORCE_PATH_STYLE — "true" for bucket-in-path addressing (required by MinIO)
 */
@Injectable()
export class S3StorageProvider implements StorageProvider {
  private readonly logger = new Logger(S3StorageProvider.name);
  private readonly client: S3Client;
  private readonly bucket: string;

  constructor(configService: ConfigService) {
    const bucket = configService.get<string>('STORAGE_S3_BUCKET');
    const region = configService.get<string>('STORAGE_S3_REGION');
    const endpoint = configService.get<string>('STORAGE_S3_ENDPOINT');
    const accessKey = configService.get<string>('STORAGE_S3_ACCESS_KEY');
    const secretKey = configService.get<string>('STORAGE_S3_SECRET_KEY');
    const forcePathStyle =
      configService.get<string>('STORAGE_S3_FORCE_PATH_STYLE') === 'true';

    if (!bucket) {
      throw new Error('STORAGE_S3_BUCKET is required when STORAGE_PROVIDER=S3');
    }

    this.bucket = bucket;
    this.client = new S3Client({
      region: region || 'us-east-1',
      ...(endpoint ? { endpoint } : {}),
      ...(accessKey && secretKey
        ? {
            credentials: { accessKeyId: accessKey, secretAccessKey: secretKey },
          }
        : {}),
      ...(forcePathStyle ? { forcePathStyle: true } : {}),
    });

    this.logger.log(
      `S3StorageProvider initialised (bucket=${bucket}${endpoint ? `, endpoint=${endpoint}` : ''})`,
    );
  }

  async upload(
    file: Express.Multer.File,
    folder: 'media' | 'transcripts',
  ): Promise<string> {
    const ext = this.getExtension(file.originalname);
    const storageKey = `${folder}/${this.generateKey()}${ext}`;

    try {
      await this.client.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: storageKey,
          Body: file.buffer,
          ContentType: file.mimetype,
        }),
      );
      this.logger.log(`Stored file → s3://${this.bucket}/${storageKey}`);
      return storageKey;
    } catch (err: unknown) {
      this.logger.error(`Failed to upload ${storageKey} to S3`, err);
      throw new InternalServerErrorException(
        'Failed to store file in object storage.',
      );
    }
  }

  async delete(storageKey: string): Promise<void> {
    try {
      await this.client.send(
        new DeleteObjectCommand({
          Bucket: this.bucket,
          Key: storageKey,
        }),
      );
      this.logger.log(`Deleted file → s3://${this.bucket}/${storageKey}`);
    } catch (err: unknown) {
      const error = err as { name?: string };
      // S3 DeleteObject is idempotent — 404 is not raised for missing keys,
      // but Surface "NoSuchKey" style errors defensively anyway.
      if (error?.name === 'NoSuchKey') {
        this.logger.warn(
          `File not found during delete, skipping: ${storageKey}`,
        );
        return;
      }
      this.logger.error(`Failed to delete ${storageKey} from S3`, err);
      throw new InternalServerErrorException(
        'Failed to delete file from object storage.',
      );
    }
  }

  async download(storageKey: string): Promise<Buffer> {
    try {
      const response = await this.client.send(
        new GetObjectCommand({
          Bucket: this.bucket,
          Key: storageKey,
        }),
      );
      const bytes = await response.Body?.transformToByteArray();
      if (!bytes) {
        throw new Error('Empty response body from S3.');
      }
      return Buffer.from(bytes);
    } catch (err: unknown) {
      this.logger.error(`Failed to download ${storageKey} from S3`, err);
      throw new InternalServerErrorException(
        'Failed to read file from object storage.',
      );
    }
  }

  exists(storageKey: string): Promise<boolean> {
    // HeadObject would be the cheapest check; downloads are rare so a simple
    // implementation reusing download() keeps the surface small.
    return this.download(storageKey)
      .then(() => true)
      .catch(() => false);
  }

  // ─── Private helpers ────────────────────────────────────────────────────────

  private getExtension(filename: string): string {
    const idx = filename.lastIndexOf('.');
    return idx >= 0 ? filename.slice(idx).toLowerCase() : '';
  }

  private generateKey(): string {
    // crypto.randomUUID is available in Node 22 without an import
    return globalThis.crypto.randomUUID();
  }
}
