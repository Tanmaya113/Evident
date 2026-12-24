import { Inject, Injectable } from '@nestjs/common';
import { prisma } from '@evident/database';

import { AuthService } from '../auth/auth.service';
import { StorageProvider } from '../storage/storage.types';

/** AccountService — lets users take their data with them, or erase it. */
@Injectable()
export class AccountService {
  constructor(
    private readonly authService: AuthService,
    @Inject('STORAGE_PROVIDER') private readonly storage: StorageProvider,
  ) {}

  /** Everything stored about a user, except the password hash and file keys. */
  async exportData(userId: string): Promise<Record<string, unknown>> {
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        email: true,
        displayName: true,
        avatarUrl: true,
        createdAt: true,
        settings: true,
        privacyProfile: true,
        sessions: {
          where: { deletedAt: null },
          orderBy: { createdAt: 'asc' },
          include: {
            transcript: true,
            mediaFiles: { omit: { storageKey: true } },
            timelineEvents: true,
            claims: {
              orderBy: { position: 'asc' },
              include: { verification: { include: { evidence: true } } },
            },
          },
        },
      },
    });
    return { exportedAt: new Date().toISOString(), ...user };
  }

  /** Permanently delete the account, its sessions and its stored files. */
  async deleteAccount(userId: string, password: string): Promise<void> {
    await this.authService.assertPassword(userId, password);
    const files = await prisma.mediaFile.findMany({
      where: { session: { userId } },
      select: { storageKey: true },
    });
    // Files first: once the rows are gone their keys are unrecoverable
    for (const { storageKey } of files) await this.storage.delete(storageKey);
    await prisma.user.delete({ where: { id: userId } });
  }
}
