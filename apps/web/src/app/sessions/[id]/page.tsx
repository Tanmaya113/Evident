'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ClaimWithVerificationDto,
  MediaFileDto,
  SessionDto,
  SessionStatus,
  SessionType,
  TimelineEntryDto,
  TimelineEventType,
  TranscriptDto,
  VerificationVerdict,
} from '@evident/shared';

import { api } from '../../../lib/api';

import ReportPanel from './report-panel';

interface Props {
  params: Promise<{ id: string }>;
}

const STATUS_STYLES: Record<string, string> = {
  [SessionStatus.DRAFT]: 'bg-slate-700/50 text-slate-300 border-slate-600/50',
  [SessionStatus.ACTIVE]: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
  [SessionStatus.COMPLETED]: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
  [SessionStatus.FAILED]: 'bg-red-500/10 text-red-400 border-red-500/30',
  [SessionStatus.ARCHIVED]: 'bg-slate-600/20 text-slate-400 border-slate-600/30',
};

const TYPE_LABELS: Record<string, string> = {
  [SessionType.LIVE]: '🎤 Live',
  [SessionType.VIDEO]: '🎥 Video',
  [SessionType.PODCAST]: '🎙 Podcast',
  [SessionType.TRANSCRIPT]: '📄 Transcript',
};

const EVENT_ICONS: Record<string, string> = {
  [TimelineEventType.SESSION_CREATED]: '✨',
  [TimelineEventType.SESSION_UPDATED]: '✏️',
  [TimelineEventType.STATUS_CHANGED]: '⚡',
  [TimelineEventType.MEDIA_REGISTERED]: '🎵',
  [TimelineEventType.TRANSCRIPT_ADDED]: '📝',
  [TimelineEventType.MEDIA_UPLOADED]: '📤',
  [TimelineEventType.MEDIA_REMOVED]: '🗑️',
  [TimelineEventType.CLAIMS_DETECTED]: '🎯',
  [TimelineEventType.VERIFICATION_STARTED]: '⚡',
  [TimelineEventType.VERIFICATION_COMPLETED]: '✅',
  [TimelineEventType.TRANSCRIPTION_STARTED]: '🎙️',
  [TimelineEventType.TRANSCRIPTION_COMPLETED]: '🗣️',
  [TimelineEventType.VERIFICATION_QUEUED]: '⏳',
  [TimelineEventType.VERIFICATION_FAILED]: '❌',
};

const PROCESSING_STATUS_STYLES: Record<string, { badge: string; label: string }> = {
  IDLE: { badge: 'bg-slate-800 text-slate-400 border-slate-700', label: 'Idle' },
  QUEUED: {
    badge: 'bg-amber-500/10 text-amber-400 border-amber-500/30 animate-pulse',
    label: 'Queued',
  },
  TRANSCRIBING: {
    badge: 'bg-blue-500/10 text-blue-400 border-blue-500/30 animate-pulse',
    label: 'Transcribing Speech',
  },
  VERIFYING: {
    badge: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30 animate-pulse',
    label: 'Verifying Claims',
  },
  COMPLETED: {
    badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
    label: 'Completed',
  },
  FAILED: { badge: 'bg-red-500/10 text-red-400 border-red-500/30', label: 'Failed' },
};

const VERDICT_STYLES: Record<string, { badge: string; icon: string }> = {
  [VerificationVerdict.TRUE]: {
    badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40',
    icon: '✅',
  },
  [VerificationVerdict.MOSTLY_TRUE]: {
    badge: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
    icon: '🟢',
  },
  [VerificationVerdict.PARTLY_TRUE]: {
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
    icon: '🟡',
  },
  [VerificationVerdict.MISLEADING]: {
    badge: 'bg-orange-500/15 text-orange-300 border-orange-500/40',
    icon: '🟠',
  },
  [VerificationVerdict.FALSE]: {
    badge: 'bg-red-500/15 text-red-400 border-red-500/40',
    icon: '🔴',
  },
  [VerificationVerdict.NOT_ENOUGH_EVIDENCE]: {
    badge: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
    icon: '⚫',
  },
};

/** Next allowed status transitions per the state machine */
const NEXT_TRANSITIONS: Partial<
  Record<SessionStatus, { status: SessionStatus; label: string; style: string }[]>
