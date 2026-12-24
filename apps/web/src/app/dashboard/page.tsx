'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SessionDto, SessionType } from '@evident/shared';

import AppPage from '../../components/app-page';
import DemoBanner from '../../components/demo-banner';
import Icon from '../../components/icon';
import SessionRow from '../../components/session-row';
import { button, h1, h2, Loading, Notice } from '../../components/ui';
import { api } from '../../lib/api';
import { errorText } from '../../lib/errors';
import { titleFrom } from '../../lib/title';

const EXAMPLE =
  'The Great Wall of China is visible from space. Vaccines cause autism. I think history is the best subject.';

export default function Dashboard() {
  const router = useRouter();
  const [sessions, setSessions] = useState<SessionDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    api
      .getSessions()
      .then((res) => setSessions(res.data))
      .catch((err: unknown) => setError(errorText(err, 'Your sessions could not be loaded.')))
      .finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    let id: string | null = null;
    try {
      const res = await api.createSession({
        title: titleFrom(text),
        sessionType: SessionType.TRANSCRIPT,
      });
      id = res.data.id;
      await api.upsertTranscript(id, { content: text });
      await api.verifySession(id);
      router.push(`/sessions/${id}`);
    } catch (err: unknown) {
      // The text is still in the box: do not leave a half-made session behind
      if (id) await api.deleteSession(id).catch(() => undefined);
      setSubmitError(errorText(err, 'The check could not be started.'));
      setSubmitting(false);
    }
  };

  return (
    <AppPage active="/dashboard">
      <div className="space-y-12">
        <DemoBanner />

        <form onSubmit={handleCheck} className="space-y-5">
          <h1 className={h1}>
            <label htmlFor="quick-text">What do you want to check?</label>
          </h1>
          <div className="rounded-xl border border-edge transition-colors hover:border-ink focus-within:border-pen focus-within:ring-1 focus-within:ring-pen">
            <textarea
              id="quick-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={7}
              placeholder="Paste a speech, an article or a few statements…"
              className="block w-full resize-y rounded-t-xl bg-transparent px-5 py-4 text-lg leading-relaxed outline-none placeholder:text-muted"
            />
            <div className="flex flex-wrap items-center gap-2 p-3">
              <button
                type="submit"
                disabled={submitting || !text.trim()}
                className={button.primary}
              >
                {submitting ? 'Starting…' : 'Check claims'}
              </button>
              {!text && (
                <button
                  type="button"
                  onClick={() => setText(EXAMPLE)}
                  className="px-3 py-2.5 rounded-lg text-sm font-semibold text-pen hover:bg-field transition-colors"
                >
                  Try an example
                </button>
              )}
            </div>
          </div>
          {submitError && <Notice tone="error">{submitError}</Notice>}
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-muted max-sm:w-full">Not in writing?</span>
            <Link href="/sessions/new?type=PODCAST" className={button.secondary}>
              <Icon name="audio" />
              Upload a recording
            </Link>
            <Link href="/sessions/new?type=LIVE" className={button.secondary}>
              <Icon name="mic" />
              Listen live
            </Link>
          </div>
        </form>

        <section aria-labelledby="recent" className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 id="recent" className={h2}>
              Recent sessions
            </h2>
            {sessions.length > 0 && (
              <Link href="/sessions" className="text-sm font-semibold text-pen hover:underline">
                View all
              </Link>
            )}
          </div>
          {loading ? (
            <Loading text="Loading sessions…" />
          ) : error ? (
            <Notice tone="error">
              <span>{error}</span>
              <button type="button" onClick={load} className={button.secondary}>
                Try again
              </button>
            </Notice>
          ) : sessions.length === 0 ? (
            <p className="text-muted">No sessions yet. Everything you check is kept here.</p>
          ) : (
            <ul className="border-y border-line divide-y divide-line">
              {sessions.slice(0, 5).map((s) => (
                <SessionRow key={s.id} session={s} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </AppPage>
  );
}
