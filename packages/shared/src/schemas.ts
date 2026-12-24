import { z } from 'zod';

import {
  ClaimStatus,
  ProcessingStatus,
  ReportStatus,
  SessionStatus,
  SessionType,
  Verdict,
  VerificationVerdict,
  Theme,
  Language,
  AIProvider,
  TimelineEventType,
  MediaType,
} from './enums';

// ─── Pagination ────────────────────────────────────────────────────────────────

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type PaginationParams = z.infer<typeof paginationSchema>;

// ─── API Response Envelope ─────────────────────────────────────────────────────

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta?: Record<string, unknown>;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface PaginatedResponse<T> {
  success: true;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// ─── Session, Timeline, and Media DTOs ────────────────────────────────────────

export const sessionSchema = z.object({
  id: z.string(),
  userId: z.string(),
  title: z.string().min(1).max(255),
  description: z.string().max(1000).optional().nullable(),
  sessionType: z.nativeEnum(SessionType),
  status: z.nativeEnum(SessionStatus),
  processingStatus: z.nativeEnum(ProcessingStatus).optional().default(ProcessingStatus.IDLE),
  processingProgress: z.number().int().min(0).max(100).optional().default(0),
  processingError: z.string().optional().nullable(),
  startedAt: z.date().or(z.string()).optional().nullable(),
  completedAt: z.date().or(z.string()).optional().nullable(),
  createdAt: z.date().or(z.string()),
  updatedAt: z.date().or(z.string()),
  deletedAt: z.date().or(z.string()).optional().nullable(),
});

export type SessionDto = z.infer<typeof sessionSchema>;

export const sessionProgressSchema = z.object({
  sessionId: z.string(),
  processingStatus: z.nativeEnum(ProcessingStatus),
  processingProgress: z.number().int().min(0).max(100),
  processingError: z.string().optional().nullable(),
  updatedAt: z.date().or(z.string()),
});

export type SessionProgressDto = z.infer<typeof sessionProgressSchema>;

export const createSessionSchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().max(1000).optional(),
  sessionType: z.nativeEnum(SessionType),
});

export type CreateSessionDto = z.infer<typeof createSessionSchema>;

export const updateSessionSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  description: z.string().max(1000).optional().nullable(),
  status: z.nativeEnum(SessionStatus).optional(),
});

export type UpdateSessionDto = z.infer<typeof updateSessionSchema>;

export const timelineEntrySchema = z.object({
  id: z.string(),
  sessionId: z.string(),
  timestamp: z.date().or(z.string()),
  eventType: z.nativeEnum(TimelineEventType),
  message: z.string(),
  createdAt: z.date().or(z.string()),
});

export type TimelineEntryDto = z.infer<typeof timelineEntrySchema>;

export const mediaFileSchema = z.object({
  id: z.string(),
  sessionId: z.string(),
  filename: z.string().min(1).max(255),
  mimeType: z.string().min(1).max(100),
  mediaType: z.nativeEnum(MediaType),
  sizeBytes: z.number().int().nonnegative(),
  durationSeconds: z.number().int().nonnegative(),
  storageKey: z.string().min(1).max(512),
  uploadedAt: z.date().or(z.string()),
});

export type MediaFileDto = z.infer<typeof mediaFileSchema>;

// ─── Transcript DTOs ──────────────────────────────────────────────────────────

export const transcriptSchema = z.object({
  id: z.string(),
  sessionId: z.string(),
  content: z.string(),
  language: z.string().optional().nullable(),
  wordCount: z.number().int().nonnegative(),
  createdAt: z.date().or(z.string()),
  updatedAt: z.date().or(z.string()),
});

export type TranscriptDto = z.infer<typeof transcriptSchema>;

export const createTranscriptSchema = z.object({
  content: z.string().min(1, 'Transcript content cannot be empty'),
  language: z.string().max(10).optional(),
});

export type CreateTranscriptDto = z.infer<typeof createTranscriptSchema>;

export const updateTranscriptSchema = z.object({
  content: z.string().min(1, 'Transcript content cannot be empty').optional(),
  language: z.string().max(10).optional().nullable(),
});

export type UpdateTranscriptDto = z.infer<typeof updateTranscriptSchema>;

// ─── Claim, Verification, and Evidence DTOs ──────────────────────────────────

export const evidenceSchema = z.object({
  id: z.string(),
  verificationId: z.string(),
  title: z.string(),
  url: z.string(),
  publisher: z.string(),
  snippet: z.string(),
  createdAt: z.date().or(z.string()),
});

export type EvidenceDto = z.infer<typeof evidenceSchema>;

export const createEvidenceSchema = z.object({
  title: z.string().min(1),
  url: z.string().url().or(z.string().min(1)),
  publisher: z.string().min(1),
  snippet: z.string().min(1),
});

export type CreateEvidenceDto = z.infer<typeof createEvidenceSchema>;

