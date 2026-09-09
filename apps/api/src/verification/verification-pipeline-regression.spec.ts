import { VerificationVerdict } from '@evident/shared';

import { MockProvider } from '../ai-gateway/providers/mock.provider';

describe('Verification Pipeline Regression Suite', () => {
  let mockProvider: MockProvider;

  beforeEach(() => {
    mockProvider = new MockProvider();
  });

  const regressionCases: Array<{
    claim: string;
    expectedVerdict: VerificationVerdict;
  }> = [
    {
      claim: 'The Constitution of India came into force on 26 January 1950.',
      expectedVerdict: VerificationVerdict.TRUE,
    },
    {
      claim: 'Narendra Modi became Prime Minister in 2014.',
      expectedVerdict: VerificationVerdict.TRUE,
    },
    {
      claim: 'Water boils at 100°C at sea level.',
      expectedVerdict: VerificationVerdict.TRUE,
    },
    {
      claim: 'The Sun revolves around the Earth.',
      expectedVerdict: VerificationVerdict.FALSE,
    },
    {
      claim: 'India is located in Europe.',
      expectedVerdict: VerificationVerdict.FALSE,
    },
    {
      claim: 'Water freezes at 50°C.',
      expectedVerdict: VerificationVerdict.FALSE,
    },
    {
      claim: 'Albert Einstein invented the telephone.',
      expectedVerdict: VerificationVerdict.FALSE,
    },
    {
      claim: 'Vaccines cause autism.',
      expectedVerdict: VerificationVerdict.FALSE,
    },
    {
      claim: 'Humans only use 10% of their brains.',
      expectedVerdict: VerificationVerdict.MISLEADING,
    },
    {
      claim: 'Lightning never strikes the same place twice.',
      expectedVerdict: VerificationVerdict.MISLEADING,
    },
    {
      claim: 'The Great Wall of China is visible from space.',
      expectedVerdict: VerificationVerdict.PARTLY_TRUE,
    },
    {
      claim: 'Vitamin C prevents the common cold.',
      expectedVerdict: VerificationVerdict.PARTLY_TRUE,
    },
    {
      claim: 'AI will replace every software engineer in the next few years.',
      expectedVerdict: VerificationVerdict.NOT_ENOUGH_EVIDENCE,
    },
    {
      claim: 'Antarctica is the largest desert.',
      expectedVerdict: VerificationVerdict.TRUE,
    },
    {
      claim: 'Sahara is the largest desert.',
      expectedVerdict: VerificationVerdict.PARTLY_TRUE,
    },
  ];

  regressionCases.forEach(({ claim, expectedVerdict }) => {
    it(`should return ${expectedVerdict} for claim: "${claim}"`, async () => {
      const result = await mockProvider.verifyClaim(claim);

      expect(result.verdict).toBe(expectedVerdict);
      expect(result.confidence).toBeGreaterThanOrEqual(0);
      expect(result.confidence).toBeLessThanOrEqual(100);
      expect(result.explanation.length).toBeGreaterThan(10);

      // Verify no generic placeholder evidence exists
      result.evidence.forEach((ev) => {
        expect(ev.title).not.toContain('Evident Verification Library');
        expect(ev.publisher).not.toContain('National Statistical Bureau');
        expect(ev.url).toBeDefined();
        expect(ev.snippet).toBeDefined();
      });
    });
  });

  it('should return NOT_ENOUGH_EVIDENCE for completely unknown speculative claim', async () => {
    const result = await mockProvider.verifyClaim(
      'An unproven quantum event happened in an unknown dimension.',
    );
    expect(result.verdict).toBe(VerificationVerdict.NOT_ENOUGH_EVIDENCE);
    expect(result.confidence).toBeLessThanOrEqual(50);
  });
});
