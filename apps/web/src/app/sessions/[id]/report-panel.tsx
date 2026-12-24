'use client';

import React, { useEffect, useState } from 'react';
import { ClaimWithVerificationDto, SessionReportDto, ShareInfoDto } from '@evident/shared';

import ClaimList from '../../../components/claim-list';
import MarkedText from '../../../components/marked-text';
import ReportSummary from '../../../components/report-summary';
import { button, downloadJson, h2, Notice } from '../../../components/ui';
import { api } from '../../../lib/api';
import { errorText } from '../../../lib/errors';

interface ReportPanelProps {
  sessionId: string;
  claims: ClaimWithVerificationDto[];
  /** The checked text; empty when it was not kept. */
  text: string;
  archived: boolean;
}

/** Results of a session: the summary, sharing, and every claim. */
export default function ReportPanel({ sessionId, claims, text, archived }: ReportPanelProps) {
  const [report, setReport] = useState<SessionReportDto | null>(null);
  const [share, setShare] = useState<ShareInfoDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<{ id: string } | null>(null);

  // The summary has to follow the claims: they grow live and change on a recheck
  const version = claims.map((c) => c.id).join();
  useEffect(() => {
    let current = true;
    Promise.all([api.getReport(sessionId), api.getReportShare(sessionId)])
      .then(([reportRes, shareRes]) => {
        if (!current) return;
        setReport(reportRes.data);
        setShare(shareRes.data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (current) setError(errorText(err, 'The summary could not be loaded.'));
      });
    return () => {
      current = false;
    };
  }, [sessionId, version]);

  const run = async (action: () => Promise<void>, fallback: string) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err: unknown) {
      setError(errorText(err, fallback));
    } finally {
      setBusy(false);
    }
  };

  const handleShare = () =>
    run(async () => {
      setShare((await api.createReportShare(sessionId)).data);
    }, 'The link could not be created.');

  const handleRevoke = () => {
    if (!confirm('Stop sharing? The link will no longer work for anyone.')) return;
    void run(async () => {
      await api.revokeReportShare(sessionId);
      setShare(null);
    }, 'The link could not be removed.');
  };

  const handleCopy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('The link could not be copied. Select it and copy it yourself.');
    }
  };

  return (
    <section aria-labelledby="results" className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="results" className={`${h2} flex items-baseline gap-3`}>
          Results
          <span className="text-base font-normal tracking-normal text-muted">
            {`${claims.length} ${claims.length === 1 ? 'claim' : 'claims'}`}
          </span>
        </h2>
        {report && (
          <button
            type="button"
            onClick={() => downloadJson(`evident-report-${sessionId}.json`, report)}
            className={button.secondary}
          >
            Download (JSON)
          </button>
        )}
      </div>

      {error && <Notice tone="error">{error}</Notice>}
      {report && <ReportSummary summary={report.summary} />}

      {text ? (
        <div className="grid lg:grid-cols-[5fr_6fr] gap-x-14 gap-y-8 items-start">
          <section
            aria-label="What was said"
            className="lg:sticky lg:top-24 max-h-80 lg:max-h-[calc(100vh-8rem)] overflow-y-auto rounded-xl bg-field p-5 sm:p-6 text-lg"
          >
            <MarkedText
              text={text}
              claims={claims}
              selectedId={selected?.id ?? null}
              onSelect={(id) => setSelected({ id })}
            />
          </section>
          <ClaimList claims={claims} selected={selected} />
        </div>
      ) : (
        <ClaimList claims={claims} />
      )}

      {report && (share || !archived) && (
        <div className="border-t border-line pt-8 space-y-4">
          <h3 className="text-lg font-bold tracking-tight">Share these results</h3>
          <p className="max-w-prose text-muted">
            Anyone with the link can see the title, the description and all claims with their
            verdicts. They cannot see the full text.
          </p>
          {share ? (
            <div className="flex flex-col sm:flex-row gap-2">
              <code className="flex-1 min-w-0 truncate bg-field rounded-lg px-3 py-2.5 text-sm font-mono">
                {share.url}
              </code>
              <button
                type="button"
                onClick={() => void handleCopy(share.url)}
                className={button.primary}
              >
                {copied ? 'Copied' : 'Copy link'}
              </button>
              <button
                type="button"
                onClick={handleRevoke}
                disabled={busy}
                className={button.danger}
              >
                Stop sharing
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void handleShare()}
              disabled={busy}
              className={button.secondary}
            >
              Create link
            </button>
          )}
        </div>
      )}
    </section>
  );
}
