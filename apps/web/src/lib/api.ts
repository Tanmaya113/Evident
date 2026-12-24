import {
  AiStatusDto,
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

import { ApiError } from './errors';

/** Shape of the auth register/login response `data` payload */
export interface AuthResponse {
  accessToken: string;
  user: {
    id: string;
    email: string;
    displayName: string | null;
  };
}

const API_BASE_URL = process.env['NEXT_PUBLIC_API_URL'] || 'http://localhost:4000';

// ─── Auth token storage ────────────────────────────────────────────────────────

const TOKEN_KEY = 'evident_token';

/** Minimal client-side token session helpers (JWT persisted in localStorage). */
export const auth = {
  getToken: (): string | null => {
    if (typeof window === 'undefined') return null;
    return window.localStorage.getItem(TOKEN_KEY);
  },
  setToken: (token: string): void => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(TOKEN_KEY, token);
  },
  clearToken: (): void => {
    if (typeof window === 'undefined') return;
    window.localStorage.removeItem(TOKEN_KEY);
  },
};

/** Builds the Authorization header when a token session exists. */
function authHeaders(): Record<string, string> {
  const token = auth.getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/** Clears the session and sends the user to the login page. */
function handleUnauthorized(): void {
  auth.clearToken();
  if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
    window.location.href = '/login';
  }
}

/** Builds an Error from a failed response, using the server's message if any. */
async function toError(response: Response): Promise<ApiError> {
  const errorText = await response.text();
  let message = `HTTP error! status: ${response.status}`;
  try {
    const body = JSON.parse(errorText) as { message?: string; error?: { message?: string } };
    message = body.message ?? body.error?.message ?? message;
  } catch {
    // ignore parse errors
  }
  return new ApiError(message, response.status);
}

/** Sends a DELETE request; these endpoints answer without a body. */
async function sendDelete(path: string, body?: unknown): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/v1${path}`, {
    method: 'DELETE',
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...authHeaders() },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (response.status === 401) handleUnauthorized();
  if (!response.ok) throw await toError(response);
}

async function fetchJson<T>(path: string, options?: RequestInit): Promise<ApiResponse<T>> {
  const url = `${API_BASE_URL}/api/v1${path}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(),
      ...options?.headers,
    },
  });

  if (response.status === 401 && !path.startsWith('/auth/')) {
    handleUnauthorized();
  }

  if (!response.ok) throw await toError(response);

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
    headers: {
      ...authHeaders(),
      // Do NOT set Content-Type — browser sets it automatically with the correct boundary
    },
  });

  if (response.status === 401) {
    handleUnauthorized();
  }

  if (!response.ok) throw await toError(response);

  return response.json() as Promise<ApiResponse<T>>;
}

export const api = {
  // ─── Auth ──────────────────────────────────────────────────────────────────
  /** Create a new account; stores the returned JWT session token */
  register: async (data: { email: string; password: string; displayName?: string }) => {
    const res = await fetchJson<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (res.success) auth.setToken(res.data.accessToken);
    return res;
  },
  /** Log in with email + password; stores the returned JWT session token */
  login: async (data: { email: string; password: string }) => {
    const res = await fetchJson<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (res.success) auth.setToken(res.data.accessToken);
    return res;
  },
  /** Clear the local session */
  logout: () => auth.clearToken(),

  // ─── User ──────────────────────────────────────────────────────────────────
  getMe: () => fetchJson<UserDto>('/users/me'),
  updateMe: (data: UpdateUserDto) =>
    fetchJson<UserDto>('/users/me', { method: 'PATCH', body: JSON.stringify(data) }),

  /** Everything stored about the user, for download */
  exportData: () => fetchJson<Record<string, unknown>>('/users/me/export'),
  /** Change the password; signs out every other device, so keep the new token */
  changePassword: async (data: { currentPassword: string; newPassword: string }) => {
    const res = await fetchJson<AuthResponse>('/users/me/password', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
    auth.setToken(res.data.accessToken);
  },
  /** Permanently delete the account and everything in it */
  deleteAccount: async (password: string) => {
    await sendDelete('/users/me', { password });
    auth.clearToken();
  },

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
  deleteSession: (id: string) => sendDelete(`/sessions/${id}`),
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
  deleteTranscript: (sessionId: string) => sendDelete(`/sessions/${sessionId}/transcript`),

  // ─── Media ─────────────────────────────────────────────────────────────────
  /** Upload a media file (.mp3, .wav, .m4a, .mp4, .mov — max 50 MB) */
  uploadMedia: (sessionId: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return fetchMultipart<MediaFileDto>(`/sessions/${sessionId}/media`, form);
  },
  listMedia: (sessionId: string) => fetchJson<MediaFileDto[]>(`/sessions/${sessionId}/media`),
  deleteMedia: (sessionId: string, mediaId: string) =>
    sendDelete(`/sessions/${sessionId}/media/${mediaId}`),

  // ─── Evidence Verification (Sprint 5) ──────────────────────────────────────
  /** Queue verification; poll the session's processingStatus for the outcome */
  verifySession: (sessionId: string) =>
    fetchJson<{ queued: boolean; message: string }>(`/sessions/${sessionId}/verify`, {
      method: 'POST',
    }),
  /** Add live speech; resolves with the claims newly checked in it */
  sendLiveSegment: (sessionId: string, text: string) =>
    fetchJson<ClaimWithVerificationDto[]>(`/sessions/${sessionId}/live/segments`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),
  /** Which AI provider the server uses, and whether it is in demo mode */
  getAiStatus: () => fetchJson<AiStatusDto>('/ai/status'),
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
  revokeReportShare: (sessionId: string) => sendDelete(`/sessions/${sessionId}/report/share`),
  /** Fetch a shared report via its public token (no auth) */
  getSharedReport: (token: string) => fetchJson<SessionReportDto>(`/reports/${token}`),
};
