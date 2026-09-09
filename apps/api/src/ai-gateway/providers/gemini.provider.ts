import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI, Type } from '@google/genai';
import { VerificationVerdict } from '@evident/shared';

import {
  AiProvider,
  ClaimResult,
  VerificationResult,
} from '../interfaces/ai-provider.interface';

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
      this.configService.get<string>('GEMINI_MODEL') || 'gemini-2.5-flash';

    if (apiKey && apiKey.trim() !== '' && !apiKey.startsWith('AQ.')) {
      this.ai = new GoogleGenAI({ apiKey });
      this.logger.log(
        `GeminiProvider initialized with model ${this.modelName}.`,
      );
    } else {
      this.logger.warn('Gemini API key is invalid or placeholder.');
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

    const prompt =
      'You are an expert fact-checker. Analyze the following transcript and extract all distinct, verifiable factual statements.\n' +
      'Ignore subjective opinions, greetings, or questions.\n\n' +
      `Transcript:\n"${transcript}"\n\n` +
      'Return a JSON object with a "claims" array containing objects with "text" and "position" (1-indexed).';

    try {
      const response = await this.ai.models.generateContent({
        model: this.modelName,
        contents: prompt,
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
      this.logger.debug(
        `[Gemini] Raw claim detection response: ${rawText.slice(0, 200)}...`,
      );

      if (!rawText.trim()) return [];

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
  async verifyClaim(claim: string): Promise<VerificationResult> {
    if (!this.ai) {
      throw new Error('Gemini API key is not configured or invalid.');
    }

    this.logger.log(`[Gemini] Verifying claim: "${claim}"`);

    const prompt =
      `You are an uncompromising, rigorous, objective fact-checking AI for Evident.\n` +
      `Evaluate the following claim with scientific and historical accuracy:\n\n` +
      `Claim: "${claim}"\n\n` +
      `Rules for verdict assignment:\n` +
      `- "TRUE": Objectively accurate statement supported by established evidence (e.g. "Earth revolves around the Sun").\n` +
      `- "MOSTLY_TRUE": Accurate statement with minor caveats.\n` +
      `- "PARTLY_TRUE": Contains partial truth but lacks key context or is true only in specific edge cases (e.g. "Great Wall visible from space").\n` +
      `- "MISLEADING": Popular misconception, urban legend, or misleading framing (e.g. "Humans use only 10% of brain").\n` +
      `- "FALSE": Factually incorrect or disproven statement (e.g. "Sun revolves around Earth", "India in Europe", "Water freezes at 50C", "Vaccines cause autism").\n` +
      `- "NOT_ENOUGH_EVIDENCE": Future predictions, speculative claims, or unprovable assertions.\n\n` +
      `Return a structured JSON object containing: "verdict", "confidence" (0-100), "explanation" (claim-specific detailed reasoning), and "evidence" array (1-3 citations with title, url, publisher, snippet).`;

    try {
      const response = await this.ai.models.generateContent({
        model: this.modelName,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              verdict: {
                type: Type.STRING,
                enum: [
                  'TRUE',
                  'MOSTLY_TRUE',
                  'PARTLY_TRUE',
                  'MISLEADING',
                  'FALSE',
                  'NOT_ENOUGH_EVIDENCE',
                ],
              },
              confidence: { type: Type.INTEGER },
              explanation: { type: Type.STRING },
              evidence: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    url: { type: Type.STRING },
                    publisher: { type: Type.STRING },
                    snippet: { type: Type.STRING },
                  },
                  required: ['title', 'url', 'publisher', 'snippet'],
                },
              },
            },
            required: ['verdict', 'confidence', 'explanation', 'evidence'],
          },
        },
      });

      const rawText = response.text || '';
      this.logger.log(
        `[Gemini] Raw verification response for "${claim}":\n${rawText}`,
      );

      if (!rawText.trim()) {
        return {
          verdict: VerificationVerdict.NOT_ENOUGH_EVIDENCE,
          confidence: 0,
          explanation: `No output returned by Gemini for claim: "${claim}".`,
          evidence: [],
        };
      }

      const parsed = JSON.parse(rawText) as {
        verdict: VerificationVerdict;
        confidence: number;
        explanation: string;
        evidence: Array<{
          title: string;
          url: string;
          publisher: string;
          snippet: string;
        }>;
      };

      const validVerdicts = Object.values(VerificationVerdict) as string[];
      const verdict = validVerdicts.includes(parsed.verdict)
        ? parsed.verdict
        : VerificationVerdict.NOT_ENOUGH_EVIDENCE;

      return {
        verdict,
        confidence: Math.max(0, Math.min(100, parsed.confidence || 0)),
        explanation:
          parsed.explanation || `Verification completed for "${claim}".`,
        evidence: parsed.evidence || [],
      };
    } catch (err) {
      this.logger.error(
        `[Gemini] Claim verification failed for "${claim}":`,
        err,
      );
      return {
        verdict: VerificationVerdict.NOT_ENOUGH_EVIDENCE,
        confidence: 0,
        explanation: `Verification error: ${err instanceof Error ? err.message : String(err)}`,
        evidence: [],
      };
    }
  }
}
