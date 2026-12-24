'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { SessionDto } from '@evident/shared';

import AppPage from '../../components/app-page';
import SessionRow from '../../components/session-row';
import { button, h1, input, Loading, Notice } from '../../components/ui';
import { api } from '../../lib/api';
import { errorText } from '../../lib/errors';
import { Stage, STAGES, stageOf } from '../../lib/session-status';

const FILTERS: ('ALL' | Stage)[] = [
  'ALL',
  'IN_PROGRESS',
  'COMPLETED',
  'DRAFT',
  'FAILED',
  'ARCHIVED',
];

export default function SessionsPage() {
  const [sessions, setSessions] = useState<SessionDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'ALL' | Stage>('ALL');
  const [query, setQuery] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    setLoadError(null);
    api
      .getSessions()
      .then((res) => setSessions(res.data))
      .catch((err: unknown) => setLoadError(errorText(err, 'Sessions could not be loaded.')))
      .finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  const count = (f: 'ALL' | Stage) =>
    f === 'ALL' ? sessions.length : sessions.filter((s) => stageOf(s) === f).length;

  const shown = sessions.filter(
    (s) =>
      (filter === 'ALL' || stageOf(s) === filter) &&
      s.title.toLowerCase().includes(query.trim().toLowerCase()),
  );

  const handleDelete = async (session: SessionDto) => {
    if (!confirm(`Delete "${session.title}" with its text, files and results for good?`)) return;
    setDeletingId(session.id);
    setDeleteError(null);
    try {
      await api.deleteSession(session.id);
      setSessions((prev) => prev.filter((s) => s.id !== session.id));
    } catch (err: unknown) {
      setDeleteError(errorText(err, 'The session could not be deleted.'));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <AppPage active="/sessions">
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <h1 className={h1}>Sessions</h1>
          <Link href="/sessions/new" className={button.primary}>
            New session
          </Link>
        </div>

        {deleteError && <Notice tone="error">{deleteError}</Notice>}

        {loading ? (
          <Loading text="Loading sessions…" />
        ) : loadError ? (
          <Notice tone="error">
            <span>{loadError}</span>
            <button type="button" onClick={load} className={button.secondary}>
              Try again
            </button>
          </Notice>
        ) : sessions.length === 0 ? (
          <div className="py-12 space-y-5">
            <p className="text-lg">No sessions found. Start with something you just heard.</p>
            <Link href="/dashboard" className={button.primary}>
              Check your first claims
            </Link>
          </div>
        ) : (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <input
                type="search"
                aria-label="Search sessions"
                placeholder="Search by title"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className={`${input} sm:w-56`}
              />
              <div className="flex flex-wrap gap-1" role="group" aria-label="Filter by status">
                {FILTERS.filter((f) => f === 'ALL' || f === filter || count(f) > 0).map((f) => (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={filter === f}
                    onClick={() => setFilter(f)}
                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      filter === f ? 'bg-ink text-page' : 'text-muted hover:text-ink hover:bg-field'
                    }`}
                  >
                    {f === 'ALL' ? 'All' : STAGES[f].label} {count(f)}
                  </button>
                ))}
              </div>
            </div>

            {shown.length === 0 ? (
              <p className="py-12 text-center text-muted">No session matches this search.</p>
            ) : (
              <ul className="border-y border-line divide-y divide-line">
                {shown.map((s) => (
                  <SessionRow
                    key={s.id}
                    session={s}
                    action={
                      <button
                        type="button"
                        onClick={() => void handleDelete(s)}
                        disabled={deletingId === s.id}
                        aria-label={`Delete session ${s.title}`}
                        className="p-2 rounded-lg text-sm font-medium text-muted hover:text-danger hover:bg-field disabled:opacity-50"
                      >
                        {deletingId === s.id ? 'Deleting…' : 'Delete'}
                      </button>
                    }
                  />
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </AppPage>
  );
}
