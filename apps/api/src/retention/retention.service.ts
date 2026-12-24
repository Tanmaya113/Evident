import {
  Inject,
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnApplicationShutdown,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { prisma } from '@evident/database';

import { StorageProvider } from '../storage/storage.types';

const SWEEP_INTERVAL_MS = 6 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * RetentionService — enforces the "Data Retention Period" privacy setting.
 *
 * Permanently deletes sessions (with transcripts, claims and media files)
 * older than their owner's retentionDays. Off unless
 * RETENTION_PURGE_ENABLED=true, because the deletion cannot be undone.
 */
@Injectable()
export class RetentionService
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(RetentionService.name);
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly config: ConfigService,
    @Inject('STORAGE_PROVIDER') private readonly storage: StorageProvider,
  ) {}

  onApplicationBootstrap(): void {
    if (this.config.get<string>('RETENTION_PURGE_ENABLED') !== 'true') return;
    void this.sweep();
    this.timer = setInterval(() => void this.sweep(), SWEEP_INTERVAL_MS);
  }

  onApplicationShutdown(): void {
    if (this.timer) clearInterval(this.timer);
  }

  /** Purge every expired session; returns how many were deleted. */
  async sweep(now = new Date()): Promise<number> {
    let deleted = 0;
    try {
      const profiles = await prisma.privacyProfile.findMany({
        select: { userId: true, retentionDays: true },
      });
      for (const { userId, retentionDays } of profiles) {
        const cutoff = new Date(now.getTime() - retentionDays * DAY_MS);
        const expired = await prisma.session.findMany({
          where: { userId, createdAt: { lt: cutoff } },
          select: { id: true, mediaFiles: { select: { storageKey: true } } },
        });
        for (const session of expired) {
          // Files first: once the row is gone their keys are unrecoverable
          for (const media of session.mediaFiles) {
            await this.storage.delete(media.storageKey);
          }
          await prisma.session.delete({ where: { id: session.id } });
          deleted += 1;
        }
      }
      if (deleted > 0) {
        this.logger.log(`Retention purge deleted ${deleted} session(s).`);
      }
    } catch (err) {
      this.logger.error(
        `Retention purge failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
    return deleted;
  }
}
