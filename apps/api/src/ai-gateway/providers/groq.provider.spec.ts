import { ConfigService } from '@nestjs/config';

import { AiGatewayService } from '../ai-gateway.service';
import { EvidenceSearchService } from '../evidence-search.service';

import { GeminiProvider } from './gemini.provider';
import { GroqProvider } from './groq.provider';
import { MockProvider } from './mock.provider';
import { OpenAIProvider } from './openai.provider';

const config = {
  get: (key: string) => (key.endsWith('_API_KEY') ? 'test-key' : undefined),
} as unknown as ConfigService;

const reply = (status: number, body: unknown, headers = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  });
const answer = (content: unknown) =>
  reply(200, { choices: [{ message: { content: JSON.stringify(content) } }] });
const limited = (seconds: number) =>
  reply(
    429,
    { error: { message: 'Rate limit reached' } },
    { 'retry-after': String(seconds) },
  );

describe('GroqProvider', () => {
  let fetchMock: jest.SpyInstance;
  let gateway: AiGatewayService;

  beforeEach(() => {
    jest.useFakeTimers();
    fetchMock = jest.spyOn(globalThis, 'fetch');
    gateway = new AiGatewayService(
      config,
      new GeminiProvider(config),
      new OpenAIProvider(config),
      new GroqProvider(config),
      new MockProvider(),
      {} as EvidenceSearchService,
    );
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('is used before the other providers and calls Groq', async () => {
    fetchMock.mockResolvedValue(answer({ claims: [{ text: 'A.' }] }));
    expect(gateway.getActiveProviderName()).toBe('GroqProvider');

    const claims = await gateway.detectClaims('A.');

    expect(claims).toEqual([{ text: 'A.', position: 1 }]);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.groq.com/openai/v1/chat/completions');
    expect(init.body).toContain('"model":"openai/gpt-oss-120b"');
  });

  it('sends at most 10 requests a minute and holds back the rest', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(answer({ claims: [] })));
    const all = Promise.all(
      Array.from({ length: 12 }, () => gateway.detectClaims('A.')),
    );
    await jest.advanceTimersByTimeAsync(59_000);
    expect(fetchMock).toHaveBeenCalledTimes(10);
    await jest.advanceTimersByTimeAsync(2_000);
    expect(fetchMock).toHaveBeenCalledTimes(12);
    await all;
  });

  it('waits out a short limit', async () => {
    fetchMock
      .mockResolvedValueOnce(limited(20))
      .mockResolvedValueOnce(answer({ claims: [{ text: 'A.' }] }));
    const claims = gateway.detectClaims('A.');
    await jest.advanceTimersByTimeAsync(19_000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(2_000);
    expect(await claims).toHaveLength(1);
  });

  it('stops at once when the daily limit is reached', async () => {
    fetchMock.mockResolvedValue(limited(3600));
    await expect(gateway.detectClaims('A.')).rejects.toThrow(/429.*limit/i);
    await expect(gateway.detectClaims('B.')).rejects.toThrow(/429.*limit/i);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
