'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { SessionReportDto } from '@evident/shared';

import ClaimList from '../../../components/claim-list';
import ReportSummary from '../../../components/report-summary';
import { button, h1, Loading, Logo, Notice } from '../../../components/ui';
import { api } from '../../../lib/api';
import { errorStatus, errorText } from '../../../lib/errors';

export default function PublicReportPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = React.use(params);
  const [report, setReport] = useState<SessionReportDto | null>(null);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    setError(null);
    api
      .getSharedReport(token)
      .then((res) => setReport(res.data))
      .catch(setError);
  }, [token]);
  useEffect(load, [load]);

  const gone = errorStatus(error) === 404;

  return (
    <div className="min-h-screen flex flex-col font-sans">
      <header className="border-b border-line">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center">
          <Link href="/" aria-label="Evident home">
            <Logo />
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-10">
        {error ? (
          <div className="py-20 text-center space-y-4">
            <h1 className={h1}>Report unavailable</h1>
            <p className="text-muted">
              {gone
                ? 'This link is wrong, or the owner stopped sharing the report.'
                : errorText(error, 'The report could not be loaded.')}
            </p>
            {!gone && (
              <button type="button" onClick={load} className={button.secondary}>
                Try again
              </button>
            )}
          </div>
        ) : !report ? (
          <Loading text="Loading report…" />
        ) : (
          <div className="space-y-8">
            <div className="space-y-2">
              <h1 className="text-4xl font-bold tracking-tight text-balance break-words">
                {report.session.title}
              </h1>
              {report.session.description && (
                <p className="text-lg leading-relaxed max-w-prose break-words">
                  {report.session.description}
                </p>
              )}
              {report.checkedAt && (
                <p className="text-muted">
                  Checked on{' '}
                  {new Date(report.checkedAt).toLocaleDateString(undefined, { dateStyle: 'long' })}
                </p>
              )}
            </div>

            {report.demo && (
              <Notice tone="warning">
                <p>
                  <strong>Demo report.</strong> These verdicts are built-in examples. No AI and no
                  sources were used, so do not rely on them.
                </p>
              </Notice>
            )}

            <section aria-label="Summary">
              <ReportSummary summary={report.summary} />
            </section>
            {report.claims.length > 0 ? (
              <ClaimList claims={report.claims} />
            ) : (
              <p className="text-muted">This report has no claims.</p>
            )}
            <p className="text-muted">
              Verdicts are written by an AI and can be wrong. Open the sources before you rely on
              one.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
