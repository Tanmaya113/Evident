import * as fs from 'fs/promises';
import * as path from 'path';

import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { v4 as uuid } from 'uuid';

// ─── Storage Provider Interface ───────────────────────────────────────────────

/**
 * Abstraction over file storage backends.
 * Replace LocalStorageProvider with an S3Provider in a future sprint without
 * touching any business logic.
 */
export interface StorageProvider {
  /**
   * Persist a Multer file to storage and return the storage key.
   * @param file - The uploaded file buffer from Multer.
   * @param folder - Sub-folder within the storage root ('media' | 'transcripts').
   * @returns A storage key that uniquely identifies the file on disk / in the bucket.
   */
  upload(
    file: Express.Multer.File,
    folder: 'media' | 'transcripts',
  ): Promise<string>;

  /**
   * Remove a previously stored file identified by its storage key.
   */
  delete(storageKey: string): Promise<void>;

  /**
   * Resolve local absolute path for a storage key.
   */
  getFilePath(storageKey: string): string;
}

// ─── Local Storage Provider ───────────────────────────────────────────────────

/**
 * DEV-ONLY: Stores files on the local filesystem under /uploads.
 *
 * Directory layout:
 *   uploads/
 *   ├── media/
 *   └── transcripts/
 *
 * TODO (Sprint N): Replace with S3StorageProvider before production deployment.
 */
@Injectable()
export class LocalStorageProvider implements StorageProvider {
  private readonly logger = new Logger(LocalStorageProvider.name);
  /** Absolute path to the workspace /uploads directory */
  private readonly baseDir: string;

  constructor() {
    // Resolve to <workspace-root>/uploads
    this.baseDir = path.resolve(process.cwd(), '..', '..', 'uploads');
  }

  async upload(
    file: Express.Multer.File,
    folder: 'media' | 'transcripts',
  ): Promise<string> {
    const dir = path.join(this.baseDir, folder);
    await fs.mkdir(dir, { recursive: true });

    const ext = path.extname(file.originalname).toLowerCase();
    const storageKey = `${folder}/${uuid()}${ext}`;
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

  getFilePath(storageKey: string): string {
    return path.join(this.baseDir, storageKey);
  }
}
