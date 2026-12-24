import { isBusy, SessionDto, SessionStatus, SessionType } from '@evident/shared';

import type { IconName } from '../components/icon';

export const SESSION_TYPES: Record<SessionType, { label: string; icon: IconName }> = {
  [SessionType.LIVE]: { label: 'Live', icon: 'mic' },
  [SessionType.VIDEO]: { label: 'Video', icon: 'video' },
  [SessionType.PODCAST]: { label: 'Podcast', icon: 'audio' },
  [SessionType.TRANSCRIPT]: { label: 'Transcript', icon: 'text' },
};

export type Stage = 'DRAFT' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED' | 'ARCHIVED';

export const STAGES: Record<Stage, { label: string; className: string }> = {
  DRAFT: { label: 'Draft', className: 'text-muted' },
  IN_PROGRESS: { label: 'In progress', className: 'text-pen' },
  COMPLETED: { label: 'Completed', className: 'text-ink' },
  FAILED: { label: 'Failed', className: 'text-danger' },
  ARCHIVED: { label: 'Archived', className: 'text-muted' },
};

type StageInput = Pick<SessionDto, 'status' | 'sessionType'> &
  Partial<Pick<SessionDto, 'processingStatus'>>;

export function isProcessing(session: Partial<Pick<SessionDto, 'processingStatus'>>): boolean {
  return isBusy(session.processingStatus);
}

/**
 * What the user should see as "the" state of a session. The API tracks the
 * session's life cycle and its background work separately.
 */
export function stageOf(session: StageInput): Stage {
  if (session.status === SessionStatus.ARCHIVED) return 'ARCHIVED';
  if (isProcessing(session)) return 'IN_PROGRESS';
  if (session.processingStatus === 'FAILED' || session.status === SessionStatus.FAILED) {
    return 'FAILED';
  }
  if (session.status === SessionStatus.COMPLETED) return 'COMPLETED';
  if (session.sessionType === SessionType.LIVE) {
    return session.status === SessionStatus.ACTIVE ? 'IN_PROGRESS' : 'DRAFT';
  }
  return session.processingStatus === 'COMPLETED' ? 'COMPLETED' : 'DRAFT';
}
