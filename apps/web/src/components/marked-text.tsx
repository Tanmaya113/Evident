'use client';

import React, { useMemo } from 'react';
import { ClaimWithVerificationDto } from '@evident/shared';

import { locateClaims } from '../lib/locate-claims';
import { VERDICTS } from '../lib/verdicts';

/** Marks appear one after another, but a long text must not take ages. */
const STAGGER_MS = 140;
const MAX_DELAY_MS = 1100;

/** The original text with every claim marked in the colour of its verdict. */
export default function MarkedText({
  text,
  claims,
  selectedId,
  onSelect,
}: {
  text: string;
  claims: ClaimWithVerificationDto[];
  selectedId: string | null;
  onSelect: (claimId: string) => void;
}) {
  const segments = useMemo(() => locateClaims(text, claims), [text, claims]);
  let order = 0;

  return (
    <p className="whitespace-pre-wrap break-words leading-[1.9]">
      {segments.map(({ text: part, claim }, i) => {
        if (!claim) return <React.Fragment key={i}>{part}</React.Fragment>;
        const style = claim.verification && VERDICTS[claim.verification.verdict];
        const delay = Math.min(order++ * STAGGER_MS, MAX_DELAY_MS);
        return (
          // Not a <button>: those cannot wrap across lines like text
          <span
            key={claim.id}
            role="button"
            tabIndex={0}
            aria-pressed={claim.id === selectedId}
            title={style ? style.label : 'Not checked yet'}
            className="mark"
            style={
              {
                '--mark': style ? style.mark : 'var(--field)',
                animationDelay: `${delay}ms`,
              } as React.CSSProperties
            }
            onClick={() => onSelect(claim.id)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' && e.key !== ' ') return;
              e.preventDefault();
              onSelect(claim.id);
            }}
          >
            {part}
          </span>
        );
      })}
    </p>
  );
}
