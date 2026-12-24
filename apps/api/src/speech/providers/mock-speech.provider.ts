import { Injectable } from '@nestjs/common';

import {
  SpeechProvider,
  TranscriptResult,
} from '../interfaces/speech-provider.interface';

/** First line of every sample, so it is never mistaken for the recording. */
const NOTE = '[Demo mode: sample text, not the words of your recording]\n';

@Injectable()
export class MockSpeechProvider implements SpeechProvider {
  /**
   * Deterministic mock speech-to-text transcription.
   */
  async transcribe(
    _mediaFileId: string,
    filePath: string,
  ): Promise<TranscriptResult> {
    await Promise.resolve();

    const lower = filePath.toLowerCase();
    if (lower.includes('climate') || lower.includes('environment')) {
      return {
        content:
          NOTE +
          'Global renewable energy capacity expanded by 50 percent in the last calendar year. Solar power accounts for the majority of new clean energy additions worldwide.',
        language: 'en',
        durationSeconds: 45,
      };
    }

    if (lower.includes('health') || lower.includes('medical')) {
      return {
        content:
          NOTE +
          'Regular physical exercise reduces cardiovascular disease mortality by 30 percent. Adequate sleep improves cognitive function and immune health.',
        language: 'en',
        durationSeconds: 38,
      };
    }

    // Default mock transcription for uploaded audio/video files
    return {
      content:
        NOTE +
        'The global population reached 8 billion people according to official statistical records. Renewable energy investments increased significantly over the past decade.',
      language: 'en',
      durationSeconds: 60,
    };
  }
}
