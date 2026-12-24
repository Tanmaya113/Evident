'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SessionType } from '@evident/shared';

import AppPage from '../../../components/app-page';
import Icon from '../../../components/icon';
import { button, h1, input, label, Notice } from '../../../components/ui';
import { api } from '../../../lib/api';
import { errorText } from '../../../lib/errors';
import { SESSION_TYPES } from '../../../lib/session-status';

const DESCRIPTIONS: Record<SessionType, string> = {
  [SessionType.TRANSCRIPT]: 'Paste text or upload a .txt or .md file.',
  [SessionType.LIVE]: 'Listen through your microphone and check claims as they are made.',
  [SessionType.PODCAST]: 'Upload a recording: .mp3, .wav or .m4a, up to 50 MB.',
  [SessionType.VIDEO]: 'Upload a video: .mp4 or .mov, up to 50 MB.',
};
const TYPES = Object.keys(DESCRIPTIONS) as SessionType[];

export default function NewSessionPage() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<SessionType>(SessionType.TRANSCRIPT);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Links from the home page choose the type: /sessions/new?type=LIVE
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get('type') as SessionType;
    if (TYPES.includes(wanted)) setType(wanted);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const date = new Date().toLocaleDateString(undefined, { dateStyle: 'medium' });
    try {
      const res = await api.createSession({
        title: title.trim() || `${SESSION_TYPES[type].label}, ${date}`,
        description: description.trim() || undefined,
        sessionType: type,
      });
      router.push(`/sessions/${res.data.id}`);
    } catch (err: unknown) {
      setError(errorText(err, 'The session could not be created.'));
      setSubmitting(false);
    }
  };

  return (
    <AppPage active="/sessions">
      <form onSubmit={handleSubmit} className="max-w-2xl space-y-8">
        <h1 className={h1}>New session</h1>

        <fieldset className="space-y-2">
          <legend className={label}>What do you have?</legend>
          <div className="grid sm:grid-cols-2 gap-3 pt-2">
            {TYPES.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={type === t}
                onClick={() => setType(t)}
                className={`flex flex-col p-4 rounded-xl border text-left transition-colors ${
                  type === t
                    ? 'border-pen bg-pen-tint'
                    : 'border-edge hover:border-ink hover:bg-field'
                }`}
              >
                <span className="flex items-center gap-2.5 text-lg font-semibold">
                  <Icon name={SESSION_TYPES[t].icon} className="h-5 w-5 text-pen" />
                  <span>{SESSION_TYPES[t].label}</span>
                </span>
                <span className="block mt-1 text-sm text-muted">{DESCRIPTIONS[t]}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <div className="space-y-2">
          <label htmlFor="session-title" className={label}>
            Title <span className="text-muted font-normal">(optional)</span>
          </label>
          <input
            id="session-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={255}
            placeholder="Second presidential debate"
            className={input}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="session-description" className={label}>
            Description <span className="text-muted font-normal">(optional)</span>
          </label>
          <textarea
            id="session-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={1000}
            rows={3}
            className={`${input} resize-y`}
          />
          <p className="text-sm text-muted">Shown on the report if you share it.</p>
        </div>

        {error && <Notice tone="error">{error}</Notice>}

        <div className="flex gap-3">
          <button type="submit" disabled={submitting} className={button.primary}>
            {submitting ? 'Creating…' : 'Create session'}
          </button>
          <Link href="/sessions" className={button.secondary}>
            Cancel
          </Link>
        </div>
      </form>
    </AppPage>
  );
}
