import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { VerificationVerdict } from '@evident/shared';

import {
  AiProvider,
  ClaimResult,
  VerificationResult,
} from './interfaces/ai-provider.interface';
import { OpenAIProvider } from './providers/openai.provider';
import { MockProvider } from './providers/mock.provider';
import { GeminiProvider } from './providers/gemini.provider';

@Injectable()
export class AiGatewayService implements AiProvider {
  private readonly logger = new Logger(AiGatewayService.name);
  private activeProvider: AiProvider;
  private readonly providerName: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly geminiProvider: GeminiProvider,
    private readonly openAiProvider: OpenAIProvider,
    private readonly mockProvider: MockProvider,
  ) {
    const geminiKey =
      this.configService.get<string>('GEMINI_API_KEY') ||
      this.configService.get<string>('GOOGLE_AI_API_KEY');
    const openAiKey = this.configService.get<string>('OPENAI_API_KEY');

    const isGeminiValid =
      geminiKey && geminiKey.trim().length > 0 && !geminiKey.startsWith('AQ.');
    const isOpenAiValid = openAiKey && openAiKey.trim().length > 0;

    if (isGeminiValid) {
      this.activeProvider = this.geminiProvider;
      this.providerName = 'GeminiProvider (gemini-2.5-flash)';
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

  /**
   * Detect claims using active provider.
   */
  async detectClaims(transcript: string): Promise<ClaimResult[]> {
    try {
      this.logger.log(`Executing detectClaims with ${this.providerName}...`);
      return await this.activeProvider.detectClaims(transcript);
    } catch (err) {
      this.logger.error(
        `Provider (${this.providerName}) failed claim detection. Error: ${err instanceof Error ? err.message : String(err)}`,
      );
      // If active provider is live (Gemini or OpenAI), do NOT silently fall back to MockProvider
      if (this.providerName !== 'MockProvider') {
        return [];
      }
      return await this.mockProvider.detectClaims(transcript);
    }
  }

  /**
   * Verify claim using active provider.
   */
  async verifyClaim(claim: string): Promise<VerificationResult> {
    try {
      this.logger.log(
        `Executing verifyClaim for "${claim}" with ${this.providerName}...`,
      );
      return await this.activeProvider.verifyClaim(claim);
    } catch (err) {
      this.logger.error(
        `Provider (${this.providerName}) failed claim verification. Error: ${err instanceof Error ? err.message : String(err)}`,
      );
      // If active provider is live (Gemini or OpenAI), return NOT_ENOUGH_EVIDENCE (NEVER fallback to Mock or TRUE!)
      if (this.providerName !== 'MockProvider') {
        return {
          verdict: VerificationVerdict.NOT_ENOUGH_EVIDENCE,
          confidence: 0,
          explanation: `Verification system error with ${this.providerName}: ${err instanceof Error ? err.message : String(err)}`,
          evidence: [],
        };
      }
      return await this.mockProvider.verifyClaim(claim);
    }
  }
}
