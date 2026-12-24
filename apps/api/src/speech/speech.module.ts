import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { OpenAISpeechProvider } from './providers/openai-speech.provider';
import { GroqSpeechProvider } from './providers/groq-speech.provider';
import { MockSpeechProvider } from './providers/mock-speech.provider';
import { SpeechService } from './speech.service';
import { GeminiSpeechProvider } from './providers/gemini-speech.provider';

@Module({
  imports: [ConfigModule],
  providers: [
    GeminiSpeechProvider,
    OpenAISpeechProvider,
    GroqSpeechProvider,
    MockSpeechProvider,
    SpeechService,
  ],
  exports: [SpeechService],
})
export class SpeechModule {}
