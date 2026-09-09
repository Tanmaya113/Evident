import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AiGatewayService } from './ai-gateway.service';
import { OpenAIProvider } from './providers/openai.provider';
import { MockProvider } from './providers/mock.provider';
import { GeminiProvider } from './providers/gemini.provider';

@Module({
  imports: [ConfigModule],
  providers: [GeminiProvider, OpenAIProvider, MockProvider, AiGatewayService],
  exports: [AiGatewayService],
})
export class AiGatewayModule {}
