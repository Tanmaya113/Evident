import * as path from 'path';

import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { AccountModule } from './account/account.module';
import { UserModule } from './user/user.module';
import { SessionModule } from './session/session.module';
import { TranscriptModule } from './transcript/transcript.module';
import { MediaModule } from './media/media.module';
import { AiGatewayModule } from './ai-gateway/ai-gateway.module';
import { ClaimModule } from './claim/claim.module';
import { EvidenceModule } from './evidence/evidence.module';
import { VerificationModule } from './verification/verification.module';
import { SpeechModule } from './speech/speech.module';
import { JobQueueModule } from './queue/job-queue.module';
import { OrchestratorModule } from './orchestrator/orchestrator.module';
import { ReportModule } from './report/report.module';
import { RetentionModule } from './retention/retention.module';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { validateEnvironment } from './common/config/env.validation';

/**
 * AppModule — Root application module.
 */
@Module({
  imports: [
    // Environment configuration — loads and validates .env at startup
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [
        path.resolve(process.cwd(), '.env'),
        path.resolve(process.cwd(), '../../.env'),
        path.resolve(__dirname, '../../.env'),
        '.env',
      ],
      validate: validateEnvironment,
    }),

    // Per-IP rate limit; auth endpoints set a stricter one
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 300 }]),

    // Health check module
    HealthModule,

    // Authentication (register/login, JWT guard)
    AuthModule,
    AccountModule,

    // Identity Foundation (Sprint 2)
    UserModule,

    // Session Foundation (Sprint 3)
    SessionModule,

    // Media & Transcript Foundation (Sprint 4)
    TranscriptModule,
    MediaModule,

    // Evidence Verification MVP (Sprint 5)
    AiGatewayModule,
    ClaimModule,
    EvidenceModule,
    VerificationModule,

    // Production Readiness & Multi-Input (Sprint 6)
    SpeechModule,
    JobQueueModule,
    OrchestratorModule,

    // Structured Reports & Sharing (Sprint 7)
    ReportModule,

    // Data retention (opt-in purge)
    RetentionModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestIdMiddleware).forRoutes('*');
  }
}
