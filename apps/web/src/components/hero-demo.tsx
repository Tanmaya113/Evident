'use client';

import React, { useState } from 'react';
import { ClaimWithVerificationDto, VerificationVerdict } from '@evident/shared';

import MarkedText from './marked-text';
import VerdictBadge from './verdict-badge';

const SPEECH =
  'At school they told us that we only use ten percent of our brain. Imagine what we could do with the rest! And look at what we have already built: the Great Wall of China is visible from space. We have climbed Mount Everest, the highest mountain above sea level. I think we can do anything.';

function example(
  id: string,
  text: string,
  verdict: VerificationVerdict,
  explanation: string,
  title: string,
): ClaimWithVerificationDto {
  const createdAt = '2026-01-01T00:00:00Z';
  return {
    id,
    text,
    sessionId: 'example',
    transcriptId: 'example',
    position: 0,
    createdAt,
    verification: {
      id,
      claimId: id,
      verdict,
      confidence: 0,
      explanation,
      createdAt,
      evidence: [
        {
          id,
          verificationId: id,
          title,
          url: `https://en.wikipedia.org/wiki/${title.replace(/ /g, '_')}`,
          publisher: 'Wikipedia',
          snippet: '',
          createdAt,
        },
      ],
    },
  };
}

const CLAIMS = [
  example(
    'brain',
    'we only use ten percent of our brain',
    VerificationVerdict.FALSE,
    'Brain scans show activity in all regions, even during sleep.',
    'Ten percent of the brain myth',
  ),
  example(
    'wall',
    'the Great Wall of China is visible from space',
    VerificationVerdict.PARTLY_TRUE,
    'It is very hard or impossible to see with the naked eye, even from low orbit. A strong camera lens can show it.',
    'Great Wall of China',
  ),
  example(
    'everest',
    'Mount Everest, the highest mountain above sea level',
    VerificationVerdict.TRUE,
    'Its summit is about 8,849 metres above sea level, higher than any other.',
    'Mount Everest',
  ),
];

/** A short speech with its claims marked; picking one shows the verdict. */
export default function HeroDemo() {
  const [selectedId, setSelectedId] = useState('brain');
  const claim = CLAIMS.find((c) => c.id === selectedId)!;
  const source = claim.verification!.evidence![0]!;

  return (
    <section
      aria-label="Example of a checked speech"
      className="bg-page text-ink rounded-xl shadow-[0_24px_60px_-20px_rgb(5_12_60/0.55)]"
    >
      <div className="p-6 sm:p-8 text-lg sm:text-xl">
        <MarkedText
          text={SPEECH}
          claims={CLAIMS}
          selectedId={selectedId}
          onSelect={setSelectedId}
        />
      </div>
      <div
        aria-live="polite"
        className="bg-field rounded-b-xl px-6 sm:px-8 py-6 space-y-2 sm:min-h-44"
      >
        <VerdictBadge verdict={claim.verification!.verdict} />
        <p className="leading-relaxed">{claim.verification!.explanation}</p>
        <a
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block text-sm font-medium text-pen underline"
        >
          {source.title} on Wikipedia
        </a>
      </div>
    </section>
  );
}
