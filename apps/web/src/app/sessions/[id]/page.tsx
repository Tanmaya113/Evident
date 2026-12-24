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
  TranscriptDto,
} from '@evident/shared';

import AppPage from '../../../components/app-page';
import DemoBanner from '../../../components/demo-banner';
import FileDrop from '../../../components/file-drop';
import Icon from '../../../components/icon';
import StageBadge from '../../../components/stage-badge';
import { button, h1, h2, input, Loading, Notice, panel } from '../../../components/ui';
import { api } from '../../../lib/api';
import { errorStatus, errorText } from '../../../lib/errors';
import { isProcessing, SESSION_TYPES, stageOf } from '../../../lib/session-status';

import LivePanel from './live-panel';
import ReportPanel from './report-panel';

const MB = 1024 * 1024;
const POLL_MS = 3000;
/** The server checks at most this many claims per text. */
const MAX_CLAIMS = 50;

const PROGRESS: Record<string, string> = {
  QUEUED: 'Waiting to start…',
  TRANSCRIBING: 'Turning speech into text…',
  VERIFYING: 'Checking claims…',
};

interface Loaded {
  session: SessionDto;
  timeline: TimelineEntryDto[];
  media: MediaFileDto[];
  claims: ClaimWithVerificationDto[];
  transcript: TranscriptDto | null;
}

async function fetchAll(id: string): Promise<Loaded> {
  const [session, timeline, media, claims, transcript] = await Promise.all([
    api.getSession(id),
    api.getTimeline(id),
    api.listMedia(id),
    api.getSessionClaims(id),
    api.getTranscript(id).catch((err: unknown) => {
      if (errorStatus(err) === 404) return null; // none yet
      throw err;
    }),
  ]);
  return {
    session: session.data,
    timeline: timeline.data,
    media: media.data,
    claims: claims.data,
    transcript: transcript?.data ?? null,
  };
}

/** Whether the text was changed after it was checked. */
function isOutdated({ session, transcript, claims }: Loaded): boolean {
  if (session.sessionType === SessionType.LIVE || !transcript?.content || !claims.length) {
    return false;
  }
  const checked = Math.min(...claims.map((c) => new Date(c.createdAt).getTime()));
  return new Date(transcript.updatedAt).getTime() > checked;
}

