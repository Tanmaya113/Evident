'use client';

import React, { useState } from 'react';

import { errorText } from '../lib/errors';

import Setting from './setting';
import { button, Notice } from './ui';

/** A card with a form that reports its own success or failure. */
export default function ActionForm({
  title,
  text,
  submitLabel,
  success,
  danger = false,
  onSubmit,
  children,
}: {
  title: string;
  text?: React.ReactNode;
  submitLabel: string;
  success: string;
  danger?: boolean;
  onSubmit: () => Promise<void>;
  children?: React.ReactNode;
}) {
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState('busy');
    setError(null);
    try {
      await onSubmit();
      setState('done');
    } catch (err: unknown) {
      setError(errorText(err, 'That did not work. Please try again.'));
      setState('idle');
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      onChange={() => state === 'done' && setState('idle')}
      aria-label={title}
    >
      <Setting title={title} text={text}>
        {children}
        {error && <Notice tone="error">{error}</Notice>}
        {state === 'done' && success && <Notice tone="success">{success}</Notice>}
        <button
          type="submit"
          disabled={state === 'busy'}
          className={danger ? button.danger : button.primary}
        >
          {state === 'busy' ? 'Please wait…' : submitLabel}
        </button>
      </Setting>
    </form>
  );
}
