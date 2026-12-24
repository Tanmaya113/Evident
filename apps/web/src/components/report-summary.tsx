import React from 'react';
import { SessionReportDto, VerificationVerdict } from '@evident/shared';

import { VERDICTS } from '../lib/verdicts';

import VerdictBadge from './verdict-badge';

/** What a report comes down to; used by the owner's page and the public one. */
export default function ReportSummary({ summary }: { summary: SessionReportDto['summary'] }) {
  const { totalClaims, verifiedClaims, averageConfidence, overallVerdict, verdictCounts } = summary;
  const rows = Object.values(VerificationVerdict)
    .map((verdict) => ({ verdict, count: verdictCounts[verdict] ?? 0 }))
    .filter((row) => row.count > 0);

  return (
    <div className="space-y-3">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-lg">
        {overallVerdict && (
          <>
            Overall <VerdictBadge verdict={overallVerdict} />
          </>
        )}
        <span className="text-base text-muted">
          {verifiedClaims} of {totalClaims} {totalClaims === 1 ? 'claim' : 'claims'} could be judged
          {averageConfidence !== null && `, with ${averageConfidence}% confidence on average`}.
        </span>
      </p>
      {rows.length > 0 && (
        <div className="flex h-3 gap-0.5" aria-hidden>
          {rows.map(({ verdict, count }) => (
            <div
              key={verdict}
              className={`first:rounded-l last:rounded-r ${VERDICTS[verdict].bg}`}
              style={{ flexGrow: count }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