> = {
  [SessionStatus.DRAFT]: [
    {
      status: SessionStatus.ACTIVE,
      label: 'Start Session',
      style: 'bg-emerald-600 hover:bg-emerald-500 text-white',
    },
  ],
  [SessionStatus.ACTIVE]: [
    {
      status: SessionStatus.COMPLETED,
      label: 'Mark Completed',
      style: 'bg-blue-600 hover:bg-blue-500 text-white',
    },
    {
      status: SessionStatus.FAILED,
      label: 'Mark Failed',
      style: 'bg-red-900/40 border border-red-700/50 hover:bg-red-800/40 text-red-100',
    },
  ],
  [SessionStatus.COMPLETED]: [
    {
      status: SessionStatus.ARCHIVED,
      label: 'Archive',
      style: 'bg-slate-700 hover:bg-slate-600 text-slate-100',
    },
  ],
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function SessionDetailPage({ params }: Props) {
  const router = useRouter();
  const { id } = React.use(params);

  const [session, setSession] = useState<SessionDto | null>(null);
  const [timeline, setTimeline] = useState<TimelineEntryDto[]>([]);
  const [transcript, setTranscript] = useState<TranscriptDto | null>(null);
  const [mediaFiles, setMediaFiles] = useState<MediaFileDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [transitioning, setTransitioning] = useState<SessionStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Transcript panel state
  const [transcriptText, setTranscriptText] = useState('');
  const [transcriptSaving, setTranscriptSaving] = useState(false);
  const [transcriptError, setTranscriptError] = useState<string | null>(null);
  const transcriptFileRef = useRef<HTMLInputElement>(null);

  // Media panel state
  const [mediaUploading, setMediaUploading] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const mediaFileRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  // Claims & Verification panel state
  const [claims, setClaims] = useState<ClaimWithVerificationDto[]>([]);
  const [verifying, setVerifying] = useState(false);
  const [verificationError, setVerificationError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [sessionRes, timelineRes, mediaRes, claimsRes] = await Promise.all([
        api.getSession(id),
        api.getTimeline(id),
        api.listMedia(id),
        api.getSessionClaims(id).catch(() => ({ success: false, data: [] })),
      ]);
      if (sessionRes.success) setSession(sessionRes.data);
      if (timelineRes.success) setTimeline(timelineRes.data as TimelineEntryDto[]);
      if (mediaRes.success) setMediaFiles(mediaRes.data as MediaFileDto[]);
      if (claimsRes.success) setClaims(claimsRes.data as ClaimWithVerificationDto[]);

      // Transcript is 404 if not set — that's ok
      try {
        const txRes = await api.getTranscript(id);
        if (txRes.success) {
          setTranscript(txRes.data);
          setTranscriptText(txRes.data.content);
        }
      } catch {
        // No transcript yet — expected
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load session');
    } finally {
      setLoading(false);
    }
  }, [id]);

  const handleVerify = async () => {
    setVerifying(true);
    setVerificationError(null);
    try {
      const res = await api.verifySession(id);
      if (res.success) {
        setClaims(res.data as ClaimWithVerificationDto[]);
        await load();
      }
    } catch (err: unknown) {
      setVerificationError(
        err instanceof Error ? err.message : 'Failed to run verification pipeline.',
      );
    } finally {
      setVerifying(false);
    }
  };

  useEffect(() => {
    void load();
  }, [load]);

  // HTTP Polling: Poll session status every 3 seconds while background processing is active
  useEffect(() => {
    const status = session?.processingStatus;
    if (status !== 'QUEUED' && status !== 'TRANSCRIBING' && status !== 'VERIFYING') {
      return;
    }

    const interval = setInterval(() => {
      void load();
    }, 3000);

    return () => clearInterval(interval);
  }, [session?.processingStatus, load]);

  const handleTransition = async (nextStatus: SessionStatus) => {
    setTransitioning(nextStatus);
    setError(null);
    try {
      const res = await api.updateSession(id, { status: nextStatus });
      if (res.success) {
        setSession(res.data);
        await load();
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update status.');
    } finally {
      setTransitioning(null);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Delete this session? This cannot be undone.')) return;
    try {
      await api.deleteSession(id);
      router.push('/sessions');
    } catch {
      setError('Failed to delete session.');
    }
  };

  // ─── Transcript Handlers ────────────────────────────────────────────────────

  const handleTranscriptSave = async () => {
    if (!transcriptText.trim()) return;
    setTranscriptSaving(true);
    setTranscriptError(null);
    try {
      const res = await api.upsertTranscript(id, { content: transcriptText });
      if (res.success) {
        setTranscript(res.data);
        await load();
      }
    } catch (err: unknown) {
      setTranscriptError(err instanceof Error ? err.message : 'Failed to save transcript.');
    } finally {
      setTranscriptSaving(false);
    }
  };

  const handleTranscriptFileUpload = async (file: File) => {
    const MAX = 2 * 1024 * 1024; // 2 MB
    if (file.size > MAX) {
      setTranscriptError(`File too large (${formatBytes(file.size)}). Maximum is 2 MB.`);
      return;
    }
    setTranscriptSaving(true);
    setTranscriptError(null);
    try {
      const res = await api.uploadTranscriptFile(id, file);
      if (res.success) {
        setTranscript(res.data);
        setTranscriptText(res.data.content);
        await load();
      }
    } catch (err: unknown) {
      setTranscriptError(err instanceof Error ? err.message : 'Failed to upload transcript file.');
    } finally {
      setTranscriptSaving(false);
    }
  };

  const handleTranscriptDelete = async () => {
    if (!confirm('Delete the transcript? This cannot be undone.')) return;
    try {
      await api.deleteTranscript(id);
      setTranscript(null);
      setTranscriptText('');
      await load();
    } catch (err: unknown) {
      setTranscriptError(err instanceof Error ? err.message : 'Failed to delete transcript.');
    }
  };

  // ─── Media Handlers ─────────────────────────────────────────────────────────

  const handleMediaUpload = async (file: File) => {
    const MAX = 50 * 1024 * 1024; // 50 MB
    if (file.size > MAX) {
      setMediaError(`File too large (${formatBytes(file.size)}). Maximum is 50 MB.`);
      return;
    }
    setMediaUploading(true);
    setMediaError(null);
    try {
      const res = await api.uploadMedia(id, file);
      if (res.success) {
        setMediaFiles((prev) => [res.data, ...prev]);
        await load();
      }
    } catch (err: unknown) {
      setMediaError(err instanceof Error ? err.message : 'Failed to upload media file.');
    } finally {
      setMediaUploading(false);
    }
  };

  const handleMediaDelete = async (mediaId: string, filename: string) => {
    if (!confirm(`Delete "${filename}"? This cannot be undone.`)) return;
    setMediaError(null);
    try {
      await api.deleteMedia(id, mediaId);
      setMediaFiles((prev) => prev.filter((f) => f.id !== mediaId));
      await load();
    } catch (err: unknown) {
      setMediaError(err instanceof Error ? err.message : 'Failed to delete media file.');
    }
  };

  const nextTransitions = session ? (NEXT_TRANSITIONS[session.status] ?? []) : [];
  const isArchived = session?.status === SessionStatus.ARCHIVED;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Header */}
      <header className="border-b border-slate-800/80 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center font-bold text-white shadow-lg shadow-violet-500/20">
              E
            </div>
            <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
              Evident
            </span>
          </div>
          <nav className="flex items-center space-x-1">
            <Link
              href="/dashboard"
              className="px-3 py-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-900/60 text-sm font-medium transition-colors"
            >
              Dashboard
            </Link>
            <Link
              href="/sessions"
              className="px-3 py-2 rounded-lg bg-slate-800 text-slate-100 text-sm font-medium transition-colors"
            >
              Sessions
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-64 space-y-4">
            <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-violet-500" />
            <p className="text-slate-400 text-sm animate-pulse">Loading session…</p>
          </div>
        ) : !session ? (
          <div className="text-center py-20 space-y-4">
            <p className="text-5xl">🔍</p>
            <h2 className="text-xl font-semibold text-slate-200">Session not found</h2>
            <Link
              href="/sessions"
              className="text-violet-400 hover:text-violet-300 text-sm underline"
            >
              Back to Sessions
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Breadcrumb */}
            <div className="flex items-center space-x-2 text-slate-500 text-sm">
              <Link href="/sessions" className="hover:text-slate-300 transition-colors">
                Sessions
              </Link>
              <span>/</span>
              <span className="text-slate-300 truncate max-w-[300px]">{session.title}</span>
            </div>

            {/* Header Card */}
            <div className="relative overflow-hidden bg-slate-900 border border-slate-800/80 rounded-3xl p-7 shadow-2xl">
              <div className="absolute top-0 right-0 -mt-8 -mr-8 w-48 h-48 rounded-full bg-violet-600/5 blur-2xl pointer-events-none" />
              <div className="relative flex flex-col md:flex-row md:items-start gap-6">
                <div className="flex-1 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-3 py-1 rounded-full border text-xs font-bold uppercase tracking-wider ${STATUS_STYLES[session.status] ?? ''}`}
                    >
                      {session.status}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-slate-800 border border-slate-700/50 text-xs font-semibold text-slate-400">
                      {TYPE_LABELS[session.sessionType] ?? session.sessionType}
                    </span>
                    {session.processingStatus && session.processingStatus !== 'IDLE' && (
                      <span
                        className={`px-3 py-1 rounded-full border text-xs font-semibold ${PROCESSING_STATUS_STYLES[session.processingStatus]?.badge || ''}`}
                      >
                        ⚙️{' '}
                        {PROCESSING_STATUS_STYLES[session.processingStatus]?.label ||
                          session.processingStatus}
                      </span>
                    )}
                  </div>
                  <h1 className="text-2xl font-extrabold tracking-tight text-white">
                    {session.title}
                  </h1>
                  {session.description && (
                    <p className="text-slate-400 text-sm leading-relaxed max-w-prose">
                      {session.description}
                    </p>
                  )}

                  {/* Background Workflow Progress Bar */}
                  {session.processingStatus && session.processingStatus !== 'IDLE' && (
                    <div className="mt-4 p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <div className="flex items-center space-x-2">
                          <span className="text-slate-300">
                            {PROCESSING_STATUS_STYLES[session.processingStatus]?.label ||
                              session.processingStatus}
                          </span>
                          {session.processingStatus !== 'COMPLETED' &&
                            session.processingStatus !== 'FAILED' && (
                              <span className="text-slate-500 animate-pulse font-normal">
                                (Processing in background…)
                              </span>
                            )}
                        </div>
                        <span className="text-violet-400">{session.processingProgress || 0}%</span>
                      </div>
                      <div className="w-full bg-slate-800/80 rounded-full h-2 overflow-hidden">
                        <div
                          className={`h-2 transition-all duration-500 rounded-full ${
                            session.processingStatus === 'FAILED'
                              ? 'bg-red-500'
                              : session.processingStatus === 'COMPLETED'
                                ? 'bg-emerald-500'
                                : 'bg-violet-500 animate-pulse'
                          }`}
                          style={{ width: `${session.processingProgress || 0}%` }}
                        />
                      </div>
                      {session.processingError && (
                        <p className="text-xs text-red-400 font-mono mt-1">
                          ⚠️ {session.processingError}
                        </p>
                      )}
                    </div>
                  )}

                  <dl className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-500">
                    <div>
                      <dt className="inline">Created: </dt>
                      <dd className="inline text-slate-400">
                        {new Date(session.createdAt).toLocaleString()}
                      </dd>
                    </div>
                    {session.startedAt && (
                      <div>
                        <dt className="inline">Started: </dt>
                        <dd className="inline text-slate-400">
                          {new Date(session.startedAt).toLocaleString()}
                        </dd>
                      </div>
                    )}
                    {session.completedAt && (
                      <div>
                        <dt className="inline">Finished: </dt>
                        <dd className="inline text-slate-400">
                          {new Date(session.completedAt).toLocaleString()}
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>

                {/* Actions */}
                <div className="flex flex-col gap-2">
                  <button
                    onClick={handleVerify}
                    disabled={verifying || isArchived || !transcript || !transcriptText.trim()}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-sm font-bold shadow-lg shadow-violet-600/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {verifying ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white" />
                        <span>Verifying…</span>
                      </>
                    ) : (
                      <>
                        <span>🔍</span>
                        <span>Verify Claims</span>
                      </>
                    )}
                  </button>
                  {nextTransitions.map((t) => (
                    <button
                      key={t.status}
                      onClick={() => handleTransition(t.status)}
                      disabled={transitioning !== null}
                      className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all disabled:opacity-60 disabled:cursor-not-allowed ${t.style}`}
                    >
                      {transitioning === t.status ? '⏳ Updating…' : t.label}
                    </button>
                  ))}
                  {session.status !== SessionStatus.ACTIVE && (
                    <button
                      onClick={handleDelete}
                      className="px-4 py-2 rounded-xl text-sm font-medium text-slate-500 hover:text-red-400 hover:bg-red-900/20 transition-all"
                    >
                      🗑 Delete
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Global Error Banner */}
            {error && (
              <div className="p-4 bg-red-950/40 border border-red-800/50 rounded-2xl text-sm text-red-300">
                ⚠️ {error}
              </div>
            )}

            {/* ── Transcript Panel ─────────────────────────────────────────── */}
            <div className="bg-slate-900 border border-slate-800/80 rounded-3xl p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xl">📝</span>
                  <h2 className="text-lg font-bold text-white">Transcript</h2>
                  {transcript && (
                    <span className="text-xs text-slate-500 font-medium">
                      {transcript.wordCount.toLocaleString()} words
                    </span>
                  )}
                </div>
                {transcript && !isArchived && (
                  <button
                    onClick={handleTranscriptDelete}
                    className="text-xs text-slate-500 hover:text-red-400 transition-colors px-2 py-1 rounded-lg hover:bg-red-900/20"
                  >
                    🗑️ Delete
                  </button>
                )}
              </div>

              {transcriptError && (
                <div className="p-3 bg-red-950/40 border border-red-800/50 rounded-xl text-sm text-red-300">
                  ⚠️ {transcriptError}
                </div>
              )}

              {!isArchived && (
                <div className="space-y-3">
                  <textarea
                    value={transcriptText}
                    onChange={(e) => setTranscriptText(e.target.value)}
                    placeholder="Paste transcript text here…"
                    rows={8}
                    className="w-full bg-slate-950/60 border border-slate-700/60 rounded-xl px-4 py-3 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-violet-500/50 resize-y font-mono leading-relaxed"
                  />
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      onClick={handleTranscriptSave}
                      disabled={transcriptSaving || !transcriptText.trim()}
                      className="px-5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {transcriptSaving
                        ? '⏳ Saving…'
                        : transcript
                          ? '💾 Update Transcript'
                          : '💾 Save Transcript'}
                    </button>
                    <label className="px-4 py-2 rounded-xl border border-slate-700 text-slate-400 hover:text-slate-200 hover:border-slate-600 text-sm font-medium cursor-pointer transition-colors">
                      📂 Upload File (.txt / .md)
                      <input
                        ref={transcriptFileRef}
                        type="file"
                        accept=".txt,.md,text/plain,text/markdown"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void handleTranscriptFileUpload(file);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <span className="text-xs text-slate-600">Max 2 MB</span>
                  </div>
                </div>
              )}

              {isArchived && transcript && (
                <div className="bg-slate-950/60 border border-slate-800 rounded-xl px-4 py-3 font-mono text-sm text-slate-300 leading-relaxed whitespace-pre-wrap max-h-64 overflow-y-auto">
                  {transcript.content}
                </div>
              )}

              {isArchived && !transcript && (
                <p className="text-sm text-slate-600 py-4 text-center">
                  No transcript for this session.
                </p>
              )}
            </div>

            {/* ── Claims & Verification Panel ───────────────────────────────── */}
            <div className="bg-slate-900 border border-slate-800/80 rounded-3xl p-6 shadow-xl space-y-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🎯</span>
                  <h2 className="text-lg font-bold text-white">Detected Claims & Verification</h2>
                  {claims.length > 0 && (
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-violet-500/10 text-violet-400 border border-violet-500/30">
                      {claims.length} {claims.length === 1 ? 'claim' : 'claims'}
                    </span>
                  )}
                </div>
                {transcript && !isArchived && claims.length > 0 && (
                  <button
                    onClick={handleVerify}
                    disabled={verifying}
                    className="text-xs font-semibold text-violet-400 hover:text-violet-300 transition-colors px-3 py-1.5 rounded-lg border border-violet-500/30 hover:bg-violet-500/10 disabled:opacity-50"
                  >
                    {verifying ? '🔄 Verifying…' : '🔄 Re-verify'}
                  </button>
                )}
              </div>

              {verificationError && (
                <div className="p-3 bg-red-950/40 border border-red-800/50 rounded-xl text-sm text-red-300">
                  ⚠️ {verificationError}
                </div>
              )}

              {verifying ? (
                <div className="flex flex-col items-center justify-center py-12 space-y-3">
                  <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-violet-500" />
                  <p className="text-sm font-medium text-slate-300">
                    Running Evidence Verification Pipeline…
                  </p>
                  <p className="text-xs text-slate-600">
                    Extracting claims, evaluating accuracy, and gathering citations
                  </p>
                </div>
              ) : claims.length === 0 ? (
                <div className="text-center py-10 space-y-3">
                  <p className="text-4xl">🔍</p>
                  <p className="text-sm text-slate-400 font-medium">
                    No claims verified yet for this session.
                  </p>
                  {transcript && !isArchived && (
                    <button
                      onClick={handleVerify}
                      className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-all shadow-md shadow-violet-600/20"
                    >
                      Click to Verify Claims
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-6">
                  {claims.map((c) => {
                    const v = c.verification;
                    const style = v ? VERDICT_STYLES[v.verdict] : null;

                    return (
                      <div
                        key={c.id}
                        className="bg-slate-950/70 border border-slate-800/90 rounded-2xl p-5 space-y-4 shadow-md"
                      >
                        {/* Claim text and position */}
                        <div className="flex items-start gap-3">
                          <span className="flex-shrink-0 px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700/60 text-xs font-mono font-bold text-slate-300">
                            #{c.position}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="text-base font-semibold text-slate-100 leading-snug">
                              &ldquo;{c.text}&rdquo;
                            </p>
                          </div>
                        </div>

                        {/* Verification details */}
                        {v ? (
                          <div className="space-y-4 pt-2 border-t border-slate-800/60">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              {/* Verdict Badge */}
                              <div
                                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-extrabold uppercase tracking-wider ${
                                  style?.badge ?? 'bg-slate-800 text-slate-300'
                                }`}
                              >
                                <span>{style?.icon ?? '📌'}</span>
                                <span>{v.verdict.replace(/_/g, ' ')}</span>
                              </div>

                              {/* Confidence Meter */}
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-medium text-slate-400">
                                  Confidence:
                                </span>
                                <div className="w-24 h-2 rounded-full bg-slate-800 overflow-hidden border border-slate-700/50">
                                  <div
                                    className="h-full bg-gradient-to-r from-violet-500 to-indigo-400 rounded-full"
                                    style={{ width: `${v.confidence}%` }}
                                  />
                                </div>
                                <span className="text-xs font-bold text-slate-200">
                                  {v.confidence}%
                                </span>
                              </div>
                            </div>

                            {/* Explanation */}
                            <p className="text-sm text-slate-300 leading-relaxed bg-slate-900/60 border border-slate-800/80 rounded-xl p-3.5">
                              {v.explanation}
                            </p>

                            {/* Evidence Sources */}
                            {v.evidence && v.evidence.length > 0 && (
                              <div className="space-y-2">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                  Supporting Evidence ({v.evidence.length})
                                </h4>
                                <div className="grid gap-2">
                                  {v.evidence.map((e) => (
                                    <div
                                      key={e.id}
                                      className="bg-slate-900/40 border border-slate-800/60 rounded-xl p-3 space-y-1.5"
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-semibold text-slate-300 border border-slate-700/50">
                                          {e.publisher}
                                        </span>
                                        {e.url && (
                                          <a
                                            href={e.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-xs font-medium text-violet-400 hover:text-violet-300 flex items-center gap-1 transition-colors"
                                          >
                                            <span>Source</span>
                                            <span>↗</span>
                                          </a>
                                        )}
                                      </div>
                                      <p className="text-xs font-semibold text-slate-200">
                                        {e.title}
                                      </p>
                                      <p className="text-xs text-slate-400 italic bg-slate-950/40 p-2 rounded-lg border border-slate-800/40">
                                        &ldquo;{e.snippet}&rdquo;
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-500 italic">
                            Pending verification analysis…
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* ── Report Panel ─────────────────────────────────────────────── */}
            <ReportPanel sessionId={id} archived={isArchived} />

            {/* ── Media Panel ──────────────────────────────────────────────── */}
            <div className="bg-slate-900 border border-slate-800/80 rounded-3xl p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xl">📤</span>
                  <h2 className="text-lg font-bold text-white">Media Files</h2>
                  {mediaFiles.length > 0 && (
                    <span className="text-xs text-slate-500 font-medium">
                      {mediaFiles.length} {mediaFiles.length === 1 ? 'file' : 'files'}
                    </span>
                  )}
                </div>
              </div>

              {mediaError && (
                <div className="p-3 bg-red-950/40 border border-red-800/50 rounded-xl text-sm text-red-300">
                  ⚠️ {mediaError}
                </div>
              )}

              {/* Upload Zone */}
              {!isArchived && (
                <div
                  className={`relative border-2 border-dashed rounded-2xl p-8 text-center transition-colors cursor-pointer ${
                    dragOver
                      ? 'border-violet-500/60 bg-violet-500/5'
                      : 'border-slate-700/60 hover:border-slate-600/80 hover:bg-slate-800/30'
                  }`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    const file = e.dataTransfer.files[0];
                    if (file) void handleMediaUpload(file);
                  }}
                  onClick={() => mediaFileRef.current?.click()}
                >
                  <input
                    ref={mediaFileRef}
                    type="file"
                    accept=".mp3,.wav,.m4a,.mp4,.mov,audio/mpeg,audio/wav,audio/x-m4a,video/mp4,video/quicktime"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleMediaUpload(file);
                      e.target.value = '';
                    }}
                  />
                  {mediaUploading ? (
                    <div className="flex flex-col items-center gap-3">
                      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-violet-500" />
                      <p className="text-sm text-slate-400">Uploading…</p>
                    </div>
                  ) : (
                    <>
                      <p className="text-3xl mb-2">🎵</p>
                      <p className="text-sm font-medium text-slate-300">
                        Drag & drop or{' '}
                        <span className="text-violet-400 underline">click to select</span>
                      </p>
                      <p className="text-xs text-slate-600 mt-1">
                        .mp3, .wav, .m4a, .mp4, .mov — max 50 MB
                      </p>
                    </>
                  )}
                </div>
              )}

              {/* File List */}
              {mediaFiles.length > 0 ? (
                <ul className="space-y-2">
                  {mediaFiles.map((f) => (
                    <li
                      key={f.id}
                      className="flex items-center justify-between bg-slate-950/50 border border-slate-800/60 rounded-xl px-4 py-3 group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-xl flex-shrink-0">
                          {f.mediaType === 'VIDEO' ? '🎬' : '🎵'}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-200 truncate">
                            {f.filename}
                          </p>
                          <p className="text-xs text-slate-600">
                            {f.mimeType} · {formatBytes(f.sizeBytes)} ·{' '}
                            {new Date(f.uploadedAt).toLocaleString()}
                          </p>
                        </div>
                      </div>
                      {!isArchived && (
                        <button
                          onClick={() => handleMediaDelete(f.id, f.filename)}
                          className="ml-3 flex-shrink-0 text-slate-600 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100 text-sm"
                          title="Delete media file"
                        >
                          🗑️
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                !isArchived && (
                  <p className="text-center text-sm text-slate-600 py-2">
                    No media files uploaded yet.
                  </p>
                )
              )}

              {isArchived && mediaFiles.length === 0 && (
                <p className="text-sm text-slate-600 py-4 text-center">
                  No media files for this session.
                </p>
              )}
            </div>

            {/* ── Timeline ─────────────────────────────────────────────────── */}
            <div className="bg-slate-900 border border-slate-800/80 rounded-3xl p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h2 className="text-lg font-bold text-white">Timeline</h2>
                <span className="text-xs text-slate-500 font-medium">
                  {timeline.length} {timeline.length === 1 ? 'event' : 'events'}
                </span>
              </div>

              {timeline.length === 0 ? (
                <div className="py-8 text-center text-slate-600 text-sm">
                  No timeline events yet.
                </div>
              ) : (
                <ol className="relative border-l border-slate-800 ml-3 space-y-6 py-2">
                  {timeline.map((entry) => (
                    <li key={entry.id} className="ml-6">
                      <span className="absolute -left-3.5 flex items-center justify-center w-7 h-7 rounded-full bg-slate-900 border border-slate-700 text-sm shadow">
                        {EVENT_ICONS[entry.eventType] ?? '📌'}
                      </span>
                      <div className="space-y-0.5">
                        <p className="text-sm text-slate-200 font-medium leading-relaxed">
                          {entry.message}
                        </p>
                        <time className="text-xs text-slate-600" dateTime={String(entry.timestamp)}>
                          {new Date(entry.timestamp).toLocaleString()}
                        </time>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