export default function SessionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { id } = React.use(params);

  const [data, setData] = useState<Loaded | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const [text, setText] = useState('');
  const [dirty, setDirty] = useState(false);
  // Unsaved edits must survive the background refreshes
  const dirtyRef = useRef(false);
  const markDirty = (value: boolean) => {
    dirtyRef.current = value;
    setDirty(value);
  };

  const load = useCallback(async () => {
    try {
      const next = await fetchAll(id);
      setData(next);
      if (!dirtyRef.current) setText(next.transcript?.content ?? '');
      setLoadError(null);
    } catch (err: unknown) {
      setLoadError(err);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const processing = data ? isProcessing(data.session) : false;
  useEffect(() => {
    if (!processing) return;
    const interval = setInterval(() => void load(), POLL_MS);
    return () => clearInterval(interval);
  }, [processing, load]);

  // Leaving with unsaved text would lose it
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const handleLiveClaims = useCallback(() => void load(), [load]);

  /** Run one action at a time, show its error, and refresh the page's data. */
  const run = async (name: string, action: () => Promise<unknown>) => {
    setBusy(name);
    setError(null);
    try {
      await action();
      await load();
    } catch (err: unknown) {
      setError(errorText(err, 'That did not work. Please try again.'));
    } finally {
      setBusy(null);
    }
  };

  if (!data) {
    const status = errorStatus(loadError);
    const missing = status === 404 || status === 403;
    return (
      <AppPage active="/sessions">
        {!loadError ? (
          <Loading text="Loading session…" />
        ) : (
          <div className="py-20 text-center space-y-4">
            <h1 className={h1}>
              {missing ? 'Session not found' : 'The session could not be loaded'}
            </h1>
            <p className="text-sm text-muted">
              {missing
                ? 'It was deleted, or it belongs to another account.'
                : errorText(loadError, 'Please try again.')}
            </p>
            {missing ? (
              <Link href="/sessions" className={button.secondary}>
                Back to sessions
              </Link>
            ) : (
              <button type="button" onClick={() => void load()} className={button.secondary}>
                Try again
              </button>
            )}
          </div>
        )}
      </AppPage>
    );
  }

  const { session, timeline, media, claims, transcript } = data;
  const stage = stageOf(session);
  const type = SESSION_TYPES[session.sessionType];
  const archived = session.status === SessionStatus.ARCHIVED;
  const isLive = session.sessionType === SessionType.LIVE;
  const liveOpen =
    isLive && (session.status === SessionStatus.DRAFT || session.status === SessionStatus.ACTIVE);
  const wantsRecording =
    session.sessionType === SessionType.PODCAST || session.sessionType === SessionType.VIDEO;
  const locked = archived || processing || busy !== null;
  const textRemoved = transcript !== null && !transcript.content && !dirty;

  const setStatus = (status: SessionStatus) =>
    run('status', () => api.updateSession(id, { status }));

  const saveText = async () => {
    await api.upsertTranscript(id, { content: text });
    markDirty(false);
  };

  const handleCheck = () =>
    run('check', async () => {
      if (dirty) await saveText();
      await api.verifySession(id);
      window.scrollTo({ top: 0 }); // progress and results are shown at the top
    });

  const handleTextFile = (file: File) => {
    if (file.size > 2 * MB) {
      setError('This file is too large. Text files can be up to 2 MB.');
      return;
    }
    if (text.trim() && !confirm('Replace the current text with this file?')) return;
    void run('file', async () => {
      await api.uploadTranscriptFile(id, file);
      markDirty(false);
    });
  };

  const handleRecording = (file: File) => {
    if (file.size > 50 * MB) {
      setError('This file is too large. Recordings can be up to 50 MB.');
      return;
    }
    if (text.trim() && !confirm('A new recording replaces the current text and results. Go on?')) {
      return;
    }
    void run('recording', async () => {
      await api.uploadMedia(id, file);
      markDirty(false);
    });
  };

  const handleDelete = () => {
    if (!confirm(`Delete "${session.title}" with its text, files and results for good?`)) return;
    void (async () => {
      setBusy('delete');
      setError(null);
      try {
        await api.deleteSession(id);
        router.push('/sessions');
      } catch (err: unknown) {
        setError(errorText(err, 'The session could not be deleted.'));
        setBusy(null);
      }
    })();
  };

  const recording = (wantsRecording || media.length > 0) && (
    <section aria-labelledby="recording" className="space-y-4">
      <h2 id="recording" className={h2}>
        Recording
      </h2>
      {!archived && wantsRecording && (
        <FileDrop
          title={
            busy === 'recording'
              ? 'Uploading…'
              : transcript
                ? 'Choose another recording'
                : 'Choose a recording or drop it here'
          }
          hint=".mp3, .wav, .m4a, .mp4 or .mov, up to 50 MB. It is transcribed and checked right away."
          accept=".mp3,.wav,.m4a,.mp4,.mov"
          disabled={locked}
          onFile={handleRecording}
        />
      )}
      {media.length > 0 && (
        <ul className="border-y border-line divide-y divide-line">
          {media.map((file) => (
            <li key={file.id} className="flex items-center gap-3 py-2 text-sm">
              <span className="flex-1 min-w-0 truncate">{file.filename}</span>
              <span className="text-muted">
                {Math.max(1, Math.round(file.sizeBytes / 1024)).toLocaleString()} KB
              </span>
              <button
                type="button"
                disabled={locked}
                aria-label={`Delete file ${file.filename}`}
                onClick={() => {
                  if (!confirm(`Delete "${file.filename}"? The text and results stay.`)) return;
                  void run('media', () => api.deleteMedia(id, file.id));
                }}
                className="p-2 rounded-lg font-medium text-muted hover:text-danger hover:bg-field disabled:opacity-50"
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  const editor = (
    <div className="space-y-4">
      {textRemoved && (
        <p className="text-sm text-muted">
          The text was removed after the check, as set on your{' '}
          <Link href="/privacy" className="text-pen underline">
            privacy page
          </Link>
          .
        </p>
      )}
      <textarea
        aria-label="Transcript text"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          markDirty(true);
        }}
        readOnly={archived || processing}
        rows={12}
        placeholder="Paste what was said or written…"
        className={`${input} leading-relaxed resize-y`}
      />
      {!archived && (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void handleCheck()}
            disabled={locked || !text.trim()}
            className={button.primary}
          >
            {busy === 'check' ? 'Starting…' : claims.length > 0 ? 'Check again' : 'Check claims'}
          </button>
          {dirty && (
            <button
              type="button"
              onClick={() => void run('save', saveText)}
              disabled={locked || !text.trim()}
              className={button.secondary}
            >
              Save without checking
            </button>
          )}
          <label
            className={`${button.secondary} focus-within:border-pen ${locked ? 'opacity-50' : 'cursor-pointer'}`}
          >
            <input
              type="file"
              accept=".txt,.md"
              disabled={locked}
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) handleTextFile(file);
              }}
            />
            Open a text file
          </label>
          {transcript?.content && (
            <button
              type="button"
              disabled={locked}
              onClick={() => {
                if (!confirm('Delete the text? The results based on it are deleted too.')) return;
                void run('text', async () => {
                  await api.deleteTranscript(id);
                  markDirty(false);
                });
              }}
              className={button.danger}
            >
              Delete text
            </button>
          )}
        </div>
      )}
    </div>
  );

  // The results already show the text, and a recording brings its own
  const editorTitle =
    claims.length > 0 && transcript?.content
      ? 'Edit the text and check again'
      : wantsRecording && !transcript
        ? 'Paste the transcript instead'
        : null;
  const transcriptPanel =
    liveOpen ||
    (archived && !transcript?.content) ||
    (editorTitle && (archived || processing)) ? null : editorTitle ? (
      <details className="border-t border-line pt-6">
        <summary className="cursor-pointer font-semibold hover:text-pen">{editorTitle}</summary>
        <div className="pt-4">{editor}</div>
      </details>
    ) : (
      <section aria-labelledby="transcript" className="space-y-4">
        <h2 id="transcript" className={h2}>
          {session.sessionType === SessionType.TRANSCRIPT ? 'Text' : 'Transcript'}
        </h2>
        {editor}
      </section>
    );

  return (
    <AppPage active="/sessions">
      <div className="space-y-10">
        <div className="space-y-4">
          <Link
            href="/sessions"
            className="inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-ink"
          >
            <Icon name="back" />
            Sessions
          </Link>
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="min-w-0 space-y-2">
              <h1 className={`${h1} break-words`}>{session.title}</h1>
              <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
                <StageBadge stage={stage} />
                <span>
                  {type.label},{' '}
                  {new Date(session.createdAt).toLocaleDateString(undefined, {
                    dateStyle: 'medium',
                  })}
                </span>
              </div>
              {session.description && (
                <p className="max-w-prose break-words">{session.description}</p>
              )}
            </div>
            <div className="flex gap-2">
              {archived ? (
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void setStatus(SessionStatus.COMPLETED)}
                  className={button.secondary}
                >
                  Restore
                </button>
              ) : (
                (session.status === SessionStatus.COMPLETED ||
                  session.status === SessionStatus.FAILED) && (
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() => void setStatus(SessionStatus.ARCHIVED)}
                    className={button.secondary}
                  >
                    Archive
                  </button>
                )
              )}
              <button
                type="button"
                disabled={busy !== null}
                onClick={handleDelete}
                className={button.danger}
              >
                Delete
              </button>
            </div>
          </div>
        </div>

        <DemoBanner />
        {error && <Notice tone="error">{error}</Notice>}
        {loadError !== null && (
          <Notice tone="warning">
            This page could not be refreshed. {errorText(loadError, '')}
            <button type="button" onClick={() => void load()} className={button.secondary}>
              Try again
            </button>
          </Notice>
        )}

        {processing && (
          <section role="status" className={`${panel} space-y-3`}>
            <p className="text-lg font-semibold">
              {PROGRESS[session.processingStatus] ?? 'Working…'}
            </p>
            <div className="h-2 rounded-full bg-line overflow-hidden" aria-hidden>
              <div
                className="h-full bg-pen-solid rounded-full transition-[width]"
                style={{ width: `${Math.max(5, session.processingProgress)}%` }}
              />
            </div>
            <p className="text-sm text-muted">
              You can leave this page. The results will be saved here.
            </p>
          </section>
        )}
        {stage === 'FAILED' && (
          <Notice tone="error">
            {session.processingError ?? 'The last check failed.'}
            {wantsRecording && !transcript && ' Upload the recording again to retry.'}
          </Notice>
        )}

        {liveOpen && (
          <LivePanel
            sessionId={id}
            onClaims={handleLiveClaims}
            onEnd={() => setStatus(SessionStatus.COMPLETED)}
          />
        )}

        {liveOpen && transcript?.content && claims.length === 0 && (
          <section aria-label="What was said" className={panel}>
            <p className="whitespace-pre-wrap break-words text-lg leading-relaxed">
              {transcript.content}
            </p>
          </section>
        )}

        {isOutdated(data) && !processing && (
          <Notice tone="warning">
            The text was changed after this check, so the results may no longer match it.
          </Notice>
        )}
        {claims.length > 0 ? (
          <ReportPanel
            sessionId={id}
            claims={claims}
            text={transcript?.content ?? ''}
            archived={archived}
          />
        ) : (
          stage === 'COMPLETED' &&
          transcript && (
            <section className={panel}>
              <h2 className={h2}>No factual claims found</h2>
              <p className="mt-1 text-sm text-muted">
                Evident only checks statements of fact, such as numbers, dates and events. Opinions
                and questions are skipped.
              </p>
            </section>
          )
        )}
        {!isLive && claims.length >= MAX_CLAIMS && (
          <p className="text-sm text-muted">
            At most {MAX_CLAIMS} claims are checked per text. Split a longer text into several
            sessions to check the rest.
          </p>
        )}

        {recording}
        {transcriptPanel}

        <details className="border-t border-line pt-6">
          <summary className="cursor-pointer font-semibold hover:text-pen">History</summary>
          <ol className="mt-4 space-y-2 text-sm">
            {timeline.map((entry) => (
              <li key={entry.id} className="flex flex-col sm:flex-row sm:gap-4">
                <time
                  dateTime={new Date(entry.timestamp).toISOString()}
                  className="text-muted sm:w-44 flex-shrink-0"
                >
                  {new Date(entry.timestamp).toLocaleString(undefined, {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </time>
                <span className="break-words min-w-0">{entry.message}</span>
              </li>
            ))}
          </ol>
        </details>
      </div>
    </AppPage>
  );
}
