import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { OpenAISettings } from '../../ai-gateway/providers/openai.provider';
import {
  GROQ_BASE_URL,
  GROQ_MAX_RETRIES,
  GROQ_REQUESTS_PER_MINUTE,
} from '../../ai-gateway/providers/groq.provider';
import { RequestPacer } from '../../ai-gateway/providers/request-pacer';

import { OpenAISpeechProvider } from './openai-speech.provider';

/** Whisper, hosted by Groq behind an OpenAI-compatible API. */
@Injectable()
export class GroqSpeechProvider extends OpenAISpeechProvider {
  protected override settings(config: ConfigService): OpenAISettings {
    return {
      name: 'Groq',
      model: 'whisper-large-v3',
      client: {
        apiKey: config.get<string>('GROQ_API_KEY'),
        baseURL: GROQ_BASE_URL,
        maxRetries: GROQ_MAX_RETRIES,
        fetch: new RequestPacer(GROQ_REQUESTS_PER_MINUTE).fetch,
      },
    };
  }
}
