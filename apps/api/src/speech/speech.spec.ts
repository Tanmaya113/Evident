import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';

import { SpeechService } from './speech.service';
import { OpenAISpeechProvider } from './providers/openai-speech.provider';
import { MockSpeechProvider } from './providers/mock-speech.provider';
import { GeminiSpeechProvider } from './providers/gemini-speech.provider';

describe('SpeechService', () => {
  let speechService: SpeechService;

  it('should initialize with MockSpeechProvider when OPENAI_API_KEY is missing', async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SpeechService,
        GeminiSpeechProvider,
        OpenAISpeechProvider,
        MockSpeechProvider,
        {
          provide: ConfigService,
          useValue: {
            get: (key: string) => (key === 'OPENAI_API_KEY' ? '' : null),
          },
        },
      ],
    }).compile();

    speechService = module.get<SpeechService>(SpeechService);
    expect(speechService.getActiveProviderName()).toBe('MockSpeechProvider');
  });

  it('should return mock transcription result from MockSpeechProvider', async () => {
    const mockProvider = new MockSpeechProvider();
    const result = await mockProvider.transcribe(
      'med_123',
      'sample-climate.mp3',
    );

    expect(result.content).toBeDefined();
    expect(result.language).toBe('en');
    expect(result.durationSeconds).toBeGreaterThan(0);
  });
});
