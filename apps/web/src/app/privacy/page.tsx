'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { PrivacyProfileDto } from '@evident/shared';

import ActionForm from '../../components/action-form';
import AppPage from '../../components/app-page';
import Field from '../../components/field';
import { button, downloadJson, h1, Loading, Notice } from '../../components/ui';
import { api } from '../../lib/api';
import { errorText } from '../../lib/errors';

function Choice({
  title,
  text,
  checked,
  onChange,
}: {
  title: string;
  text: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-start gap-3 cursor-pointer">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-5 w-5 accent-pen-solid flex-shrink-0"
      />
      <span>
        <span className="block font-semibold">{title}</span>
        <span className="block text-sm leading-relaxed text-muted">{text}</span>
      </span>
    </label>
  );
}

export default function PrivacyPage() {
  const [profile, setProfile] = useState<PrivacyProfileDto | null>(null);
  const [days, setDays] = useState('');
  const [password, setPassword] = useState('');
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoadError(null);
    api
      .getPrivacy()
      .then((res) => {
        setProfile(res.data);
        setDays(String(res.data.retentionDays));
      })
      .catch((err: unknown) =>
        setLoadError(errorText(err, 'Your privacy settings could not be loaded.')),
      );
  }, []);
  useEffect(load, [load]);

  const handleDelete = async () => {
    if (!confirm('Delete your account and all your sessions for good?')) return;
    await api.deleteAccount(password);
    window.location.assign('/');
  };

  return (
    <AppPage active="/privacy">
      <div className="max-w-4xl space-y-8">
        <h1 className={h1}>Privacy</h1>
        {loadError ? (
          <Notice tone="error">
            <span>{loadError}</span>
            <button type="button" onClick={load} className={button.secondary}>
              Try again
            </button>
          </Notice>
        ) : !profile ? (
          <Loading text="Loading privacy settings…" />
        ) : (
          <div>
            <ActionForm
              title="What is kept"
              submitLabel="Save"
              success="Saved. This applies to checks from now on."
              onSubmit={async () => {
                await api.updatePrivacy({
                  saveRecordings: profile.saveRecordings,
                  saveTranscripts: profile.saveTranscripts,
                  ...(profile.retentionEnforced ? { retentionDays: Number(days) } : {}),
                });
              }}
            >
              <Choice
                title="Keep recordings"
                text="If off, an uploaded file is deleted as soon as it has been turned into text."
                checked={profile.saveRecordings}
                onChange={(saveRecordings) => setProfile({ ...profile, saveRecordings })}
              />
              <Choice
                title="Keep the full text"
                text="If off, the text is deleted when a check finishes or a live session ends. The claims and verdicts stay."
                checked={profile.saveTranscripts}
                onChange={(saveTranscripts) => setProfile({ ...profile, saveTranscripts })}
              />
              {profile.retentionEnforced ? (
                <Field
                  label="Delete sessions after this many days"
                  type="number"
                  min={1}
                  max={3650}
                  required
                  value={days}
                  onChange={setDays}
                />
              ) : (
                <p className="text-sm text-muted">
                  Sessions are kept until you delete them. This server does not delete old ones by
                  itself.
                </p>
              )}
            </ActionForm>

            <ActionForm
              title="Who sees your content"
              submitLabel="Download my data"
              success="Your data was downloaded."
              onSubmit={async () =>
                downloadJson('evident-data.json', (await api.exportData()).data)
              }
            >
              <p className="leading-relaxed">
                Your text and recordings go to the AI service this server uses, and search words
                from each claim go to Wikipedia. In live mode, your browser may send the microphone
                sound to its own speech service. Reports are private until you create a link.
              </p>
              <p className="leading-relaxed">
                You can download everything stored about you as a JSON file. Recordings are listed
                in it but not included.
              </p>
            </ActionForm>

            <ActionForm
              title="Delete account"
              text="Deletes your account, sessions, files and shared links. This cannot be undone."
              submitLabel="Delete my account"
              success=""
              danger
              onSubmit={handleDelete}
            >
              <Field
                label="Your password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={setPassword}
              />
            </ActionForm>
          </div>
        )}
      </div>
    </AppPage>
  );
}
