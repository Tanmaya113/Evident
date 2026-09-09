import {
  ApiResponse,
  ClaimWithVerificationDto,
  CreateSessionDto,
  CreateTranscriptDto,
  MediaFileDto,
  PrivacyProfileDto,
  SessionDto,
  SessionReportDto,
  ShareInfoDto,
  TimelineEntryDto,
  TranscriptDto,
  UpdatePrivacyProfileDto,
  UpdateSessionDto,
  UpdateTranscriptDto,
  UpdateUserDto,
  UpdateUserSettingsDto,
  UserDto,
  UserSettingsDto,
  VerificationDto,
} from '@evident/shared';

const API_BASE_URL = process.env['NEXT_PUBLIC_API_URL'] || 'http://localhost:4000';

async function fetchJson<T>(path: string, options?: RequestInit): Promise<ApiResponse<T>> {
  const url = `${API_BASE_URL}/api/v1${path}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    let errorMessage = `HTTP error! status: ${response.status}`;
    try {
      const errorJson = JSON.parse(errorText) as { message?: string; error?: { message?: string } };
      errorMessage = errorJson.message ?? errorJson.error?.message ?? errorMessage;
    } catch {
      // ignore parse errors
    }
    throw new Error(errorMessage);
  }

  return response.json() as Promise<ApiResponse<T>>;
}

/** Sends a multipart/form-data request (e.g. file uploads). */
async function fetchMultipart<T>(
  path: string,
  formData: FormData,
  method = 'POST',
): Promise<ApiResponse<T>> {
  const url = `${API_BASE_URL}/api/v1${path}`;
  const response = await fetch(url, {
    method,
    body: formData,
    // Do NOT set Content-Type — browser sets it automatically with the correct boundary
  });

  if (!response.ok) {
    const errorText = await response.text();
    let errorMessage = `HTTP error! status: ${response.status}`;
    try {
      const errorJson = JSON.parse(errorText) as { message?: string; error?: { message?: string } };
      errorMessage = errorJson.message ?? errorJson.error?.message ?? errorMessage;
    } catch {
      // ignore parse errors
    }
    throw new Error(errorMessage);
  }

  return response.json() as Promise<ApiResponse<T>>;
}

export const api = {
  // ─── User ──────────────────────────────────────────────────────────────────
  getMe: () => fetchJson<UserDto>('/users/me'),
  updateMe: (data: UpdateUserDto) =>
    fetchJson<UserDto>('/users/me', { method: 'PATCH', body: JSON.stringify(data) }),

  // ─── Settings ──────────────────────────────────────────────────────────────
  getSettings: () => fetchJson<UserSettingsDto>('/settings'),
  updateSettings: (data: UpdateUserSettingsDto) =>
    fetchJson<UserSettingsDto>('/settings', { method: 'PATCH', body: JSON.stringify(data) }),

  // ─── Privacy ───────────────────────────────────────────────────────────────
  getPrivacy: () => fetchJson<PrivacyProfileDto>('/privacy'),
  updatePrivacy: (data: UpdatePrivacyProfileDto) =>
    fetchJson<PrivacyProfileDto>('/privacy', { method: 'PATCH', body: JSON.stringify(data) }),

  // ─── Sessions ──────────────────────────────────────────────────────────────
  getSessions: () => fetchJson<SessionDto[]>('/sessions'),
  getSession: (id: string) => fetchJson<SessionDto>(`/sessions/${id}`),
  createSession: (data: CreateSessionDto) =>
    fetchJson<SessionDto>('/sessions', { method: 'POST', body: JSON.stringify(data) }),
  updateSession: (id: string, data: UpdateSessionDto) =>
    fetchJson<SessionDto>(`/sessions/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteSession: (id: string) =>
    fetch(`${API_BASE_URL}/api/v1/sessions/${id}`, { method: 'DELETE' }),
  getTimeline: (id: string) => fetchJson<TimelineEntryDto[]>(`/sessions/${id}/timeline`),

  // ─── Transcripts ───────────────────────────────────────────────────────────
  /** Paste or upsert transcript text via JSON body */
  upsertTranscript: (sessionId: string, data: CreateTranscriptDto) =>
    fetchJson<TranscriptDto>(`/sessions/${sessionId}/transcript`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  /** Upload a .txt or .md file as the session transcript (max 2 MB) */
  uploadTranscriptFile: (sessionId: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return fetchMultipart<TranscriptDto>(`/sessions/${sessionId}/transcript/upload`, form);
  },
  getTranscript: (sessionId: string) =>
    fetchJson<TranscriptDto>(`/sessions/${sessionId}/transcript`),
  updateTranscript: (sessionId: string, data: UpdateTranscriptDto) =>
    fetchJson<TranscriptDto>(`/sessions/${sessionId}/transcript`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteTranscript: (sessionId: string) =>
    fetch(`${API_BASE_URL}/api/v1/sessions/${sessionId}/transcript`, { method: 'DELETE' }),

  // ─── Media ─────────────────────────────────────────────────────────────────
  /** Upload a media file (.mp3, .wav, .m4a, .mp4, .mov — max 50 MB) */
  uploadMedia: (sessionId: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return fetchMultipart<MediaFileDto>(`/sessions/${sessionId}/media`, form);
  },
  listMedia: (sessionId: string) => fetchJson<MediaFileDto[]>(`/sessions/${sessionId}/media`),
  deleteMedia: (sessionId: string, mediaId: string) =>
    fetch(`${API_BASE_URL}/api/v1/sessions/${sessionId}/media/${mediaId}`, { method: 'DELETE' }),

  // ─── Evidence Verification (Sprint 5) ──────────────────────────────────────
  /** Execute the complete Evidence Verification Pipeline for a session */
  verifySession: (sessionId: string) =>
    fetchJson<ClaimWithVerificationDto[]>(`/sessions/${sessionId}/verify`, {
      method: 'POST',
    }),
  /** Retrieve all detected factual claims and verification results for a session */
  getSessionClaims: (sessionId: string) =>
    fetchJson<ClaimWithVerificationDto[]>(`/sessions/${sessionId}/claims`),
  /** Retrieve a single claim by ID */
  getClaim: (claimId: string) => fetchJson<ClaimWithVerificationDto>(`/claims/${claimId}`),
  /** Retrieve verification and evidence details for a claim */
  getClaimVerification: (claimId: string) =>
    fetchJson<VerificationDto>(`/claims/${claimId}/verification`),

  // ─── Reports (Sprint 7) ─────────────────────────────────────────────────────
  /** Retrieve the structured verification report for a session */
  getReport: (sessionId: string) => fetchJson<SessionReportDto>(`/sessions/${sessionId}/report`),
  /** Create (or fetch the existing) public share link for a session report */
  createReportShare: (sessionId: string) =>
    fetchJson<ShareInfoDto>(`/sessions/${sessionId}/report/share`, {
      method: 'POST',
    }),
  /** Fetch current share link info for a session report (null if not shared) */
  getReportShare: (sessionId: string) =>
    fetchJson<ShareInfoDto | null>(`/sessions/${sessionId}/report/share`),
  /** Revoke the public share link for a session report */
  revokeReportShare: (sessionId: string) =>
    fetch(`${API_BASE_URL}/api/v1/sessions/${sessionId}/report/share`, {
      method: 'DELETE',
    }),
  /** Fetch a shared report via its public token (no auth) */
  getSharedReport: (token: string) => fetchJson<SessionReportDto>(`/reports/${token}`),
};