export const verificationSchema = z.object({
  id: z.string(),
  claimId: z.string(),
  verdict: z.nativeEnum(VerificationVerdict),
  confidence: z.number().int().min(0).max(100),
  explanation: z.string(),
  createdAt: z.date().or(z.string()),
  evidence: z.array(evidenceSchema).optional(),
});

export type VerificationDto = z.infer<typeof verificationSchema>;

export const claimSchema = z.object({
  id: z.string(),
  sessionId: z.string(),
  transcriptId: z.string(),
  text: z.string(),
  position: z.number().int().nonnegative(),
  createdAt: z.date().or(z.string()),
  verification: verificationSchema.optional().nullable(),
});

export type ClaimDto = z.infer<typeof claimSchema>;

export const claimWithVerificationSchema = claimSchema.extend({
  verification: verificationSchema.nullable(),
});

export type ClaimWithVerificationDto = z.infer<typeof claimWithVerificationSchema>;

// ─── User DTOs ───────────────────────────────────────────────────────────────

export const userSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  displayName: z.string().nullable().optional(),
  avatarUrl: z.string().nullable().optional(),
  createdAt: z.date().or(z.string()),
  updatedAt: z.date().or(z.string()),
  deletedAt: z.date().or(z.string()).nullable().optional(),
});

export type UserDto = z.infer<typeof userSchema>;

export const updateUserSchema = z.object({
  displayName: z.string().max(255).optional(),
  avatarUrl: z.string().url().max(2048).optional().nullable(),
});

export type UpdateUserDto = z.infer<typeof updateUserSchema>;

// ─── UserSettings DTOs ────────────────────────────────────────────────────────

export const userSettingsSchema = z.object({
  id: z.string(),
  userId: z.string(),
  language: z.nativeEnum(Language),
  theme: z.nativeEnum(Theme),
  defaultAIProvider: z.nativeEnum(AIProvider),
  notificationsEnabled: z.boolean(),
  timeZone: z.string(),
  createdAt: z.date().or(z.string()),
  updatedAt: z.date().or(z.string()),
});

export type UserSettingsDto = z.infer<typeof userSettingsSchema>;

export const updateUserSettingsSchema = z.object({
  language: z.nativeEnum(Language).optional(),
  theme: z.nativeEnum(Theme).optional(),
  defaultAIProvider: z.nativeEnum(AIProvider).optional(),
  notificationsEnabled: z.boolean().optional(),
  timeZone: z.string().max(100).optional(),
});

export type UpdateUserSettingsDto = z.infer<typeof updateUserSettingsSchema>;

// ─── PrivacyProfile DTOs ──────────────────────────────────────────────────────

export const privacyProfileSchema = z.object({
  id: z.string(),
  userId: z.string(),
  saveRecordings: z.boolean(),
  saveTranscripts: z.boolean(),
  analyticsConsent: z.boolean(),
  retentionDays: z.number().int().min(1).max(3650),
  createdAt: z.date().or(z.string()),
  updatedAt: z.date().or(z.string()),
});

export type PrivacyProfileDto = z.infer<typeof privacyProfileSchema> & {
  /** Whether this server really deletes sessions past the retention period. */
  retentionEnforced?: boolean;
};

export const updatePrivacyProfileSchema = z.object({
  saveRecordings: z.boolean().optional(),
  saveTranscripts: z.boolean().optional(),
  analyticsConsent: z.boolean().optional(),
  retentionDays: z.number().int().min(1).max(3650).optional(),
});

export type UpdatePrivacyProfileDto = z.infer<typeof updatePrivacyProfileSchema>;

// ─── Report DTOs ─────────────────────────────────────────────────────────────

export type VerdictCounts = Record<VerificationVerdict, number>;

export interface SessionReportDto {
  session: {
    id: string;
    title: string;
    description: string | null;
    sessionType: string;
    status: string;
    createdAt: string;
    completedAt: string | null;
  };
  generatedAt: string;
  /** When the newest claim was checked; null without claims. */
  checkedAt: string | null;
  /** True when verdicts are canned examples from a server without an AI key. */
  demo: boolean;
  summary: {
    totalClaims: number;
    /** Claims that got a real verdict, i.e. not "not enough evidence". */
    verifiedClaims: number;
    verdictCounts: VerdictCounts;
    averageConfidence: number | null;
    overallVerdict: VerificationVerdict | null;
  };
  claims: ClaimWithVerificationDto[];
}

export interface ShareInfoDto {
  shareId: string;
  url: string;
  visibility: 'OWNER' | 'ANYONE';
  createdAt: string;
}

// ─── AI Status ───────────────────────────────────────────────────────────────

export interface AiStatusDto {
  provider: string;
  /** True when no AI key is configured and canned demo answers are used. */
  demo: boolean;
}

// ─── Re-export enums for convenience ──────────────────────────────────────────

export {
  ClaimStatus,
  ReportStatus,
  SessionStatus,
  SessionType,
  Verdict,
  Theme,
  Language,
  AIProvider,
  TimelineEventType,
  MediaType,
};
