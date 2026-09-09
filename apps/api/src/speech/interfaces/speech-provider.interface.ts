export interface TranscriptResult {
  content: string;
  language: string;
  durationSeconds: number;
}

export interface SpeechProvider {
  /**
   * Transcribe an audio or video file into plain text.
   * @param mediaFileId Unique ID of the media file
   * @param filePath Absolute path or key to the media file in storage
   */
  transcribe(mediaFileId: string, filePath: string): Promise<TranscriptResult>;
}
