import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { OpenAIProvider, OpenAISettings } from './openai.provider';
import { RequestPacer } from './request-pacer';

export const GROQ_BASE_URL = 'https://api.groq.com/openai/v1';
/** Groq's published limit for the models used here. */
export const GROQ_REQUESTS_PER_MINUTE = 10;
export const GROQ_MAX_RETRIES = 5;

/** Groq serves open models through an API that is compatible with OpenAI's. */
@Injectable()
export class GroqProvider extends OpenAIProvider {
  /** Groq counts tokens per minute (8,000), so long texts go in smaller parts. */
  readonly chunkChars = 12_000;

  protected override settings(config: ConfigService): OpenAISettings {
    return {
      name: 'Groq',
      model: config.get<string>('GROQ_MODEL') || 'openai/gpt-oss-120b',
      client: {
        apiKey: config.get<string>('GROQ_API_KEY'),
        baseURL: GROQ_BASE_URL,
        maxRetries: GROQ_MAX_RETRIES,
        fetch: new RequestPacer(GROQ_REQUESTS_PER_MINUTE).fetch,
      },
    };
  }
}
