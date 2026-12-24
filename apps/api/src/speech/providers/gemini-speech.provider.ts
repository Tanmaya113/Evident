import * as fs from 'fs';
import * as path from 'path';

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';

import { DEFAULT_GEMINI_MODEL } from '../../ai-gateway/providers/gemini.provider';
import {
  SpeechProvider,
  TranscriptResult,
} from '../interfaces/speech-provider.interface';

@Injectable()
export class GeminiSpeechProvider implements SpeechProvider {
  private readonly logger = new Logger(GeminiSpeechProvider.name);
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
    }
  }

  /**
   * Transcribe audio or video media file using Gemini multimodal capabilities.
   */
  async transcribe(
    mediaFileId: string,
    filePath: string,
  ): Promise<TranscriptResult> {
    if (!this.ai) {
      throw new Error('Gemini API key is not configured.');
    }

    this.logger.log(
      `Transcribing media file ${mediaFileId} using Gemini (${this.modelName})...`,
    );

    if (!fs.existsSync(filePath)) {
      throw new Error(`Media file not found at path: ${filePath}`);
    }

    const ext = path.extname(filePath).toLowerCase();
    const mimeTypes: Record<string, string> = {
      '.mp3': 'audio/mp3',
      '.wav': 'audio/wav',
      '.m4a': 'audio/m4a',
      '.mp4': 'video/mp4',
      '.mov': 'video/quicktime',
    };
    const mimeType = mimeTypes[ext] || 'audio/mp3';

    try {
      const fileBuffer = fs.readFileSync(filePath);
      const base64Data = fileBuffer.toString('base64');

      const response = await this.ai.models.generateContent({
        model: this.modelName,
        contents: [
          {
            inlineData: {
              data: base64Data,
              mimeType: mimeType,
            },
          },
          'Please provide a verbatim, clean text transcript of the spoken words in this audio/video file. Output ONLY the raw transcript text, with no extra commentary or formatting.',
        ],
      });

      const content = response.text?.trim() || '';

      return {
        content,
        language: 'en',
        durationSeconds: content.length > 0 ? 30 : 0,
      };
    } catch (err) {
      this.logger.error(`Gemini audio/video transcription failed:`, err);
      throw err;
    }
  }
}
