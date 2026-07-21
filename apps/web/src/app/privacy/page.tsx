'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

import { api } from '../../lib/api';

export default function Privacy() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Form states
  const [saveRecordings, setSaveRecordings] = useState(false);
  const [saveTranscripts, setSaveTranscripts] = useState(true);
  const [analyticsConsent, setAnalyticsConsent] = useState(false);
  const [retentionDays, setRetentionDays] = useState(30);

  useEffect(() => {
    api
      .getPrivacy()
      .then((res) => {
        if (res.success) {
          setSaveRecordings(res.data.saveRecordings);
          setSaveTranscripts(res.data.saveTranscripts);
          setAnalyticsConsent(res.data.analyticsConsent);
          setRetentionDays(res.data.retentionDays);
        } else {
          setError('Failed to retrieve privacy configuration');
        }
      })
      .catch((err: Error) => {
        setError(err.message || 'An error occurred while loading privacy profile');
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
      const res = await api.updatePrivacy({
        saveRecordings,
        saveTranscripts,
        analyticsConsent,
        retentionDays,
      });

      if (res.success) {
        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);
      } else {
        setError('Failed to update privacy profile.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save privacy profile.';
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
              className="px-3 py-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-900/60 text-sm font-medium transition-colors"
            >
              Settings
            </Link>
            <Link
              href="/privacy"
              className="px-3 py-2 rounded-lg bg-slate-800 text-slate-100 text-sm font-medium transition-colors"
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
            <h1 className="text-3xl font-extrabold tracking-tight text-white">Privacy Controls</h1>
            <p className="text-slate-400 text-sm mt-1">
              Configure user data retention, voice recording preferences, and compliance consent.
            </p>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center h-[50vh] space-y-4">
              <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-violet-500"></div>
              <p className="text-slate-400 text-sm">Loading privacy configurations...</p>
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
                  <span>Privacy profile saved successfully!</span>
                </div>
              )}

              <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-6 shadow-xl space-y-6">
                <h2 className="text-lg font-bold text-white border-b border-slate-800/80 pb-2">
                  Consent & Recordings
                </h2>

                {/* Switch 1: Save Recordings */}
                <div className="flex items-center justify-between p-4 bg-slate-950/40 border border-slate-800 rounded-xl">
                  <div className="space-y-0.5">
                    <label
                      htmlFor="saveRecordings"
                      className="text-sm font-semibold text-slate-200 block cursor-pointer"
                    >
                      Store Audio Recordings
                    </label>
                    <span className="text-[10px] text-slate-500 max-w-md block">
                      Save conversation audio files on Object Storage to enable replay. Leaving this
                      disabled performs reasoning in-memory without saving audio files.
                    </span>
                  </div>
                  <input
                    id="saveRecordings"
                    type="checkbox"
                    checked={saveRecordings}
                    onChange={(e) => setSaveRecordings(e.target.checked)}
                    className="w-5 h-5 accent-violet-600 rounded bg-slate-950 border-slate-800 cursor-pointer"
                  />
                </div>

                {/* Switch 2: Save Transcripts */}
                <div className="flex items-center justify-between p-4 bg-slate-950/40 border border-slate-800 rounded-xl">
                  <div className="space-y-0.5">
                    <label
                      htmlFor="saveTranscripts"
                      className="text-sm font-semibold text-slate-200 block cursor-pointer"
                    >
                      Store Verifiable Transcripts
                    </label>
                    <span className="text-[10px] text-slate-500 max-w-md block">
                      Retain generated text transcripts of claims inside PostgreSQL. If disabled,
                      transcripts are deleted instantly once the session finishes.
                    </span>
                  </div>
                  <input
                    id="saveTranscripts"
                    type="checkbox"
                    checked={saveTranscripts}
                    onChange={(e) => setSaveTranscripts(e.target.checked)}
                    className="w-5 h-5 accent-violet-600 rounded bg-slate-950 border-slate-800 cursor-pointer"
                  />
                </div>

                {/* Switch 3: Analytics */}
                <div className="flex items-center justify-between p-4 bg-slate-950/40 border border-slate-800 rounded-xl">
                  <div className="space-y-0.5">
                    <label
                      htmlFor="analyticsConsent"
                      className="text-sm font-semibold text-slate-200 block cursor-pointer"
                    >
                      Anonymous Telemetry
                    </label>
                    <span className="text-[10px] text-slate-500 max-w-md block">
                      Allow sending anonymous diagnostics and model processing durations to help
                      optimize AI Gateway routing latency.
                    </span>
                  </div>
                  <input
                    id="analyticsConsent"
                    type="checkbox"
                    checked={analyticsConsent}
                    onChange={(e) => setAnalyticsConsent(e.target.checked)}
                    className="w-5 h-5 accent-violet-600 rounded bg-slate-950 border-slate-800 cursor-pointer"
                  />
                </div>

                {/* Number Input: Data Retention */}
                <div className="space-y-2 p-4 bg-slate-950/40 border border-slate-800 rounded-xl">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-0.5">
                      <label
                        htmlFor="retentionDays"
                        className="text-sm font-semibold text-slate-200 block cursor-pointer"
                      >
                        Data Retention Period (Days)
                      </label>
                      <span className="text-[10px] text-slate-500 max-w-md block">
                        The Privacy Engine will automatically purge recordings and session histories
                        older than this threshold. (Max: 3650 days / 10 years).
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input
                        id="retentionDays"
                        type="number"
                        min="1"
                        max="3650"
                        value={retentionDays}
                        onChange={(e) => setRetentionDays(parseInt(e.target.value) || 30)}
                        className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-center text-slate-200 text-sm w-24 focus:outline-none focus:border-violet-500"
                      />
                      <span className="text-xs text-slate-400">days</span>
                    </div>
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
                      <span>Saving Profile...</span>
                    </>
                  ) : (
                    <span>Save Privacy Settings</span>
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
