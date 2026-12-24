import { ConfigService } from '@nestjs/config';
import { VerificationVerdict } from '@evident/shared';

import {
  bestPassage,
  EvidenceSearchService,
  keywords,
} from './evidence-search.service';
import {
  parseVerification,
  UNSOURCED_CONFIDENCE_CAP,
} from './verification-prompt';

const sources = [1, 2].map((n) => ({
  title: `Page ${n}`,
  url: `https://en.wikipedia.org/wiki/${n}`,
  publisher: 'Wikipedia',
  snippet: `Passage ${n}`,
}));

describe('parseVerification', () => {
  const reply = (extra: object) =>
    JSON.stringify({
      verdict: 'FALSE',
      confidence: 95,
      explanation: 'Because.',
      ...extra,
    });

  it('takes evidence only from the retrieved sources', () => {
    const result = parseVerification(
      reply({ citedSources: [2, 9], evidence: [{ url: 'https://made.up' }] }),
      sources,
    );
    expect(result.evidence).toEqual([sources[1]]);
    expect(result.confidence).toBe(95);
  });

  it('caps confidence and says so when nothing is cited', () => {
    const result = parseVerification(reply({ citedSources: [] }), sources);
    expect(result.confidence).toBe(UNSOURCED_CONFIDENCE_CAP);
    expect(result.explanation).toContain('general knowledge');
  });

  it('rejects an unknown verdict', () => {
    expect(() => parseVerification(reply({ verdict: 'MAYBE' }), [])).toThrow();
  });

  it('keeps every verdict value parseable', () => {
    for (const verdict of Object.values(VerificationVerdict)) {
      expect(parseVerification(reply({ verdict }), []).verdict).toBe(verdict);
    }
  });
});

describe('EvidenceSearchService', () => {
  const service = (enabled = 'true') =>
    new EvidenceSearchService({
      get: (key: string) =>
        key === 'EVIDENCE_SEARCH_ENABLED' ? enabled : undefined,
    } as unknown as ConfigService);

  afterEach(() => jest.restoreAllMocks());

  it('drops filler words but keeps numbers', () => {
    expect(keywords('The moon is 7 times the size of it')).toEqual([
      'moon',
      '7',
      'times',
      'size',
    ]);
  });

  it('picks the passage that matches the claim', () => {
    const text =
      'Bananas are grown in many tropical countries. ' +
      'Nothing here is relevant to the question at all. ' +
      'Unrelated filler sentence number three is here. ' +
      'The wall is not visible from space with the naked eye.';
    const terms = keywords('The wall is visible from space');
    expect(bestPassage(text, terms)).toContain('not visible from space');
    expect(
      bestPassage('Bananas are grown in many countries.', terms),
    ).toBeNull();
  });

  it('returns no evidence when the lookup fails', async () => {
    jest.spyOn(global, 'fetch').mockRejectedValue(new Error('offline'));
    await expect(service().search('The wall is visible')).resolves.toEqual({
      sources: [],
      failed: true,
    });
  });

  const json = (body: unknown) => new Response(JSON.stringify(body));
  const claim = 'The wall is visible from space';

  it('quotes the matching passage of the full page, and caches it', async () => {
    const url = 'https://en.wikipedia.org/wiki/Wall';
    const extract = 'The wall is not visible from space with the naked eye.';
    const fetchSpy = jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(
        json({ query: { search: [{ pageid: 1, title: 'Wall' }] } }),
      )
      .mockResolvedValueOnce(json({ query: { search: [] } }))
      .mockResolvedValueOnce(
        json({ query: { pages: { 1: { extract, fullurl: url } } } }),
      );

    const search = service();
    const expected = {
      sources: [
        { title: 'Wall', url, publisher: 'Wikipedia', snippet: extract },
      ],
      failed: false,
    };
    await expect(search.search(claim)).resolves.toEqual(expected);
    await expect(search.search(claim)).resolves.toEqual(expected);
    expect(fetchSpy).toHaveBeenCalledTimes(3);
  });

  it('falls back to the search excerpt while rate limited', async () => {
    const snippet =
      'The <span class="searchmatch">wall</span> is not visible from space.';
    const hits = [1, 2].map((pageid) => ({ pageid, title: 'Wall', snippet }));
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(new Response('', { status: 429 }))
      .mockResolvedValueOnce(json({ query: { search: hits } }));

    const { sources: result } = await service().search(claim);
    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({
      title: 'Wall',
      url: 'https://en.wikipedia.org/?curid=1',
      publisher: 'Wikipedia',
      snippet: 'The wall is not visible from space.',
    });
  });

  it('makes no request when disabled', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');
    await expect(service('false').search('The wall')).resolves.toEqual({
      sources: [],
      failed: false,
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
