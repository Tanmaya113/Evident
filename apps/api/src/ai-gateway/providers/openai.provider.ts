import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { VerificationVerdict } from '@evident/shared';

import {
  AiProvider,
  ClaimResult,
  VerificationResult,
} from '../interfaces/ai-provider.interface';

@Injectable()
export class OpenAIProvider implements AiProvider {
  private readonly logger = new Logger(OpenAIProvider.name);
  private client: OpenAI | null = null;
  private readonly model: string;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    this.model =
      this.configService.get<string>('OPENAI_MODEL') || 'gpt-4o-mini';

    if (apiKey && apiKey.trim() !== '') {
      this.client = new OpenAI({ apiKey });
    }
  }

  /**
   * Detect factual claims from a text transcript using OpenAI.
   */
  async detectClaims(transcript: string): Promise<ClaimResult[]> {
    if (!this.client) {
      throw new Error('OpenAI API key is not configured.');
    }

    const systemPrompt = `You are an expert fact-checker assistant for Evident.
Analyze the following transcript and extract all distinct, verifiable factual claims.
Ignore opinions, greetings, questions, or subjective statements.
Return JSON matching this exact structure:
{
  "claims": [
    { "text": "Claim statement", "position": 1 }
  ]
}`;

    const completion = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: transcript },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.1,
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      return [];
    }

    try {
      const parsed = JSON.parse(content) as {
        claims?: { text: string; position: number }[];
      };
      return (parsed.claims || []).map((c, idx) => ({
        text: c.text,
        position: c.position || idx + 1,
      }));
    } catch (err) {
      this.logger.error(
        'Failed to parse claim detection JSON from OpenAI',
        err,
      );
      return [];
    }
  }

  /**
   * Verify a single factual claim using OpenAI.
   */
  async verifyClaim(claim: string): Promise<VerificationResult> {
    if (!this.client) {
      throw new Error('OpenAI API key is not configured.');
    }

    const systemPrompt = `You are an expert factual claim verifier for Evident.
Evaluate the given claim against factual knowledge.
Categorize the claim verdict as exactly one of: "TRUE", "MOSTLY_TRUE", "PARTLY_TRUE", "MISLEADING", "FALSE", "NOT_ENOUGH_EVIDENCE".
Assign a confidence score between 0 and 100.
Provide a clear explanation and cite 1-3 supporting evidence sources (with title, publisher, url, and snippet).

Return JSON matching this exact structure:
{
  "verdict": "TRUE" | "MOSTLY_TRUE" | "PARTLY_TRUE" | "MISLEADING" | "FALSE" | "NOT_ENOUGH_EVIDENCE",
  "confidence": number,
  "explanation": "string",
  "evidence": [
    {
      "title": "string",
      "url": "string",
      "publisher": "string",
      "snippet": "string"
    }
  ]
}`;

    const completion = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Claim to verify: "${claim}"` },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.1,
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      throw new Error(
        'Received empty response from OpenAI for claim verification.',
      );
    }

    try {
      const parsed = JSON.parse(content) as {
        verdict: string;
        confidence: number;
        explanation: string;
        evidence?: {
          title: string;
          url: string;
          publisher: string;
          snippet: string;
        }[];
      };

      const validVerdicts = Object.values(VerificationVerdict) as string[];
      const verdict = validVerdicts.includes(parsed.verdict)
        ? (parsed.verdict as VerificationVerdict)
        : VerificationVerdict.NOT_ENOUGH_EVIDENCE;

      return {
        verdict,
        confidence: Math.min(
          100,
          Math.max(0, Math.round(parsed.confidence || 50)),
        ),
        explanation: parsed.explanation || 'No explanation provided.',
        evidence: (parsed.evidence || []).map((e) => ({
          title: e.title || 'Referenced Source',
          url: e.url || 'https://evident.local/sources',
          publisher: e.publisher || 'Verified Citation',
          snippet: e.snippet || claim,
        })),
      };
    } catch (err) {
      this.logger.error(
        'Failed to parse claim verification JSON from OpenAI',
        err,
      );
      return {
        verdict: VerificationVerdict.NOT_ENOUGH_EVIDENCE,
        confidence: 0,
        explanation: `Automated parsing failed for claim verification: ${claim}`,
        evidence: [],
      };
    }
  }
}
