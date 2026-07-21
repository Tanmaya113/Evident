'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { SessionDto, SessionStatus, SessionType, UserDto } from '@evident/shared';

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

export default function Dashboard() {
  const [user, setUser] = useState<UserDto | null>(null);
  const [sessions, setSessions] = useState<SessionDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.getMe(), api.getSessions()])
      .then(([userRes, sessionsRes]) => {
        if (userRes.success) setUser(userRes.data);
        if (sessionsRes.success) setSessions(sessionsRes.data);
      })
      .catch((err: Error) => {
        setError(err.message || 'Failed to load dashboard');
      })
      .finally(() => setLoading(false));
  }, []);

  const totalSessions = sessions.length;
  const activeSessions = sessions.filter((s) => s.status === SessionStatus.ACTIVE).length;
  const completedSessions = sessions.filter((s) => s.status === SessionStatus.COMPLETED).length;
  const draftSessions = sessions.filter((s) => s.status === SessionStatus.DRAFT).length;
  const recentSessions = sessions.slice(0, 5);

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
              className="px-3 py-2 rounded-lg bg-slate-800 text-slate-100 text-sm font-medium transition-colors"
            >
              Dashboard
            </Link>
            <Link
              href="/sessions"
              className="px-3 py-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-900/60 text-sm font-medium transition-colors"
            >
              Sessions
            </Link>
            <Link
              href="/settings"
              className="px-3 py-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-900/60 text-sm font-medium transition-colors"
            >
              Settings
            </Link>
            <Link
              href="/privacy"
              className="px-3 py-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-900/60 text-sm font-medium transition-colors"
            >
              Privacy
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-[50vh] space-y-4">
            <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-violet-500" />
            <p className="text-slate-400 text-sm animate-pulse">Loading dashboard...</p>
          </div>
        ) : error ? (
          <div className="max-w-md mx-auto bg-red-950/30 border border-red-800/50 rounded-2xl p-6 text-center shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-red-900/30 border border-red-700/40 flex items-center justify-center mx-auto mb-4 text-2xl">
              ⚠️
            </div>
            <h3 className="text-lg font-semibold text-red-200 mb-2">Failed to Load Dashboard</h3>
            <p className="text-slate-400 text-sm mb-6">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-red-900/40 border border-red-700/50 hover:bg-red-800/40 text-red-100 font-medium rounded-xl text-sm transition-colors w-full"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Hero / User Summary */}
            <div className="relative overflow-hidden rounded-3xl bg-slate-900 border border-slate-800/80 p-8 shadow-2xl">
              <div className="absolute top-0 right-0 -mt-12 -mr-12 w-64 h-64 rounded-full bg-violet-600/10 blur-3xl pointer-events-none" />
              <div className="absolute bottom-0 left-0 -mb-12 -ml-12 w-64 h-64 rounded-full bg-indigo-600/10 blur-3xl pointer-events-none" />
              <div className="relative flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-6">
                  <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 border border-violet-500/20 flex items-center justify-center text-3xl shadow-xl">
                    👤
                  </div>
                  <div className="space-y-1.5">
                    <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
                      Welcome back, {user?.displayName ?? 'Developer'}
                    </h1>
                    <p className="text-slate-400 text-sm">{user?.email}</p>
                    <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/20 text-xs font-semibold text-violet-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
                      <span>Development Session Active</span>
                    </div>
                  </div>
                </div>

                <Link
                  href="/sessions/new"
                  className="px-5 py-3 bg-violet-600 hover:bg-violet-500 text-white font-semibold rounded-xl text-sm transition-all shadow-lg shadow-violet-500/20 whitespace-nowrap"
                >
                  + New Session
                </Link>
              </div>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  label: 'Total Sessions',
                  value: totalSessions,
                  icon: '📋',
                  color: 'border-blue-500/20 text-blue-400',
                },
                {
                  label: 'Active',
                  value: activeSessions,
                  icon: '▶️',
                  color: 'border-emerald-500/20 text-emerald-400',
                },
                {
                  label: 'Completed',
                  value: completedSessions,
                  icon: '✅',
                  color: 'border-violet-500/20 text-violet-400',
                },
                {
                  label: 'Drafts',
                  value: draftSessions,
                  icon: '📝',
                  color: 'border-amber-500/20 text-amber-400',
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="bg-slate-900 border border-slate-800/80 p-6 rounded-2xl flex items-center justify-between shadow-xl group hover:border-slate-700 transition-colors"
                >
                  <div className="space-y-1">
                    <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">
                      {stat.label}
                    </p>
                    <p className="text-3xl font-extrabold text-white">{stat.value}</p>
                  </div>
                  <div
                    className={`text-2xl p-3 rounded-xl bg-slate-950 border ${stat.color} shadow-inner group-hover:scale-110 transition-transform`}
                  >
                    {stat.icon}
                  </div>
                </div>
              ))}
            </div>

            {/* Recent Sessions + Diagnostics */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Recent Sessions */}
              <div className="lg:col-span-2 bg-slate-900 border border-slate-800/80 rounded-3xl p-6 shadow-xl space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <h2 className="text-lg font-bold text-white">Recent Sessions</h2>
                  <Link
                    href="/sessions"
                    className="text-xs text-violet-400 hover:text-violet-300 transition-colors font-medium"
                  >
                    View all →
                  </Link>
                </div>

                {recentSessions.length === 0 ? (
                  <div className="h-[200px] flex flex-col items-center justify-center text-center text-slate-500 space-y-3">
                    <span className="text-3xl">🎤</span>
                    <div className="space-y-1">
                      <p className="font-semibold text-slate-400">No sessions yet</p>
                      <p className="text-xs max-w-sm">
                        Create your first verification session to start analysing claims.
                      </p>
                    </div>
                    <Link
                      href="/sessions/new"
                      className="px-4 py-2 bg-violet-600/20 border border-violet-500/30 hover:bg-violet-600/30 text-violet-300 font-medium rounded-xl text-xs transition-all"
                    >
                      + Create Session
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {recentSessions.map((session) => (
                      <Link
                        key={session.id}
                        href={`/sessions/${session.id}`}
                        className="flex items-center justify-between p-4 rounded-xl bg-slate-950/50 border border-slate-800/60 hover:border-slate-700 hover:bg-slate-800/40 transition-all group"
                      >
                        <div className="space-y-1 min-w-0">
                          <p className="font-semibold text-slate-200 truncate group-hover:text-white transition-colors">
                            {session.title}
                          </p>
                          <p className="text-xs text-slate-500">
                            {SESSION_TYPE_LABELS[session.sessionType] ?? session.sessionType} ·{' '}
                            {new Date(session.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <span
                          className={`ml-4 flex-shrink-0 px-2.5 py-1 rounded-full border text-xs font-semibold uppercase tracking-wide ${STATUS_STYLES[session.status] ?? STATUS_STYLES[SessionStatus.DRAFT]}`}
                        >
                          {session.status}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Environment Diagnostics */}
              <div className="bg-slate-900 border border-slate-800/80 rounded-3xl p-6 shadow-xl space-y-4">
                <h2 className="text-lg font-bold text-white border-b border-slate-800 pb-3">
                  Environment
                </h2>
                <div className="space-y-4 text-xs">
                  {[
                    {
                      label: 'Mode',
                      value: 'Development',
                      valueClass: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
                    },
                    {
                      label: 'Auth',
                      value: 'Mock User',
                      valueClass: 'text-violet-400 bg-violet-500/10 border-violet-500/20',
                    },
                    { label: 'Database', value: 'PostgreSQL 17', valueClass: 'text-slate-200' },
                    { label: 'Sprint', value: '3 — Sessions', valueClass: 'text-slate-200' },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="flex justify-between items-center py-2 border-b border-slate-800/50 last:border-0"
                    >
                      <span className="text-slate-400">{row.label}</span>
                      <span
                        className={`px-2 py-0.5 rounded border font-semibold ${row.valueClass}`}
                      >
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
