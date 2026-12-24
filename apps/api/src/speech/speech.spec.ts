import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';

import { SpeechService } from './speech.service';
import { OpenAISpeechProvider } from './providers/openai-speech.provider';
import { GroqSpeechProvider } from './providers/groq-speech.provider';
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
        GroqSpeechProvider,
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

  it('sends recordings to Groq, and refuses .mov files', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'evident-speech-'));
    const file = (name: string) => {
      fs.writeFileSync(path.join(dir, name), 'audio');
      return path.join(dir, name);
    };
    const requests: string[] = [];
    const fetchMock = jest
      .spyOn(globalThis, 'fetch')
      .mockImplementation((url) => {
        // The SDK first tries out fetch with an empty data: address
        if (url === 'data:,') return Promise.resolve(new Response(''));
        requests.push(url as string);
        // A busy moment must not fail the recording
        return Promise.resolve(
          requests.length === 1
            ? new Response('{}', {
                status: 429,
                headers: { 'retry-after': '0.1' },
              })
            : new Response(
                JSON.stringify({
                  text: 'Hi.',
                  language: 'english',
                  duration: 1.6,
                }),
                { headers: { 'content-type': 'application/json' } },
              ),
        );
      });
    const groq = new GroqSpeechProvider({
      get: (key: string) => (key === 'GROQ_API_KEY' ? 'test-key' : undefined),
    } as unknown as ConfigService);
    try {
      expect(await groq.transcribe('m', file('a.mp3'))).toEqual({
        content: 'Hi.',
        language: 'english',
        durationSeconds: 2,
      });
      const url = 'https://api.groq.com/openai/v1/audio/transcriptions';
      expect(requests).toEqual([url, url]);
      await expect(groq.transcribe('m', file('a.mov'))).rejects.toThrow('.mp4');
      expect(requests).toHaveLength(2);
    } finally {
      fetchMock.mockRestore();
      fs.rmSync(dir, { recursive: true });
    }
  });
});
