import React from 'react';
import { ClaimWithVerificationDto } from '@evident/shared';

import VerdictBadge from './verdict-badge';

/** One claim with its verdict, reasoning and sources. */
export default function ClaimCard({
  claim,
  selected = false,
}: {
  claim: ClaimWithVerificationDto;
  selected?: boolean;
}) {
  const v = claim.verification;
  const sources = v?.evidence ?? [];

  return (
    <li id={`claim-${claim.id}`} className="scroll-mt-24 py-2">
      <div
        className={`-mx-4 px-4 py-4 space-y-3 rounded-lg transition-colors ${
          selected ? 'bg-pen-tint' : ''
        }`}
      >
        {v && <VerdictBadge verdict={v.verdict} />}
        <p className="text-lg font-semibold leading-snug break-words">&ldquo;{claim.text}&rdquo;</p>

        {v ? (
          <>
            <p className="max-w-prose leading-relaxed">{v.explanation}</p>
            {sources.length > 0 ? (
              <details open={sources.length === 1}>
                <summary className="cursor-pointer text-sm font-medium text-pen hover:underline">
                  {sources.length} {sources.length === 1 ? 'source' : 'sources'}
                </summary>
                <ul className="mt-3 space-y-4">
                  {sources.map((e) => (
                    <li key={e.id} className="text-sm">
                      <a
                        href={e.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-pen underline"
                      >
                        {e.title}
                      </a>{' '}
                      <span className="text-muted">from {e.publisher}</span>
                      <p className="mt-1 max-w-prose leading-relaxed text-muted break-words">
                        {e.snippet}
                      </p>
                    </li>
                  ))}
                </ul>
              </details>
            ) : (
              <p className="text-sm text-muted">No sources for this claim.</p>
            )}
            {v.confidence > 0 && (
              <p className="text-sm text-muted">The AI is {v.confidence}% confident.</p>
            )}
          </>
        ) : (
          <p className="text-muted">Not checked yet.</p>
        )}
      </div>
    </li>
  );
}
