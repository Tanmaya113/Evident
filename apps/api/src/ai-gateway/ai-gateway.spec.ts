import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { VerificationVerdict } from '@evident/shared';

import { AiGatewayService } from './ai-gateway.service';
import { OpenAIProvider } from './providers/openai.provider';
import { MockProvider } from './providers/mock.provider';
import { GeminiProvider } from './providers/gemini.provider';

describe('AiGatewayService', () => {
  let service: AiGatewayService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AiGatewayService,
        GeminiProvider,
        OpenAIProvider,
        MockProvider,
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

  it('should handle false claim heuristics in MockProvider', async () => {
    const claim = 'The earth is flat and false.';
    const result = await service.verifyClaim(claim);

    expect(result.verdict).toBe(VerificationVerdict.FALSE);
    expect(result.confidence).toBeGreaterThanOrEqual(90);
  });
});
