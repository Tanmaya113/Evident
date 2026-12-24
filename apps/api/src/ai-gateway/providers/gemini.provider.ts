import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI, Type } from '@google/genai';
import { VerificationVerdict } from '@evident/shared';

import {
  AiProvider,
  ClaimResult,
  EvidenceItem,
  VerificationResult,
} from '../interfaces/ai-provider.interface';
import {
  buildClaimPrompt,
  buildVerificationPrompt,
  parseVerification,
} from '../verification-prompt';

/** Google keeps this alias on its current stable Flash model. */
export const DEFAULT_GEMINI_MODEL = 'gemini-flash-latest';

@Injectable()
export class GeminiProvider implements AiProvider {
  private readonly logger = new Logger(GeminiProvider.name);
  private ai: GoogleGenAI | null = null;
  private readonly modelName: string;

  constructor(private readonly configService: ConfigService) {
    const apiKey =
      this.configService.get<string>('GEMINI_API_KEY') ||
      this.configService.get<string>('GOOGLE_AI_API_KEY');
    this.modelName =
      this.configService.get<string>('GEMINI_MODEL') || DEFAULT_GEMINI_MODEL;

    if (apiKey && apiKey.trim() !== '') {
      this.ai = new GoogleGenAI({ apiKey });
      this.logger.log(
        `GeminiProvider initialized with model ${this.modelName}.`,
      );
    } else {
      this.logger.warn('Gemini API key is not set.');
    }
  }

  /**
   * Check if Gemini API key is configured and valid.
   */
  isValid(): boolean {
    return this.ai !== null;
  }

  /**
   * Detect factual claims using Gemini structured JSON outputs.
   */
  async detectClaims(transcript: string): Promise<ClaimResult[]> {
    if (!this.ai) {
      throw new Error('Gemini API key is not configured or invalid.');
    }

    this.logger.log(
      `[Gemini] Detecting claims from transcript length ${transcript.length}...`,
    );

    try {
      const response = await this.ai.models.generateContent({
        model: this.modelName,
        contents: buildClaimPrompt(transcript),
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              claims: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    text: { type: Type.STRING },
                    position: { type: Type.INTEGER },
                  },
                  required: ['text', 'position'],
                },
              },
            },
            required: ['claims'],
          },
        },
      });

      const rawText = response.text || '';
      if (!rawText.trim())
        throw new Error('Gemini returned an empty response.');

      const parsed = JSON.parse(rawText) as { claims: ClaimResult[] };
      return parsed.claims || [];
    } catch (err) {
      this.logger.error('[Gemini] Claim detection failed:', err);
      throw err;
    }
  }

  /**
   * Verify a factual claim using Gemini structured JSON outputs.
   */
  async verifyClaim(
    claim: string,
    sources: EvidenceItem[] = [],
  ): Promise<VerificationResult> {
    if (!this.ai) {
      throw new Error('Gemini API key is not configured or invalid.');
    }

    const response = await this.ai.models.generateContent({
      model: this.modelName,
      contents: buildVerificationPrompt(claim, sources),
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            verdict: {
              type: Type.STRING,
              enum: Object.values(VerificationVerdict),
            },
            confidence: { type: Type.INTEGER },
            explanation: { type: Type.STRING },
            citedSources: { type: Type.ARRAY, items: { type: Type.INTEGER } },
          },
          required: ['verdict', 'confidence', 'explanation', 'citedSources'],
        },
      },
    });

    const rawText = response.text?.trim();
    if (!rawText) throw new Error('Gemini returned an empty response.');
    return parseVerification(rawText, sources);
  }
}
