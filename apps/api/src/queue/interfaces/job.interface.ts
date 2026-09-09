export enum JobType {
  TRANSCRIPTION = 'TRANSCRIPTION',
  VERIFICATION = 'VERIFICATION',
}

export interface TranscriptionJobData {
  sessionId: string;
  userId: string;
  mediaFileId: string;
  storageKey: string;
}

export interface VerificationJobData {
  sessionId: string;
  userId: string;
}

export interface JobPayload {
  id: string;
  type: JobType;
  data: TranscriptionJobData | VerificationJobData;
  attempts: number;
  maxRetries: number;
  createdAt: Date;
}
