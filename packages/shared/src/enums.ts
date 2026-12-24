/**
 * Domain Enums for Evident
 *
 * These enums represent core business value objects shared across
 * the web client and the API. They must remain in sync with the
 * Prisma schema.
 */

/**
 * Verdict classification for a verified claim.
 * @see Domain Model EVD-DOM-001
 */
export enum Verdict {
  True = 'TRUE',
  MostlyTrue = 'MOSTLY_TRUE',
  PartlyTrue = 'PARTLY_TRUE',
  Misleading = 'MISLEADING',
  False = 'FALSE',
  NotEnoughEvidence = 'NOT_ENOUGH_EVIDENCE',
}

/**
 * VerificationVerdict enum explicitly matching SRS & Sprint 5 requirements.
 */
export enum VerificationVerdict {
  TRUE = 'TRUE',
  MOSTLY_TRUE = 'MOSTLY_TRUE',
  PARTLY_TRUE = 'PARTLY_TRUE',
  MISLEADING = 'MISLEADING',
  FALSE = 'FALSE',
  NOT_ENOUGH_EVIDENCE = 'NOT_ENOUGH_EVIDENCE',
}

/**
 * The type of verification session.
 */
export enum SessionType {
  LIVE = 'LIVE',
  VIDEO = 'VIDEO',
  PODCAST = 'PODCAST',
  TRANSCRIPT = 'TRANSCRIPT',
}

/**
 * The lifecycle status of a session.
 */
export enum SessionStatus {
  DRAFT = 'DRAFT',
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  ARCHIVED = 'ARCHIVED',
}

/**
 * The media type classification.
 */
export enum MediaType {
  AUDIO = 'AUDIO',
  VIDEO = 'VIDEO',
  DOCUMENT = 'DOCUMENT',
}

/**
 * Processing status for background workflow tracking.
 */
export enum ProcessingStatus {
  IDLE = 'IDLE',
  QUEUED = 'QUEUED',
  TRANSCRIBING = 'TRANSCRIBING',
  VERIFYING = 'VERIFYING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

/** Whether background work is queued or running for a session. */
export function isBusy(status: string | null | undefined): boolean {
  return status === 'QUEUED' || status === 'TRANSCRIBING' || status === 'VERIFYING';
}

/**
 * Event types for session timeline entries.
 */
export enum TimelineEventType {
  SESSION_CREATED = 'SESSION_CREATED',
  SESSION_UPDATED = 'SESSION_UPDATED',
  STATUS_CHANGED = 'STATUS_CHANGED',
  MEDIA_REGISTERED = 'MEDIA_REGISTERED',
  TRANSCRIPT_ADDED = 'TRANSCRIPT_ADDED',
  MEDIA_UPLOADED = 'MEDIA_UPLOADED',
  MEDIA_REMOVED = 'MEDIA_REMOVED',
  CLAIMS_DETECTED = 'CLAIMS_DETECTED',
  VERIFICATION_STARTED = 'VERIFICATION_STARTED',
  VERIFICATION_COMPLETED = 'VERIFICATION_COMPLETED',
  CLAIM_VERIFIED = 'CLAIM_VERIFIED',
  REPORT_GENERATED = 'REPORT_GENERATED',
  TRANSCRIPTION_STARTED = 'TRANSCRIPTION_STARTED',
  TRANSCRIPTION_COMPLETED = 'TRANSCRIPTION_COMPLETED',
  VERIFICATION_QUEUED = 'VERIFICATION_QUEUED',
  VERIFICATION_FAILED = 'VERIFICATION_FAILED',
}

/**
 * The lifecycle status of a claim.
 */
export enum ClaimStatus {
  Detected = 'DETECTED',
  Verifying = 'VERIFYING',
  Verified = 'VERIFIED',
  Failed = 'FAILED',
}

/**
 * The lifecycle status of a report.
 */
export enum ReportStatus {
  Generating = 'GENERATING',
  Completed = 'COMPLETED',
  Failed = 'FAILED',
  Archived = 'ARCHIVED',
}

/**
 * Shared Theme options.
 */
export enum Theme {
  SYSTEM = 'SYSTEM',
  LIGHT = 'LIGHT',
  DARK = 'DARK',
}

/**
 * Shared Language options.
 */
export enum Language {
  EN = 'EN',
}

/**
 * Supported AI Providers.
 */
export enum AIProvider {
  OPENAI = 'OPENAI',
  GEMINI = 'GEMINI',
}
