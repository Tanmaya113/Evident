import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { VerificationVerdict } from '@evident/shared';

import { AiGatewayService, splitTranscript } from './ai-gateway.service';
import { EvidenceSearchService } from './evidence-search.service';
import { OpenAIProvider } from './providers/openai.provider';
import { GroqProvider } from './providers/groq.provider';
import { MockProvider } from './providers/mock.provider';
import { GeminiProvider } from './providers/gemini.provider';

describe('AiGatewayService', () => {
  let service: AiGatewayService;
  const search = jest.fn().mockResolvedValue({ sources: [], failed: false });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AiGatewayService,
        GeminiProvider,
        OpenAIProvider,
        GroqProvider,
        MockProvider,
        { provide: EvidenceSearchService, useValue: { search } },
        {
          provide: ConfigService,
          useValue: {
            get: (key: string) => {
              if (key === 'OPENAI_API_KEY') return ''; // Empty API key -> forces MockProvider
              return null;
            },
          },
        },
      ],
    }).compile();

    service = module.get<AiGatewayService>(AiGatewayService);
  });

  it('should initialize with MockProvider when OPENAI_API_KEY is missing or empty', () => {
    expect(service.getActiveProviderName()).toBe('MockProvider');
  });

  it('should detect claims using MockProvider', async () => {
    const transcript =
      'The earth revolves around the sun. Solar energy is growing rapidly.';
    const claims = await service.detectClaims(transcript);

    expect(claims.length).toBeGreaterThan(0);
    expect(claims[0]).toHaveProperty('text');
    expect(claims[0]).toHaveProperty('position');
  });

  it('should verify a claim returning structured verdict and evidence', async () => {
    const claim = 'The earth revolves around the sun.';
    const result = await service.verifyClaim(claim);

    expect(result).toHaveProperty('verdict');
    expect(result.verdict).toBe(VerificationVerdict.TRUE);
    expect(result.confidence).toBeGreaterThanOrEqual(0);
    expect(result.confidence).toBeLessThanOrEqual(100);
    expect(result.explanation.length).toBeGreaterThan(10);
    expect(result.evidence.length).toBeGreaterThan(0);
  });

  it('should not judge an unknown claim by the words in it', async () => {
    const sources = [
      { title: 'T', url: 'https://x.test', publisher: 'P', snippet: 'S' },
    ];
    search.mockResolvedValueOnce({ sources, failed: false });
    const result = await service.verifyClaim('The fake fur market is growing.');

    expect(result.verdict).toBe(VerificationVerdict.NOT_ENOUGH_EVIDENCE);
    expect(result.confidence).toBe(0);
    expect(result.explanation).toContain('Demo mode');
    expect(result.evidence).toEqual(sources);
  });

  it('should never confirm the opposite of an example claim', async () => {
    for (const claim of [
      'Tokyo is not the capital of Japan.',
      'Mount Everest is not the tallest mountain on Earth.',
      'DNA has nothing to do with genetic information.',
    ]) {
      const result = await service.verifyClaim(claim);
      expect(result.verdict).toBe(VerificationVerdict.NOT_ENOUGH_EVIDENCE);
    }
  });

  it('should say when the source lookup failed', async () => {
    search.mockResolvedValueOnce({ sources: [], failed: true });
    const result = await service.verifyClaim('Something unknown happened.');
    expect(result.explanation).toContain('source lookup failed');
  });

  it('should split long text without losing any of it', () => {
    const text = 'One sentence here. '.repeat(50);
    const chunks = splitTranscript(text, 100);
    expect(chunks.join('')).toBe(text);
    expect(chunks.every((c) => c.length <= 100)).toBe(true);
    expect(chunks[0]).toMatch(/\.$/);
  });

  it('should use Gemini for keys in the current "AQ." format', () => {
    const config = {
      get: (key: string) => (key === 'GEMINI_API_KEY' ? 'AQ.test' : undefined),
    } as unknown as ConfigService;
    const gateway = new AiGatewayService(
      config,
      new GeminiProvider(config),
      new OpenAIProvider(config),
      new GroqProvider(config),
      new MockProvider(),
      {} as EvidenceSearchService,
    );
    expect(gateway.getActiveProviderName()).toBe('GeminiProvider');
    expect(gateway.isDemo()).toBe(false);
  });

  it('should surface a provider failure instead of reporting zero claims', async () => {
    jest.useFakeTimers();
    jest
      .spyOn(MockProvider.prototype, 'detectClaims')
      .mockRejectedValue(new Error('provider down'));
    const outcome = expect(service.detectClaims('text')).rejects.toThrow(
      'provider down',
    );
    await jest.runAllTimersAsync();
    await outcome;
    jest.useRealTimers();
    jest.restoreAllMocks();
  });
});
