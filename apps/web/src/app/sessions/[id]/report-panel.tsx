'use client';

import React, { useEffect, useState } from 'react';
import { ShareInfoDto, SessionReportDto, VerificationVerdict } from '@evident/shared';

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

interface ReportPanelProps {
  sessionId: string;
  archived: boolean;
}

export default function ReportPanel({ sessionId, archived }: ReportPanelProps) {
  const [report, setReport] = useState<SessionReportDto | null>(null);
  const [share, setShare] = useState<ShareInfoDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    Promise.all([api.getReport(sessionId), api.getReportShare(sessionId).catch(() => null)])
      .then(([reportRes, shareRes]) => {
        if (reportRes.success) setReport(reportRes.data);
        if (shareRes?.success && shareRes.data) setShare(shareRes.data);
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [sessionId]);

  const handleCreateShare = async () => {
    setError(null);
    try {
      const res = await api.createReportShare(sessionId);
      if (res.success) setShare(res.data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create share link.');
    }
  };

  const handleRevokeShare = async () => {
    if (!confirm('Revoke this share link? Anyone with the old link will lose access.')) return;
    setError(null);
    try {
      await api.revokeReportShare(sessionId);
      setShare(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to revoke share link.');
    }
  };

  const handleCopy = async () => {
    if (!share) return;
    try {
      await navigator.clipboard.writeText(share.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Failed to copy link to clipboard.');
    }
  };

  const handleDownload = () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `evident-report-${report.session.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="bg-slate-900 border border-slate-800/80 rounded-3xl p-6 shadow-xl">
        <h2 className="text-lg font-bold text-white mb-4">📋 Report</h2>
        <div className="py-8 flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-violet-500" />
          <p className="text-sm text-slate-400">Building report…</p>
        </div>
      </div>
    );
  }

  if (error && !report) {
    return (
      <div className="bg-slate-900 border border-slate-800/80 rounded-3xl p-6 shadow-xl">
        <h2 className="text-lg font-bold text-white mb-4">📋 Report</h2>
        <div className="p-3 bg-red-950/40 border border-red-800/50 rounded-xl text-sm text-red-300">
          ⚠️ {error}
        </div>
      </div>
    );
  }

  if (!report) return null;

  const { summary } = report;
  const overallStyle = summary.overallVerdict ? VERDICT_STYLES[summary.overallVerdict] : null;

  const verdictRows = Object.entries(summary.verdictCounts).filter(([, count]) => count > 0);

  return (
    <div className="bg-slate-900 border border-slate-800/80 rounded-3xl p-6 shadow-xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">📋</span>
          <h2 className="text-lg font-bold text-white">Verification Report</h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleDownload}
            className="px-3 py-1.5 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 text-xs font-semibold transition-colors"
          >
            ⬇ Download JSON
          </button>
          {!archived && !share && (
            <button
              onClick={handleCreateShare}
              className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-colors"
            >
              🔗 Create Share Link
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-950/40 border border-red-800/50 rounded-xl text-sm text-red-300">
          ⚠️ {error}
        </div>
      )}

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Overall verdict */}
        <div className="bg-slate-950/70 border border-slate-800/90 rounded-2xl p-4 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Overall Verdict
          </p>
          {overallStyle ? (
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-extrabold uppercase tracking-wider ${overallStyle.badge}`}
            >
              <span>{overallStyle.icon}</span>
              <span>{overallStyle.label}</span>
            </div>
          ) : (
            <p className="text-sm text-slate-500 italic">No verified claims yet</p>
          )}
        </div>

        {/* Numbers */}
        <div className="bg-slate-950/70 border border-slate-800/90 rounded-2xl p-4 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Claims</p>
          <div className="flex items-baseline gap-4">
            <div>
              <p className="text-2xl font-extrabold text-white">{summary.totalClaims}</p>
              <p className="text-[10px] text-slate-500 uppercase tracking-wider">total</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-violet-300">{summary.verifiedClaims}</p>
              <p className="text-[10px] text-slate-500 uppercase tracking-wider">verified</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-indigo-300">
                {summary.averageConfidence !== null ? `${summary.averageConfidence}%` : '—'}
              </p>
              <p className="text-[10px] text-slate-500 uppercase tracking-wider">avg conf.</p>
            </div>
          </div>
        </div>

        {/* Verdict breakdown */}
        <div className="bg-slate-950/70 border border-slate-800/90 rounded-2xl p-4 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Breakdown</p>
          {verdictRows.length === 0 ? (
            <p className="text-sm text-slate-600 italic">No verdicts</p>
          ) : (
            <ul className="space-y-1">
              {verdictRows.map(([verdict, count]) => {
                const style = VERDICT_STYLES[verdict];
                return (
                  <li key={verdict} className="flex items-center justify-between text-xs">
                    <span className="text-slate-300">
                      {style?.icon ?? '📌'} {style?.label ?? verdict}
                    </span>
                    <span className="font-bold text-slate-100">{count}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Share link */}
      {share && (
        <div className="bg-slate-950/70 border border-violet-500/30 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-violet-300">
              🔗 Public Share Link
            </p>
            <button
              onClick={handleRevokeShare}
              className="text-xs text-slate-500 hover:text-red-400 transition-colors"
            >
              Revoke
            </button>
          </div>
          <div className="flex items-center gap-2">
            <code className="flex-1 truncate bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 font-mono">
              {share.url}
            </code>
            <button
              onClick={handleCopy}
              className="px-3 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              {copied ? '✓ Copied' : 'Copy'}
            </button>
          </div>
          <p className="text-[10px] text-slate-500">
            Anyone with this link can view the read-only report. Revoke it to cut access
            immediately.
          </p>
        </div>
      )}

      {/* Claims list */}
      {report.claims.length === 0 ? (
        <p className="text-sm text-slate-500 text-center py-4">
          No claims detected yet — run verification first.
        </p>
      ) : (
        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Claims ({report.claims.length})
          </h3>
          {report.claims.map((claim) => {
            const v = claim.verification;
            const style = v ? VERDICT_STYLES[v.verdict] : null;
            return (
              <div
                key={claim.id}
                className="flex items-start justify-between gap-3 bg-slate-950/50 border border-slate-800/60 rounded-xl px-4 py-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span className="flex-shrink-0 text-xs font-mono font-bold text-slate-500 mt-0.5">
                    #{claim.position}
                  </span>
                  <p className="text-sm text-slate-200 leading-snug line-clamp-2">
                    &ldquo;{claim.text}&rdquo;
                  </p>
                </div>
                {v && style ? (
                  <span
                    className={`flex-shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wider ${style.badge}`}
                  >
                    {style.icon} {style.label}
                  </span>
                ) : (
                  <span className="flex-shrink-0 text-[10px] font-semibold text-slate-600 uppercase tracking-wider mt-1">
                    pending
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
