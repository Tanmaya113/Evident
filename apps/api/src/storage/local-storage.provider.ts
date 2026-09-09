import * as fs from 'fs/promises';
import * as path from 'path';

import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { StorageProvider } from './storage.types';

/**
 * DEV/TEST storage backend: writes files to the local filesystem.
 *
 * Directory layout:
 *   <STORAGE_LOCAL_DIR>/
 *   ├── media/
 *   └── transcripts/
 *
 * Used when STORAGE_PROVIDER=LOCAL (the default). For production deployments
 * select STORAGE_PROVIDER=S3 with an S3-compatible bucket.
 */
@Injectable()
export class LocalStorageProvider implements StorageProvider {
  private readonly logger = new Logger(LocalStorageProvider.name);
  /** Absolute path to the storage root directory */
  private readonly baseDir: string;

  constructor(configService?: ConfigService) {
    const configured =
      configService?.get<string>('STORAGE_LOCAL_DIR') ??
      process.env['STORAGE_LOCAL_DIR'];
    // Resolve relative paths against the workspace root so behaviour is stable
    // whether the process runs from apps/api or the repo root.
    this.baseDir = path.resolve(
      process.cwd(),
      configured || '../../storage-data',
    );
  }

  async upload(
    file: Express.Multer.File,
    folder: 'media' | 'transcripts',
  ): Promise<string> {
    const dir = path.join(this.baseDir, folder);
    await fs.mkdir(dir, { recursive: true });

    const ext = path.extname(file.originalname).toLowerCase();
    const storageKey = `${folder}/${crypto.randomUUID()}${ext}`;
    const fullPath = path.join(this.baseDir, storageKey);

    await fs.writeFile(fullPath, file.buffer);
    this.logger.log(`Stored file → ${storageKey}`);
    return storageKey;
  }

  async delete(storageKey: string): Promise<void> {
    const fullPath = path.join(this.baseDir, storageKey);
    try {
      await fs.unlink(fullPath);
      this.logger.log(`Deleted file → ${storageKey}`);
    } catch (err: unknown) {
      const error = err as NodeJS.ErrnoException;
      if (error.code === 'ENOENT') {
        // File already missing — not a hard failure
        this.logger.warn(
          `File not found during delete, skipping: ${storageKey}`,
        );
        return;
      }
      this.logger.error(`Failed to delete file ${storageKey}`, error);
      throw new InternalServerErrorException('Failed to delete stored file.');
    }
  }

  async download(storageKey: string): Promise<Buffer> {
    const fullPath = path.join(this.baseDir, storageKey);
    try {
      return await fs.readFile(fullPath);
    } catch (err: unknown) {
      this.logger.error(`Failed to read file ${storageKey}`, err);
      throw new InternalServerErrorException('Failed to read stored file.');
    }
  }

  async exists(storageKey: string): Promise<boolean> {
    try {
      await fs.access(path.join(this.baseDir, storageKey));
      return true;
    } catch {
      return false;
    }
  }
}
