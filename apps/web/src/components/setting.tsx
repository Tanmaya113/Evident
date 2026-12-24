import React from 'react';

import { h2 } from './ui';

/** A row of the settings pages: what it is on the left, controls on the right. */
export default function Setting({
  title,
  text,
  children,
}: {
  title: string;
  text?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="grid md:grid-cols-[2fr_3fr] gap-x-12 gap-y-5 py-10 border-t border-line">
      <div className="space-y-2">
        <h2 className={h2}>{title}</h2>
        {text && <div className="text-sm leading-relaxed text-muted">{text}</div>}
      </div>
      <div className="space-y-5">{children}</div>
    </div>
  );
}
