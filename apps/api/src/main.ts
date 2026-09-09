import { NestFactory } from '@nestjs/core';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log', 'debug', 'verbose'],
  });

  // ─── Global prefix ──────────────────────────────────────────────────────────
  app.setGlobalPrefix('api');

  // ─── API versioning ─────────────────────────────────────────────────────────
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });

  // ─── Validation ─────────────────────────────────────────────────────────────
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // ─── CORS ───────────────────────────────────────────────────────────────────
  app.enableCors({
    origin: process.env['CORS_ORIGIN'] ?? 'http://localhost:3000',
    credentials: true,
  });

  // ─── Swagger ────────────────────────────────────────────────────────────────
  if (process.env['NODE_ENV'] !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('Evident Core API')
      .setDescription(
        'REST API for the Evident evidence-based claim verification platform.\n\n' +
          '**Sprint 1**: Infrastructure placeholder. Business endpoints will be added in Sprint 2.',
      )
      .setVersion('1.0')
      .setContact('Tanmaya Raghuwanshi', '', '')
      .setLicense('UNLICENSED', '')
      .addBearerAuth()
      .addServer(
        `http://localhost:${process.env['PORT'] ?? '4000'}`,
        'Local Development',
      )
      .addTag('health', 'System health and readiness checks')
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document, {
      swaggerOptions: { persistAuthorization: true },
    });
  }

  // ─── Start ──────────────────────────────────────────────────────────────────
  const port = parseInt(process.env['PORT'] ?? '4000', 10);
  await app.listen(port, '0.0.0.0');

  console.warn(
    `[Evident API] Running on http://localhost:${port.toString()}/api`,
  );
  if (process.env['NODE_ENV'] !== 'production') {
    console.warn(
      `[Evident API] Swagger UI: http://localhost:${port.toString()}/api/docs`,
    );
  }
}

void bootstrap();
