'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ClaimWithVerificationDto } from '@evident/shared';

import { button, h2, input, Notice, panel } from '../../../components/ui';
import { api } from '../../../lib/api';
import { errorText } from '../../../lib/errors';

/** The parts of the Web Speech API used here; TypeScript's DOM types lack it. */
interface SpeechResultEvent {
  resultIndex: number;
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
}
interface Recognizer {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: SpeechResultEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getRecognizer(): (new () => Recognizer) | undefined {
  const w = window as unknown as Record<string, (new () => Recognizer) | undefined>;
  return w['SpeechRecognition'] ?? w['webkitSpeechRecognition'];
}

/** Send speech for checking after this many words, or after a pause. */
const FLUSH_WORDS = 30;
const FLUSH_PAUSE_MS = 3500;

const MIC_ERRORS: Record<string, string> = {
  'not-allowed': 'Microphone access was blocked. Allow it in your browser and try again.',
  'audio-capture': 'No microphone was found.',
  network: 'The browser could not reach its speech recognition service.',
};

interface LivePanelProps {
  sessionId: string;
  /** Called with the claims newly checked in each stretch of speech. */
  onClaims: (claims: ClaimWithVerificationDto[]) => void;
  /** Called once everything said so far has been checked. */
  onEnd: () => Promise<void>;
}

export default function LivePanel({ sessionId, onClaims, onEnd }: LivePanelProps) {
  const [micSupported, setMicSupported] = useState(true);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [heard, setHeard] = useState<string[]>([]);
  const [pending, setPending] = useState(0);
  const [typed, setTyped] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [ending, setEnding] = useState(false);

  const recognizer = useRef<Recognizer | null>(null);
  const buffer = useRef('');
  const pauseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Segments are sent one after another so the transcript stays in order
  const queue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => setMicSupported(Boolean(getRecognizer())), []);

  const send = useCallback(
    (text: string) => {
      setHeard((prev) => [...prev, text]);
      setPending((n) => n + 1);
      queue.current = queue.current.then(async () => {
        try {
          const res = await api.sendLiveSegment(sessionId, text);
          setError(null);
          onClaims(res.data);
        } catch (err: unknown) {
          setError(errorText(err, 'The last statement could not be checked.'));
        } finally {
          setPending((n) => n - 1);
        }
      });
    },
    [sessionId, onClaims],
  );

  const flush = useCallback(() => {
    if (pauseTimer.current) clearTimeout(pauseTimer.current);
    pauseTimer.current = null;
    const text = buffer.current.trim();
    buffer.current = '';
    if (text) send(text);
  }, [send]);

  const stop = useCallback(() => {
    const active = recognizer.current;
    recognizer.current = null; // tells onend not to restart
    active?.stop();
    setListening(false);
    setInterim('');
    flush();
  }, [flush]);

  // Release the microphone when leaving the page
  useEffect(
    () => () => {
      const active = recognizer.current;
      recognizer.current = null;
      active?.stop();
      if (pauseTimer.current) clearTimeout(pauseTimer.current);
    },
    [],
  );

  const start = () => {
    const Recognition = getRecognizer();
    if (!Recognition) return;
    setError(null);

    const rec = new Recognition();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';
    rec.onresult = (e) => {
      let partial = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i];
        const words = result?.[0]?.transcript ?? '';
        if (result?.isFinal) buffer.current += ` ${words.trim()}`;
        else partial += words;
      }
      setInterim(`${buffer.current} ${partial}`.trim());

      if (buffer.current.trim().split(/\s+/).length >= FLUSH_WORDS) {
        flush();
        setInterim(partial);
        return;
      }
      if (pauseTimer.current) clearTimeout(pauseTimer.current);
      pauseTimer.current = setTimeout(() => {
        flush();
        setInterim('');
      }, FLUSH_PAUSE_MS);
    };
    rec.onerror = ({ error: code }) => {
      if (code === 'no-speech' || code === 'aborted') return;
      setError(MIC_ERRORS[code] ?? `Speech recognition failed (${code}).`);
      stop();
    };
    // Browsers end recognition after a silence; keep going until stopped
    rec.onend = () => {
      if (recognizer.current === rec) rec.start();
    };

    recognizer.current = rec;
    rec.start();
    setListening(true);
  };

  const handleEnd = async () => {
    setEnding(true);
    stop();
    await queue.current; // the last words still count
    await onEnd();
    setEnding(false);
  };

  const handleTyped = (e: React.FormEvent) => {
    e.preventDefault();
    const text = typed.trim();
    if (!text) return;
    send(text);
    setTyped('');
  };

  return (
    <section aria-labelledby="live-heading" className={`${panel} space-y-5`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="live-heading" className={`${h2} flex items-center gap-2.5`}>
          {listening && (
            <span className="h-2.5 w-2.5 rounded-full bg-danger animate-pulse" aria-hidden />
          )}
          Live fact-check
        </h2>
        <div className="flex flex-wrap gap-2">
          {micSupported && (
            <button
              type="button"
              onClick={listening ? stop : start}
              disabled={ending}
              className={listening ? button.danger : button.primary}
            >
              {listening ? 'Stop listening' : 'Start listening'}
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleEnd()}
            disabled={ending}
            className={button.secondary}
          >
            {ending ? 'Finishing…' : 'End session'}
          </button>
        </div>
      </div>

      {error && <Notice tone="error">{error}</Notice>}

      <div
        className="min-h-32 max-h-72 overflow-y-auto bg-page rounded-lg px-5 py-4 text-lg leading-relaxed space-y-1"
        data-testid="live-captions"
      >
        {heard.map((line, i) => (
          <p key={i}>{line}</p>
        ))}
        {interim && <p className="text-muted">{interim}</p>}
        {heard.length === 0 && !interim && (
          <p className="text-muted">
            {listening ? 'Listening…' : 'What is said will appear here as it is checked.'}
          </p>
        )}
      </div>

      <form onSubmit={handleTyped} className="flex flex-col sm:flex-row gap-2">
        <label htmlFor="live-text" className="sr-only">
          Type a statement to check
        </label>
        <input
          id="live-text"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          maxLength={5000}
          placeholder="Or type a statement to check…"
          className={input}
        />
        <button type="submit" disabled={!typed.trim()} className={button.secondary}>
          Check
        </button>
      </form>

      <p className="text-sm text-muted" aria-live="polite">
        {pending > 0
          ? `Checking ${pending} statement${pending === 1 ? '' : 's'}…`
          : micSupported
            ? 'Speech is turned into text by your browser. Chrome and Edge use an online service for this.'
            : 'This browser has no speech recognition. Type statements above, or use Chrome or Edge.'}
      </p>
    </section>
  );
}
