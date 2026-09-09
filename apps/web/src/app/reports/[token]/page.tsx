'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { SessionReportDto, VerificationVerdict } from '@evident/shared';

import { api } from '../../../lib/api';

const VERDICT_STYLES: Record<string, { badge: string; icon: string; label: string }> = {
  [VerificationVerdict.TRUE]: {
    badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40',
    icon: '✅',
    label: 'True',
  },
  [VerificationVerdict.MOSTLY_TRUE]: {
    badge: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
    icon: '🟢',
    label: 'Mostly True',
  },
  [VerificationVerdict.PARTLY_TRUE]: {
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
    icon: '🟡',
    label: 'Partly True',
  },
  [VerificationVerdict.MISLEADING]: {
    badge: 'bg-orange-500/15 text-orange-300 border-orange-500/40',
    icon: '🟠',
    label: 'Misleading',
  },
  [VerificationVerdict.FALSE]: {
    badge: 'bg-red-500/15 text-red-400 border-red-500/40',
    icon: '🔴',
    label: 'False',
  },
  [VerificationVerdict.NOT_ENOUGH_EVIDENCE]: {
    badge: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
    icon: '⚫',
    label: 'Not Enough Evidence',
  },
};

interface Props {
  params: Promise<{ token: string }>;
}

export default function PublicReportPage({ params }: Props) {
  const { token } = React.use(params);

  const [report, setReport] = useState<SessionReportDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getSharedReport(token)
      .then((res: { success: boolean; data: SessionReportDto }) => {
        if (res.success) setReport(res.data);
        else setError('This report could not be loaded.');
      })
      .catch((err: Error) =>
        setError(
          err.message.includes('404')
            ? 'This share link is invalid or has been revoked.'
            : err.message,
        ),
      )
      .finally(() => setLoading(false));
  }, [token]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Header */}
      <header className="border-b border-slate-800/80 bg-slate-900/50 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center font-bold text-white shadow-lg shadow-violet-500/20">
              E
            </div>
            <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
              Evident
            </span>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700/50 text-slate-400">
            Public Report · Read-only
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-64 space-y-4">
            <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-violet-500" />
            <p className="text-slate-400 text-sm animate-pulse">Loading report…</p>
          </div>
        ) : error || !report ? (
          <div className="text-center py-20 space-y-4">
            <p className="text-5xl">🔒</p>
            <h1 className="text-xl font-semibold text-slate-200">Report unavailable</h1>
            <p className="text-sm text-slate-500 max-w-md mx-auto">{error}</p>
            <Link
              href="/"
              className="inline-block text-violet-400 hover:text-violet-300 text-sm underline"
            >
              Go to Evident
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Title block */}
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-violet-400">
                Verification Report
              </p>
              <h1 className="text-3xl font-extrabold tracking-tight text-white">
                {report.session.title}
              </h1>
              {report.session.description && (
                <p className="text-slate-400 text-sm max-w-prose">{report.session.description}</p>
              )}
              <p className="text-xs text-slate-600">
                Session completed{' '}
                {report.session.completedAt
                  ? new Date(report.session.completedAt).toLocaleDateString()
                  : new Date(report.session.createdAt).toLocaleDateString()}
              </p>
            </div>

            {/* Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Overall Verdict
                </p>
                {report.summary.overallVerdict ? (
                  (() => {
                    const s = VERDICT_STYLES[report.summary.overallVerdict!];
                    return s ? (
                      <div
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-extrabold uppercase tracking-wider ${s.badge}`}
                      >
                        <span>{s.icon}</span>
                        <span>{s.label}</span>
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500">—</p>
                    );
                  })()
                ) : (
                  <p className="text-sm text-slate-500 italic">No verified claims</p>
                )}
              </div>

              <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Claims
                </p>
                <div className="flex items-baseline gap-4">
                  <div>
                    <p className="text-2xl font-extrabold text-white">
                      {report.summary.totalClaims}
                    </p>
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider">total</p>
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold text-violet-300">
                      {report.summary.verifiedClaims}
                    </p>
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider">verified</p>
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold text-indigo-300">
                      {report.summary.averageConfidence !== null
                        ? `${report.summary.averageConfidence}%`
                        : '—'}
                    </p>
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider">avg conf.</p>
                  </div>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Breakdown
                </p>
                <ul className="space-y-1">
                  {Object.entries(report.summary.verdictCounts)
                    .filter(([, count]) => count > 0)
                    .map(([verdict, count]) => {
                      const s = VERDICT_STYLES[verdict];
                      return (
                        <li key={verdict} className="flex items-center justify-between text-xs">
                          <span className="text-slate-300">
                            {s?.icon ?? '📌'} {s?.label ?? verdict}
                          </span>
                          <span className="font-bold text-slate-100">{count}</span>
                        </li>
                      );
                    })}
                </ul>
              </div>
            </div>

            {/* Claims list */}
            {report.claims.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-10">
                No claims were detected for this session.
              </p>
            ) : (
              <div className="space-y-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Claims ({report.claims.length})
                </h2>
                {report.claims.map((claim) => {
                  const v = claim.verification;
                  const style = v ? VERDICT_STYLES[v.verdict] : null;
                  return (
                    <div
                      key={claim.id}
                      className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <span className="flex-shrink-0 text-xs font-mono font-bold text-slate-500 mt-1">
                            #{claim.position}
                          </span>
                          <p className="text-sm font-semibold text-slate-100 leading-snug">
                            &ldquo;{claim.text}&rdquo;
                          </p>
                        </div>
                        {v && style ? (
                          <span
                            className={`flex-shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[10px] font-bold uppercase tracking-wider ${style.badge}`}
                          >
                            {style.icon} {style.label}
                          </span>
                        ) : (
                          <span className="flex-shrink-0 text-[10px] font-semibold text-slate-600 uppercase tracking-wider mt-1">
                            pending
                          </span>
                        )}
                      </div>

                      {v && (
                        <div className="pl-8 space-y-2 border-t border-slate-800/60 pt-3">
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-500">Confidence:</span>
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
                          <p className="text-sm text-slate-300 leading-relaxed bg-slate-950/50 border border-slate-800/60 rounded-xl p-3">
                            {v.explanation}
                          </p>
                          {v.evidence && v.evidence.length > 0 && (
                            <div className="space-y-1.5">
                              {v.evidence.map((e) => (
                                <div
                                  key={e.id}
                                  className="flex items-center justify-between gap-2 bg-slate-950/40 border border-slate-800/50 rounded-lg px-3 py-2"
                                >
                                  <span className="text-xs text-slate-300 truncate">
                                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-semibold text-slate-400 mr-2">
                                      {e.publisher}
                                    </span>
                                    {e.title}
                                  </span>
                                  {e.url && (
                                    <a
                                      href={e.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="flex-shrink-0 text-xs font-medium text-violet-400 hover:text-violet-300"
                                    >
                                      Source ↗
                                    </a>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-6">
        <p className="text-center text-xs text-slate-600">
          Generated by Evident — structured claim verification
        </p>
      </footer>
    </div>
  );
}
