import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import {
  SpeechProvider,
  TranscriptResult,
} from './interfaces/speech-provider.interface';
import { OpenAISpeechProvider } from './providers/openai-speech.provider';
import { MockSpeechProvider } from './providers/mock-speech.provider';
import { GeminiSpeechProvider } from './providers/gemini-speech.provider';

@Injectable()
export class SpeechService implements SpeechProvider {
  private readonly logger = new Logger(SpeechService.name);
  private activeProvider: SpeechProvider;
  private readonly providerName: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly geminiSpeechProvider: GeminiSpeechProvider,
    private readonly openAiSpeechProvider: OpenAISpeechProvider,
    private readonly mockSpeechProvider: MockSpeechProvider,
  ) {
    const geminiKey =
      this.configService.get<string>('GEMINI_API_KEY') ||
      this.configService.get<string>('GOOGLE_AI_API_KEY');
    const openAiKey = this.configService.get<string>('OPENAI_API_KEY');

    const isGeminiValid =
      geminiKey && geminiKey.trim().length > 0 && !geminiKey.startsWith('AQ.');
    const isOpenAiValid = openAiKey && openAiKey.trim().length > 0;

    if (isGeminiValid) {
      this.activeProvider = this.geminiSpeechProvider;
      this.providerName = 'GeminiSpeechProvider (gemini-2.5-flash)';
      this.logger.log('Active Speech Provider: Gemini');
    } else if (isOpenAiValid) {
      this.activeProvider = this.openAiSpeechProvider;
      this.providerName = 'OpenAISpeechProvider (Whisper)';
      this.logger.log('Active Speech Provider: OpenAI');
    } else {
      this.activeProvider = this.mockSpeechProvider;
      this.providerName = 'MockSpeechProvider';
      this.logger.log('Active Speech Provider: Mock');
    }
  }

  getActiveProviderName(): string {
    return this.providerName;
  }

  async transcribe(
    mediaFileId: string,
    filePath: string,
  ): Promise<TranscriptResult> {
    try {
      this.logger.log(
        `Transcribing media file ${mediaFileId} with ${this.providerName}...`,
      );
      return await this.activeProvider.transcribe(mediaFileId, filePath);
    } catch (err) {
      this.logger.error(
        `Active speech provider (${this.providerName}) failed transcription. Error: ${err instanceof Error ? err.message : String(err)}`,
      );
      if (this.providerName !== 'MockSpeechProvider') {
        throw err;
      }
      return await this.mockSpeechProvider.transcribe(mediaFileId, filePath);
    }
  }
}
