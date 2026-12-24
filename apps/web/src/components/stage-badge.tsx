import React from 'react';

import { Stage, STAGES } from '../lib/session-status';

/** Plain text on purpose: colour is reserved for verdicts. */
export default function StageBadge({ stage }: { stage: Stage }) {
  return (
    <span
      className={`flex-shrink-0 text-sm font-medium whitespace-nowrap ${STAGES[stage].className}`}
    >
      {STAGES[stage].label}
    </span>
  );
}
