import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI, { ClientOptions } from 'openai';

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

export interface OpenAISettings {
  /** Used in error messages. */
  name: string;
  model: string;
  client: ClientOptions;
}

@Injectable()
export class OpenAIProvider implements AiProvider {
  private readonly logger = new Logger(OpenAIProvider.name);
  private readonly client: OpenAI | null;
  private readonly model: string;
  private readonly name: string;

  constructor(configService: ConfigService) {
    const { name, model, client } = this.settings(configService);
    this.name = name;
    this.model = model;
    this.client = client.apiKey ? new OpenAI(client) : null;
  }

  /** Overridden by services that offer an OpenAI-compatible API. */
  protected settings(config: ConfigService): OpenAISettings {
    return {
      name: 'OpenAI',
      model: config.get<string>('OPENAI_MODEL') || 'gpt-4o-mini',
      client: { apiKey: config.get<string>('OPENAI_API_KEY') },
    };
  }

  /**
   * Detect factual claims from a text transcript.
   */
  async detectClaims(transcript: string): Promise<ClaimResult[]> {
    if (!this.client) {
      throw new Error(`${this.name} API key is not configured.`);
    }

    const completion = await this.client.chat.completions.create({
      model: this.model,
      messages: [{ role: 'user', content: buildClaimPrompt(transcript) }],
      response_format: { type: 'json_object' },
      temperature: 0.1,
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      throw new Error(`${this.name} returned an empty response.`);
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
        `Failed to parse claim detection JSON from ${this.name}`,
        err,
      );
      throw err;
    }
  }

  /**
   * Verify a single factual claim.
   */
  async verifyClaim(
    claim: string,
    sources: EvidenceItem[] = [],
  ): Promise<VerificationResult> {
    if (!this.client) {
      throw new Error(`${this.name} API key is not configured.`);
    }

    const completion = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        { role: 'user', content: buildVerificationPrompt(claim, sources) },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.1,
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      throw new Error(
        `Received empty response from ${this.name} for claim verification.`,
      );
    }
    return parseVerification(content, sources);
  }
}
