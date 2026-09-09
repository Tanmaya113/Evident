'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SessionType } from '@evident/shared';

import { api } from '../../../lib/api';

interface SessionTypeOption {
  type: SessionType;
  label: string;
  icon: string;
  description: string;
}

/** Session types whose backend pipeline is not implemented yet. */
const COMING_SOON_TYPES: SessionType[] = [SessionType.LIVE];

const SESSION_TYPES: SessionTypeOption[] = [
  {
    type: SessionType.LIVE,
    label: 'Live',
    icon: '🎤',
    description: 'Analyse claims in real-time during a live event or broadcast.',
  },
  {
    type: SessionType.VIDEO,
    label: 'Video',
    icon: '🎥',
    description: 'Upload a recorded video and extract claims for verification.',
  },
  {
    type: SessionType.PODCAST,
    label: 'Podcast',
    icon: '🎙',
    description: 'Process a podcast episode for fact-checking.',
  },
  {
    type: SessionType.TRANSCRIPT,
    label: 'Transcript',
    icon: '📄',
    description: 'Paste or upload a text transcript for claim analysis.',
  },
];

export default function NewSessionPage() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedType, setSelectedType] = useState<SessionType | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = title.trim().length > 0 && selectedType !== null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || !selectedType) return;

    setSubmitting(true);
    setError(null);

    try {
      const res = await api.createSession({
        title: title.trim(),
        description: description.trim() || undefined,
        sessionType: selectedType,
      });

      if (res.success) {
        router.push(`/sessions/${res.data.id}`);
      } else {
        setError('Unexpected error. Please try again.');
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to create session.';
      setError(message);
    } finally {
      setSubmitting(false);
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
              href="/sessions"
              className="px-3 py-2 rounded-lg bg-slate-800 text-slate-100 text-sm font-medium transition-colors"
            >
              Sessions
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-10">
        <div className="space-y-8">
          {/* Page title */}
          <div className="space-y-1">
            <div className="flex items-center space-x-2 text-slate-500 text-sm mb-4">
              <Link href="/sessions" className="hover:text-slate-300 transition-colors">
                Sessions
              </Link>
              <span>/</span>
              <span className="text-slate-300">New Session</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white">Create Session</h1>
            <p className="text-slate-400">
              Choose a session type and give it a name to get started.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Session Type Selector */}
            <fieldset className="space-y-3">
              <legend className="text-sm font-semibold text-slate-300 uppercase tracking-wider">
                Session Type <span className="text-red-400">*</span>
              </legend>
              <div className="grid grid-cols-2 gap-3">
                {SESSION_TYPES.map((opt) => {
                  const isComingSoon = COMING_SOON_TYPES.includes(opt.type);
                  return (
                    <button
                      key={opt.type}
                      type="button"
                      disabled={isComingSoon}
                      onClick={() => {
                        if (!isComingSoon) setSelectedType(opt.type);
                      }}
                      className={`p-4 rounded-2xl border text-left transition-all group relative ${
                        isComingSoon
                          ? 'border-slate-800 bg-slate-900/50 opacity-60 cursor-not-allowed'
                          : selectedType === opt.type
                            ? 'border-violet-500 bg-violet-600/10 shadow-lg shadow-violet-500/10'
                            : 'border-slate-700/80 bg-slate-900 hover:border-slate-600 hover:bg-slate-800/60'
                      }`}
                    >
                      {isComingSoon ? (
                        <span className="absolute top-3 right-3 rounded-full bg-slate-800 border border-slate-700 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Coming soon
                        </span>
                      ) : (
                        selectedType === opt.type && (
                          <span className="absolute top-3 right-3 text-xs text-violet-400">✓</span>
                        )
                      )}
                      <div className="text-2xl mb-2 grayscale">{opt.icon}</div>
                      <p
                        className={`text-sm font-semibold mb-1 ${
                          isComingSoon
                            ? 'text-slate-500'
                            : selectedType === opt.type
                              ? 'text-violet-200'
                              : 'text-slate-200'
                        }`}
                      >
                        {opt.label}
                      </p>
                      <p
                        className={`text-xs leading-relaxed ${
                          isComingSoon
                            ? 'text-slate-600'
                            : 'text-slate-500 group-hover:text-slate-400 transition-colors'
                        }`}
                      >
                        {opt.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* Title */}
            <div className="space-y-2">
              <label
                htmlFor="session-title"
                className="block text-sm font-semibold text-slate-300 uppercase tracking-wider"
              >
                Title <span className="text-red-400">*</span>
              </label>
              <input
                id="session-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={255}
                placeholder="e.g. Presidential Debate 2026 Analysis"
                className="w-full bg-slate-900 border border-slate-700 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 rounded-xl px-4 py-3 text-sm text-slate-100 placeholder:text-slate-600 outline-none transition-all"
                required
              />
              <p className="text-xs text-slate-600 text-right">{title.length}/255</p>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <label
                htmlFor="session-description"
                className="block text-sm font-semibold text-slate-300 uppercase tracking-wider"
              >
                Description{' '}
                <span className="text-slate-600 font-normal normal-case">(optional)</span>
              </label>
              <textarea
                id="session-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={1000}
                rows={3}
                placeholder="Add any notes or context about this session…"
                className="w-full bg-slate-900 border border-slate-700 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 rounded-xl px-4 py-3 text-sm text-slate-100 placeholder:text-slate-600 outline-none transition-all resize-none"
              />
              <p className="text-xs text-slate-600 text-right">{description.length}/1000</p>
            </div>

            {/* Error */}
            {error && (
              <div className="p-4 bg-red-950/40 border border-red-800/50 rounded-xl text-sm text-red-300">
                ⚠️ {error}
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-between pt-2">
              <Link
                href="/sessions"
                className="px-5 py-2.5 border border-slate-700 text-slate-400 hover:text-slate-200 hover:border-slate-600 rounded-xl text-sm font-medium transition-all"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={!canSubmit || submitting}
                className="px-6 py-2.5 bg-violet-600 hover:bg-violet-500 disabled:bg-slate-700 disabled:text-slate-500 disabled:cursor-not-allowed text-white font-semibold rounded-xl text-sm transition-all shadow-lg shadow-violet-500/20"
              >
                {submitting ? 'Creating…' : 'Create Session'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
