import * as fs from 'fs';
import * as path from 'path';

import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI, { toFile } from 'openai';

import { OpenAISettings } from '../../ai-gateway/providers/openai.provider';
import {
  SpeechProvider,
  TranscriptResult,
} from '../interfaces/speech-provider.interface';

/** Upload limit of the transcription APIs of OpenAI and Groq (free plan). */
const MAX_BYTES = 25 * 1024 * 1024;

@Injectable()
export class OpenAISpeechProvider implements SpeechProvider {
  private readonly logger = new Logger(OpenAISpeechProvider.name);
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
      model: config.get<string>('WHISPER_MODEL') || 'whisper-1',
      client: { apiKey: config.get<string>('OPENAI_API_KEY') },
    };
  }

  /**
   * Transcribe audio/video using Whisper.
   */
  async transcribe(
    mediaFileId: string,
    filePath: string,
  ): Promise<TranscriptResult> {
    if (!this.client) {
      throw new Error(
        `${this.name} API key is not configured for Whisper transcription.`,
      );
    }

    if (!fs.existsSync(filePath)) {
      throw new Error(`Media file not found at path: ${filePath}`);
    }

    if (/\.mov$/i.test(filePath)) {
      throw new BadRequestException(
        'This server cannot transcribe .mov files. Save the video as .mp4 and upload it again.',
      );
    }

    if (fs.statSync(filePath).size > MAX_BYTES) {
      throw new BadRequestException(
        'This server can only transcribe files up to 25 MB. Upload a shorter or compressed recording.',
      );
    }

    this.logger.log(
      `Starting Whisper transcription for file ${mediaFileId} (${filePath})...`,
    );

    // Not a stream: the SDK cannot send one again after a rate limit
    const file = await toFile(
      await fs.promises.readFile(filePath),
      path.basename(filePath),
    );
    const response = await this.client.audio.transcriptions.create({
      file,
      model: this.model,
      response_format: 'verbose_json',
    });

    return {
      content: response.text || '',
      language: response.language || 'en',
      durationSeconds: Math.round(response.duration || 0),
    };
  }
}
