import * as fs from 'fs';

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

import {
  SpeechProvider,
  TranscriptResult,
} from '../interfaces/speech-provider.interface';

@Injectable()
export class OpenAISpeechProvider implements SpeechProvider {
  private readonly logger = new Logger(OpenAISpeechProvider.name);
  private client: OpenAI | null = null;
  private readonly model: string;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    this.model = this.configService.get<string>('WHISPER_MODEL') || 'whisper-1';

    if (apiKey && apiKey.trim() !== '') {
      this.client = new OpenAI({ apiKey });
    }
  }

  /**
   * Transcribe audio/video using OpenAI Whisper API.
   */
  async transcribe(
    mediaFileId: string,
    filePath: string,
  ): Promise<TranscriptResult> {
    if (!this.client) {
      throw new Error(
        'OpenAI API key is not configured for Whisper transcription.',
      );
    }

    if (!fs.existsSync(filePath)) {
      throw new Error(`Media file not found at path: ${filePath}`);
    }

    this.logger.log(
      `Starting Whisper transcription for file ${mediaFileId} (${filePath})...`,
    );

    const fileStream = fs.createReadStream(filePath);
    const response = await this.client.audio.transcriptions.create({
      file: fileStream,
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
