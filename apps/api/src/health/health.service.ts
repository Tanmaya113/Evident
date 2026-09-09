import { Injectable } from '@nestjs/common';
import { prisma } from '@evident/database';

export interface HealthStatus {
  status: 'ok' | 'degraded' | 'down';
  timestamp: string;
  version: string;
  uptime: number;
}

/**
 * HealthService
 *
 * Provides system health information.
 * Sprint 2 will add database and Redis connectivity checks.
 */

export interface DetailedHealthStatus extends HealthStatus {
  checks: {
    database: 'ok' | 'down';
    queue: string;
  };
}

@Injectable()
export class HealthService {
  private readonly startTime = Date.now();
  private readonly version = process.env['npm_package_version'] ?? '0.0.1';

  check(): HealthStatus {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      version: this.version,
      uptime: Math.floor((Date.now() - this.startTime) / 1000),
    };
  }

  async ready(): Promise<DetailedHealthStatus> {
    let dbStatus: 'ok' | 'down' = 'ok';
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch {
      dbStatus = 'down';
    }

    const base = this.check();
    const isReady = dbStatus === 'ok';

    return {
      ...base,
      status: isReady ? 'ok' : 'degraded',
      checks: {
        database: dbStatus,
        queue: 'InMemoryQueue',
      },
    };
  }
}
