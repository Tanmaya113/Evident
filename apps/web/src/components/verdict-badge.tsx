import React from 'react';
import { VerificationVerdict } from '@evident/shared';

import { VERDICTS } from '../lib/verdicts';

import Icon from './icon';

export default function VerdictBadge({ verdict }: { verdict: VerificationVerdict }) {
  const { label, icon, bg } = VERDICTS[verdict];
  return (
    <span
      className={`inline-flex self-start flex-shrink-0 items-center gap-1.5 rounded px-2 py-0.5 text-sm font-semibold whitespace-nowrap text-ink ${bg}`}
    >
      <Icon name={icon} className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}
