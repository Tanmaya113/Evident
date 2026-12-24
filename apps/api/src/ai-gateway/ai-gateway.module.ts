import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AiStatusController } from './ai-status.controller';
import { EvidenceSearchService } from './evidence-search.service';
import { AiGatewayService } from './ai-gateway.service';
import { OpenAIProvider } from './providers/openai.provider';
import { GroqProvider } from './providers/groq.provider';
import { MockProvider } from './providers/mock.provider';
import { GeminiProvider } from './providers/gemini.provider';

@Module({
  imports: [ConfigModule],
  controllers: [AiStatusController],
  providers: [
    GeminiProvider,
    OpenAIProvider,
    GroqProvider,
    MockProvider,
    EvidenceSearchService,
    AiGatewayService,
  ],
  exports: [AiGatewayService],
})
export class AiGatewayModule {}
