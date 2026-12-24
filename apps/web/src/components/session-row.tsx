import React from 'react';
import Link from 'next/link';
import { SessionDto } from '@evident/shared';

import { SESSION_TYPES, stageOf } from '../lib/session-status';

import Icon from './icon';
import StageBadge from './stage-badge';

/** A session in a list. `action` sits beside the link, not inside it. */
export default function SessionRow({
  session,
  action,
}: {
  session: SessionDto;
  action?: React.ReactNode;
}) {
  const type = SESSION_TYPES[session.sessionType];
  return (
    <li className="flex items-center gap-2">
      <Link
        href={`/sessions/${session.id}`}
        className="group flex-1 min-w-0 flex items-center gap-4 py-4 rounded-lg"
      >
        <Icon name={type.icon} className="h-5 w-5 text-muted group-hover:text-pen" />
        <span className="flex-1 min-w-0">
          <span className="block font-semibold truncate group-hover:text-pen group-hover:underline">
            {session.title}
          </span>
          <span className="block text-sm text-muted">
            {type.label},{' '}
            {new Date(session.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}
          </span>
        </span>
        <StageBadge stage={stageOf(session)} />
      </Link>
      {action}
    </li>
  );
}
