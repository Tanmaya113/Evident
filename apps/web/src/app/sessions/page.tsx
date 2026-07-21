'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SessionDto, SessionStatus, SessionType } from '@evident/shared';

import { api } from '../../lib/api';

const SESSION_TYPE_LABELS: Record<string, string> = {
  [SessionType.LIVE]: '🎤 Live',
  [SessionType.VIDEO]: '🎥 Video',
  [SessionType.PODCAST]: '🎙 Podcast',
  [SessionType.TRANSCRIPT]: '📄 Transcript',
};

const STATUS_STYLES: Record<string, string> = {
  [SessionStatus.DRAFT]: 'bg-slate-700/50 text-slate-300 border-slate-600/50',
  [SessionStatus.ACTIVE]: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
  [SessionStatus.COMPLETED]: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
  [SessionStatus.FAILED]: 'bg-red-500/10 text-red-400 border-red-500/30',
  [SessionStatus.ARCHIVED]: 'bg-slate-600/20 text-slate-400 border-slate-600/30',
};

export default function SessionsPage() {
  const [sessions, setSessions] = useState<SessionDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<string>('ALL');

  const router = useRouter();

  useEffect(() => {
    api
      .getSessions()
      .then((res) => {
        if (res.success) setSessions(res.data);
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered =
    activeFilter === 'ALL' ? sessions : sessions.filter((s) => s.status === activeFilter);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this session? This cannot be undone.')) return;
    setDeletingId(id);
    try {
      await api.deleteSession(id);
      setSessions((prev) => prev.filter((s) => s.id !== id));
    } catch {
      setError('Failed to delete session. Please try again.');
    } finally {
      setDeletingId(null);
    }
  };

  const tabs = [
    { key: 'ALL', label: 'All', count: sessions.length },
    {
      key: SessionStatus.ACTIVE,
      label: 'Active',
      count: sessions.filter((s) => s.status === SessionStatus.ACTIVE).length,
    },
    {
      key: SessionStatus.DRAFT,
      label: 'Drafts',
      count: sessions.filter((s) => s.status === SessionStatus.DRAFT).length,
    },
    {
      key: SessionStatus.COMPLETED,
      label: 'Completed',
      count: sessions.filter((s) => s.status === SessionStatus.COMPLETED).length,
    },
    {
      key: SessionStatus.ARCHIVED,
      label: 'Archived',
      count: sessions.filter((s) => s.status === SessionStatus.ARCHIVED).length,
    },
  ];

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
            <Link
              href="/settings"
              className="px-3 py-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-900/60 text-sm font-medium transition-colors"
            >
              Settings
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-extrabold tracking-tight text-white">Sessions</h1>
            <p className="text-slate-400 text-sm">Manage your verification sessions</p>
          </div>
          <Link
            href="/sessions/new"
            className="px-5 py-2.5 bg-violet-600 hover:bg-violet-500 text-white font-semibold rounded-xl text-sm transition-all shadow-lg shadow-violet-500/20"
          >
            + New Session
          </Link>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center space-x-1 overflow-x-auto pb-1">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveFilter(tab.key)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                activeFilter === tab.key
                  ? 'bg-slate-800 text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-300 hover:bg-slate-900/60'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-xs px-1.5 py-0.5 rounded-full ${activeFilter === tab.key ? 'bg-violet-600/30 text-violet-300' : 'bg-slate-800 text-slate-500'}`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex flex-col items-center justify-center h-64 space-y-4">
            <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-violet-500" />
            <p className="text-slate-400 text-sm animate-pulse">Loading sessions...</p>
          </div>
        ) : error ? (
          <div className="bg-red-950/30 border border-red-800/50 rounded-2xl p-6 text-center">
            <p className="text-red-300 font-semibold">Error</p>
            <p className="text-slate-400 text-sm mt-1">{error}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800/80 rounded-3xl p-12 flex flex-col items-center justify-center text-center shadow-xl space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-violet-600/10 border border-violet-500/20 flex items-center justify-center text-3xl">
              🎤
            </div>
            <div className="space-y-2">
              <p className="text-lg font-semibold text-slate-200">No sessions found</p>
              <p className="text-slate-400 text-sm max-w-sm">
                {activeFilter === 'ALL'
                  ? 'Create your first session to get started with fact-checking and claim verification.'
                  : `No sessions with status "${activeFilter}".`}
              </p>
            </div>
            {activeFilter === 'ALL' && (
              <Link
                href="/sessions/new"
                className="px-5 py-2.5 bg-violet-600/20 border border-violet-500/30 hover:bg-violet-600/30 text-violet-300 font-medium rounded-xl text-sm transition-all"
              >
                + Create Session
              </Link>
            )}
          </div>
        ) : (
          <div className="grid gap-4">
            {filtered.map((session) => (
              <div
                key={session.id}
                onClick={() => router.push(`/sessions/${session.id}`)}
                className="group cursor-pointer bg-slate-900 border border-slate-800/80 hover:border-slate-700 rounded-2xl p-5 flex items-center justify-between transition-all hover:bg-slate-800/40 shadow-xl"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700/50 flex items-center justify-center text-lg flex-shrink-0">
                    {SESSION_TYPE_LABELS[session.sessionType]?.split(' ')[0] ?? '📋'}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <p className="font-semibold text-slate-200 truncate group-hover:text-white transition-colors">
                      {session.title}
                    </p>
                    <div className="flex items-center gap-3 text-xs text-slate-500">
                      <span>{SESSION_TYPE_LABELS[session.sessionType] ?? session.sessionType}</span>
                      <span>·</span>
                      <span>
                        {new Date(session.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 flex-shrink-0">
                  <span
                    className={`px-2.5 py-1 rounded-full border text-xs font-semibold uppercase tracking-wide ${STATUS_STYLES[session.status] ?? STATUS_STYLES[SessionStatus.DRAFT]}`}
                  >
                    {session.status}
                  </span>
                  <button
                    onClick={(e) => handleDelete(session.id, e)}
                    disabled={deletingId === session.id}
                    className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-900/20 transition-all text-sm"
                    aria-label="Delete session"
                  >
                    {deletingId === session.id ? '⏳' : '🗑'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
