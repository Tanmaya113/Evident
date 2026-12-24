import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RateLimitError } from 'openai';

import {
  AiProvider,
  ClaimResult,
  VerificationResult,
} from './interfaces/ai-provider.interface';
import { EvidenceSearchService } from './evidence-search.service';
import { OpenAIProvider } from './providers/openai.provider';
import { GroqProvider } from './providers/groq.provider';
import { MockProvider } from './providers/mock.provider';
import { GeminiProvider } from './providers/gemini.provider';

const MAX_ATTEMPTS = 3;
/** Longest stretch of text sent to the model at once. */
const CHUNK_CHARS = 20_000;
/** Most claims checked in one run; each one costs an AI call. */
export const MAX_CLAIMS = 50;

/** Cut a long text at line or sentence ends. */
export function splitTranscript(text: string, size = CHUNK_CHARS): string[] {
  const chunks: string[] = [];
  let rest = text;
  while (rest.length > size) {
    const head = rest.slice(0, size);
    const end = Math.max(
      head.lastIndexOf('\n'),
      head.lastIndexOf('. ') + 1,
      head.lastIndexOf('? ') + 1,
      head.lastIndexOf('! ') + 1,
    );
    const cut = end > size / 2 ? end : size;
    chunks.push(rest.slice(0, cut));
    rest = rest.slice(cut);
  }
  if (rest.trim()) chunks.push(rest);
  return chunks;
}

@Injectable()
export class AiGatewayService implements AiProvider {
  private readonly logger = new Logger(AiGatewayService.name);
  private activeProvider: AiProvider;
  private readonly providerName: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly geminiProvider: GeminiProvider,
    private readonly openAiProvider: OpenAIProvider,
    private readonly groqProvider: GroqProvider,
    private readonly mockProvider: MockProvider,
    private readonly evidenceSearch: EvidenceSearchService,
  ) {
    const geminiKey =
      this.configService.get<string>('GEMINI_API_KEY') ||
      this.configService.get<string>('GOOGLE_AI_API_KEY');
    const openAiKey = this.configService.get<string>('OPENAI_API_KEY');

    const isGeminiValid = geminiKey && geminiKey.trim().length > 0;
    const isOpenAiValid = openAiKey && openAiKey.trim().length > 0;

    if (this.configService.get<string>('GROQ_API_KEY')?.trim()) {
      this.activeProvider = this.groqProvider;
      this.providerName = 'GroqProvider';
      this.logger.log('Active AI Provider: Groq');
    } else if (isGeminiValid) {
      this.activeProvider = this.geminiProvider;
      this.providerName = 'GeminiProvider';
      this.logger.log('Active AI Provider: Gemini');
    } else if (isOpenAiValid) {
      this.activeProvider = this.openAiProvider;
      this.providerName = 'OpenAIProvider';
      this.logger.log('Active AI Provider: OpenAI');
    } else {
      this.activeProvider = this.mockProvider;
      this.providerName = 'MockProvider';
      this.logger.log('Active AI Provider: Mock');
    }
  }

  /**
   * Return the name of the currently active provider.
   */
  getActiveProviderName(): string {
    return this.providerName;
  }

  /** Whether canned demo answers are used because no AI key is configured. */
  isDemo(): boolean {
    return this.activeProvider === this.mockProvider;
  }

  /**
   * Detect claims using the active provider. Errors propagate: reporting
   * "0 claims" for a failed call would look like a successful check.
   * Reading stops once there are more than MAX_CLAIMS, so a result longer
   * than that tells the caller some of the text was left out.
   */
  async detectClaims(transcript: string): Promise<ClaimResult[]> {
    this.logger.log(`Detecting claims with ${this.providerName}...`);
    const found = new Map<string, string>();
    for (const chunk of splitTranscript(
      transcript,
      this.activeProvider.chunkChars,
    )) {
      const claims = await this.withRetry(() =>
        this.activeProvider.detectClaims(chunk),
      );
      for (const { text } of claims) {
        const clean = text?.trim();
        const key = clean?.toLowerCase();
        if (clean && key && !found.has(key)) found.set(key, clean);
      }
      if (found.size > MAX_CLAIMS) break;
    }
    return [...found.values()].map((text, idx) => ({
      text,
      position: idx + 1,
    }));
  }

  /**
   * Retrieve evidence for a claim, then have the active provider judge it.
   */
  async verifyClaim(claim: string): Promise<VerificationResult> {
    const { sources, failed } = await this.evidenceSearch.search(claim);
    this.logger.log(
      `Verifying claim against ${sources.length} source(s) with ${this.providerName}...`,
    );
    const result = await this.withRetry(() =>
      this.activeProvider.verifyClaim(claim, sources),
    );
    if (!failed) return result;
    return {
      ...result,
      explanation: `${result.explanation} The source lookup failed, so no sources could be compared. Check again to retry.`,
    };
  }

  /** Ride out rate limits and brief outages of the provider. */
  private async withRetry<T>(call: () => Promise<T>): Promise<T> {
    for (let attempt = 1; ; attempt++) {
      try {
        return await call();
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        this.logger.warn(
          `${this.providerName} attempt ${attempt}/${MAX_ATTEMPTS} failed: ${message}`,
        );
        // The OpenAI SDK has already waited and retried on a rate limit
        if (attempt >= MAX_ATTEMPTS || err instanceof RateLimitError) throw err;
        await new Promise((r) => setTimeout(r, 1000 * 2 ** (attempt - 1)));
      }
    }
  }
}
