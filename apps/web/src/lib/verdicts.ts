import { VerificationVerdict } from '@evident/shared';

import type { IconName } from '../components/icon';

export interface VerdictStyle {
  label: string;
  icon: IconName;
  /** Marker colour as a class, for swatches and bars. */
  bg: string;
  /** The same colour as a CSS value, for marked text. */
  mark: string;
}

/** The one place that decides how a verdict looks and reads. */
export const VERDICTS: Record<VerificationVerdict, VerdictStyle> = {
  [VerificationVerdict.TRUE]: {
    label: 'True',
    icon: 'checks',
    bg: 'bg-mark-true',
    mark: 'var(--mark-true)',
  },
  [VerificationVerdict.MOSTLY_TRUE]: {
    label: 'Mostly true',
    icon: 'check',
    bg: 'bg-mark-mostly',
    mark: 'var(--mark-mostly)',
  },
  [VerificationVerdict.PARTLY_TRUE]: {
    label: 'Partly true',
    icon: 'half',
    bg: 'bg-mark-partly',
    mark: 'var(--mark-partly)',
  },
  [VerificationVerdict.MISLEADING]: {
    label: 'Misleading',
    icon: 'warning',
    bg: 'bg-mark-misleading',
    mark: 'var(--mark-misleading)',
  },
  [VerificationVerdict.FALSE]: {
    label: 'False',
    icon: 'cross',
    bg: 'bg-mark-false',
    mark: 'var(--mark-false)',
  },
  [VerificationVerdict.NOT_ENOUGH_EVIDENCE]: {
    label: 'Not enough evidence',
    icon: 'question',
    bg: 'bg-mark-open',
    mark: 'var(--mark-open)',
  },
};
