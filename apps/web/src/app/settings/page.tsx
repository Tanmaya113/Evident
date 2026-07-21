'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { UserDto, Theme, Language, AIProvider } from '@evident/shared';

import { api } from '../../lib/api';

export default function Settings() {
  const [profile, setProfile] = useState<UserDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Form states
  const [displayName, setDisplayName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [theme, setTheme] = useState<Theme>(Theme.SYSTEM);
  const [language, setLanguage] = useState<Language>(Language.EN);
  const [defaultAIProvider, setDefaultAIProvider] = useState<AIProvider>(AIProvider.OPENAI);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [timeZone, setTimeZone] = useState('UTC');

  useEffect(() => {
    Promise.all([api.getMe(), api.getSettings()])
      .then(([profileRes, settingsRes]) => {
        if (profileRes.success && settingsRes.success) {
          setProfile(profileRes.data);

          // Populate form states
          setDisplayName(profileRes.data.displayName || '');
          setAvatarUrl(profileRes.data.avatarUrl || '');
          setTheme(settingsRes.data.theme);
          setLanguage(settingsRes.data.language);
          setDefaultAIProvider(settingsRes.data.defaultAIProvider);
          setNotificationsEnabled(settingsRes.data.notificationsEnabled);
          setTimeZone(settingsRes.data.timeZone);
        } else {
          setError('Failed to retrieve settings details');
        }
      })
      .catch((err: Error) => {
        setError(err.message || 'An error occurred while fetching configuration');
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(false);

    try {
      const profilePromise = api.updateMe({
        displayName,
        avatarUrl: avatarUrl || null,
      });

      const settingsPromise = api.updateSettings({
        theme,
        language,
        defaultAIProvider,
        notificationsEnabled,
        timeZone,
      });

      const [pRes, sRes] = await Promise.all([profilePromise, settingsPromise]);

      if (pRes.success && sRes.success) {
        setProfile(pRes.data);
        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);
      } else {
        setError('Failed to update one or more settings profiles.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save settings.';
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Header */}
      <header className="border-b border-slate-800/80 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center font-bold text-white shadow-lg shadow-violet-500/20">
              E
            </div>
            <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
              Evident
            </span>
          </div>

          <nav className="flex items-center space-x-1">
            <Link
              href="/dashboard"
              className="px-3 py-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-900/60 text-sm font-medium transition-colors"
            >
              Dashboard
            </Link>
            <Link
              href="/settings"
              className="px-3 py-2 rounded-lg bg-slate-800 text-slate-100 text-sm font-medium transition-colors"
            >
              Settings
            </Link>
            <Link
              href="/privacy"
              className="px-3 py-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-900/60 text-sm font-medium transition-colors"
            >
              Privacy
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white">Account Settings</h1>
            <p className="text-slate-400 text-sm mt-1">
              Configure your personal profile and global verification settings.
            </p>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center h-[50vh] space-y-4">
              <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-violet-500"></div>
              <p className="text-slate-400 text-sm">Loading settings profile...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="p-4 bg-red-950/30 border border-red-800/50 rounded-xl text-red-200 text-sm flex items-center space-x-2">
                  <span>⚠️</span>
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="p-4 bg-emerald-950/30 border border-emerald-800/50 rounded-xl text-emerald-200 text-sm flex items-center space-x-2 animate-bounce">
                  <span>✨</span>
                  <span>Settings updated successfully!</span>
                </div>
              )}

              {/* Card 1: Profile Info */}
              <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-6 shadow-xl space-y-4">
                <h2 className="text-lg font-bold text-white border-b border-slate-800/80 pb-2">
                  Profile Identity
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                      Email Address
                    </label>
                    <input
                      type="text"
                      disabled
                      value={profile?.email || ''}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-slate-500 text-sm cursor-not-allowed"
                    />
                    <span className="text-[10px] text-slate-500">
                      Email addresses are verified and cannot be changed.
                    </span>
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="displayName"
                      className="text-xs font-semibold text-slate-400 uppercase tracking-wider block"
                    >
                      Display Name
                    </label>
                    <input
                      id="displayName"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g. Jane Doe"
                      className="w-full bg-slate-950 border border-slate-800/85 focus:border-violet-500 rounded-xl px-4 py-2.5 text-slate-200 text-sm focus:outline-none transition-colors"
                    />
                  </div>

                  <div className="space-y-2 md:col-span-2">
                    <label
                      htmlFor="avatarUrl"
                      className="text-xs font-semibold text-slate-400 uppercase tracking-wider block"
                    >
                      Avatar Image URL
                    </label>
                    <input
                      id="avatarUrl"
                      type="url"
                      value={avatarUrl}
                      onChange={(e) => setAvatarUrl(e.target.value)}
                      placeholder="https://api.dicebear.com/..."
                      className="w-full bg-slate-950 border border-slate-800/85 focus:border-violet-500 rounded-xl px-4 py-2.5 text-slate-200 text-sm focus:outline-none transition-colors"
                    />
                  </div>
                </div>
              </div>

              {/* Card 2: Application Preferences */}
              <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-6 shadow-xl space-y-4">
                <h2 className="text-lg font-bold text-white border-b border-slate-800/80 pb-2">
                  Preferences
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label
                      htmlFor="theme"
                      className="text-xs font-semibold text-slate-400 uppercase tracking-wider block"
                    >
                      Interface Theme
                    </label>
                    <select
                      id="theme"
                      value={theme}
                      onChange={(e) => setTheme(e.target.value as Theme)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-slate-200 text-sm focus:outline-none focus:border-violet-500 transition-colors"
                    >
                      <option value={Theme.SYSTEM}>System Default</option>
                      <option value={Theme.LIGHT}>Light</option>
                      <option value={Theme.DARK}>Dark</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="language"
                      className="text-xs font-semibold text-slate-400 uppercase tracking-wider block"
                    >
                      Preferred Language
                    </label>
                    <select
                      id="language"
                      value={language}
                      onChange={(e) => setLanguage(e.target.value as Language)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-slate-200 text-sm focus:outline-none focus:border-violet-500 transition-colors"
                    >
                      <option value={Language.EN}>English (US)</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="aiProvider"
                      className="text-xs font-semibold text-slate-400 uppercase tracking-wider block"
                    >
                      Default AI Provider
                    </label>
                    <select
                      id="aiProvider"
                      value={defaultAIProvider}
                      onChange={(e) => setDefaultAIProvider(e.target.value as AIProvider)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-slate-200 text-sm focus:outline-none focus:border-violet-500 transition-colors"
                    >
                      <option value={AIProvider.OPENAI}>OpenAI GPT-4</option>
                      <option value={AIProvider.GEMINI}>Google Gemini 1.5</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="timezone"
                      className="text-xs font-semibold text-slate-400 uppercase tracking-wider block"
                    >
                      Time Zone
                    </label>
                    <select
                      id="timezone"
                      value={timeZone}
                      onChange={(e) => setTimeZone(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-slate-200 text-sm focus:outline-none focus:border-violet-500 transition-colors"
                    >
                      <option value="UTC">UTC (GMT+0)</option>
                      <option value="Asia/Kolkata">Kolkata (GMT+5:30)</option>
                      <option value="America/New_York">New York (GMT-5)</option>
                      <option value="Europe/London">London (GMT+0)</option>
                      <option value="Asia/Tokyo">Tokyo (GMT+9)</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2 flex items-center justify-between p-4 bg-slate-950/40 border border-slate-800 rounded-xl">
                    <div className="space-y-0.5">
                      <label
                        htmlFor="notifications"
                        className="text-sm font-semibold text-slate-200 block cursor-pointer"
                      >
                        System Notifications
                      </label>
                      <span className="text-[10px] text-slate-500">
                        Send alerts when background claim reports are ready.
                      </span>
                    </div>
                    <input
                      id="notifications"
                      type="checkbox"
                      checked={notificationsEnabled}
                      onChange={(e) => setNotificationsEnabled(e.target.checked)}
                      className="w-5 h-5 accent-violet-600 rounded bg-slate-950 border-slate-800 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-end gap-3">
                <Link
                  href="/dashboard"
                  className="px-5 py-2.5 bg-slate-900 border border-slate-800 hover:bg-slate-850 hover:border-slate-700 text-slate-400 font-medium rounded-xl text-sm transition-colors"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-50 text-white font-semibold rounded-xl text-sm transition-all shadow-lg shadow-violet-600/25 flex items-center justify-center space-x-2"
                >
                  {saving ? (
                    <>
                      <span className="animate-spin rounded-full h-4 w-4 border-2 border-t-transparent border-white"></span>
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save Preferences</span>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
