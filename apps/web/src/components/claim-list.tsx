'use client';

import React, { useEffect, useState } from 'react';
import { ClaimWithVerificationDto, VerificationVerdict } from '@evident/shared';

import { VERDICTS } from '../lib/verdicts';

import ClaimCard from './claim-card';

/** All claims of a session, with a filter that doubles as the legend. */
export default function ClaimList({
  claims,
  selected = null,
}: {
  claims: ClaimWithVerificationDto[];
  /** A new object each time a claim is picked, so picking it twice works. */
  selected?: { id: string } | null;
}) {
  const [filter, setFilter] = useState<VerificationVerdict | null>(null);
  const count = (verdict: VerificationVerdict) =>
    claims.filter((c) => c.verification?.verdict === verdict).length;
  const present = Object.values(VerificationVerdict).filter((verdict) => count(verdict) > 0);
  // A recheck can remove the verdict that was selected
  const active = filter && present.includes(filter) ? filter : null;

  useEffect(() => {
    if (!selected) return;
    setFilter(null); // it may be hidden by the filter
    const frame = requestAnimationFrame(() =>
      document.getElementById(`claim-${selected.id}`)?.scrollIntoView({ block: 'nearest' }),
    );
    return () => cancelAnimationFrame(frame);
  }, [selected]);

  return (
    <div>
      {present.length > 1 && (
        <div className="flex flex-wrap gap-2 pb-2" role="group" aria-label="Filter by verdict">
          {[null, ...present].map((verdict) => (
            <button
              key={verdict ?? 'all'}
              type="button"
              aria-pressed={active === verdict}
              onClick={() => setFilter(verdict)}
              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-sm font-medium tabular-nums transition-colors ${
                active === verdict ? 'border-ink' : 'border-line hover:border-edge'
              }`}
            >
              {verdict && (
                <span className={`h-3 w-3 rounded-sm ${VERDICTS[verdict].bg}`} aria-hidden />
              )}
              {verdict ? VERDICTS[verdict].label : 'All'}{' '}
              <span className="text-muted">{verdict ? count(verdict) : claims.length}</span>
            </button>
          ))}
        </div>
      )}
      <ul className="divide-y divide-line" aria-label="Claims">
        {claims
          .filter((c) => !active || c.verification?.verdict === active)
          .map((claim) => (
            <ClaimCard key={claim.id} claim={claim} selected={claim.id === selected?.id} />
          ))}
      </ul>
    </div>
  );
}
