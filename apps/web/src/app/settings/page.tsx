'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AiStatusDto, Theme, UserDto } from '@evident/shared';

import ActionForm from '../../components/action-form';
import AppPage from '../../components/app-page';
import Field from '../../components/field';
import Setting from '../../components/setting';
import { button, h1, input, Loading, Notice } from '../../components/ui';
import { api } from '../../lib/api';
import { errorText } from '../../lib/errors';
import { applyTheme } from '../../lib/theme';

const PROVIDERS: Record<string, string> = {
  groq: 'Groq',
  gemini: 'Google Gemini',
  openai: 'OpenAI',
};

export default function SettingsPage() {
  const [profile, setProfile] = useState<UserDto | null>(null);
  const [ai, setAi] = useState<AiStatusDto | null>(null);
  const [name, setName] = useState('');
  const [theme, setTheme] = useState<Theme>(Theme.SYSTEM);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [themeError, setThemeError] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const load = useCallback(() => {
    setLoadError(null);
    Promise.all([api.getMe(), api.getSettings(), api.getAiStatus()])
      .then(([me, settings, status]) => {
        setProfile(me.data);
        setName(me.data.displayName ?? '');
        setTheme(settings.data.theme);
        applyTheme(settings.data.theme);
        setAi(status.data);
      })
      .catch((err: unknown) => setLoadError(errorText(err, 'Settings could not be loaded.')));
  }, []);
  useEffect(load, [load]);

  const handleTheme = async (next: Theme) => {
    setTheme(next);
    applyTheme(next);
    setThemeError(null);
    try {
      await api.updateSettings({ theme: next });
    } catch (err: unknown) {
      setThemeError(`Changed on this device only. ${errorText(err, '')}`);
    }
  };

  return (
    <AppPage active="/settings">
      <div className="max-w-4xl space-y-8">
        <h1 className={h1}>Settings</h1>
        {loadError ? (
          <Notice tone="error">
            <span>{loadError}</span>
            <button type="button" onClick={load} className={button.secondary}>
              Try again
            </button>
          </Notice>
        ) : !profile || !ai ? (
          <Loading text="Loading settings…" />
        ) : (
          <div>
            <ActionForm
              title="Profile"
              text={
                <p className="break-words">
                  Signed in as <strong className="text-ink">{profile.email}</strong>
                </p>
              }
              submitLabel="Save"
              success="Saved."
              onSubmit={async () => {
                await api.updateMe({ displayName: name.trim() });
              }}
            >
              <Field label="Name" value={name} maxLength={255} onChange={setName} />
            </ActionForm>

            <Setting title="Theme" text="Saved to your account and used on every device.">
              <select
                aria-label="Theme"
                value={theme}
                onChange={(e) => void handleTheme(e.target.value as Theme)}
                className={input}
              >
                <option value={Theme.SYSTEM}>Same as my device</option>
                <option value={Theme.LIGHT}>Light</option>
                <option value={Theme.DARK}>Dark</option>
              </select>
              {themeError && <Notice tone="warning">{themeError}</Notice>}
            </Setting>

            <ActionForm
              title="Password"
              text="Changing it logs out your other devices."
              submitLabel="Change password"
              success="Password changed. Other devices were logged out."
              onSubmit={async () => {
                await api.changePassword({ currentPassword, newPassword });
                setCurrentPassword('');
                setNewPassword('');
              }}
            >
              <Field
                label="Current password"
                type="password"
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={setCurrentPassword}
              />
              <Field
                label="New password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                hint="At least 8 characters."
                value={newPassword}
                onChange={setNewPassword}
              />
            </ActionForm>

            <p className="border-t border-line pt-8 text-sm text-muted">
              {ai.demo
                ? 'This server has no AI service connected (demo mode).'
                : `This server checks claims with ${PROVIDERS[ai.provider] ?? ai.provider}.`}{' '}
              To download or delete your data, go to{' '}
              <Link href="/privacy" className="text-pen underline">
                Privacy
              </Link>
              .
            </p>
          </div>
        )}
      </div>
    </AppPage>
  );
}
