import React from 'react';

/** Class names and small pieces shared by the pages, so they stay alike. */

const BUTTON =
  'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors active:translate-y-px disabled:opacity-50 disabled:pointer-events-none';

export const button = {
  primary: `${BUTTON} bg-pen-solid hover:bg-pen-hover text-white`,
  secondary: `${BUTTON} border border-edge hover:border-ink hover:bg-field`,
  danger: `${BUTTON} border border-danger/50 text-danger hover:border-danger hover:bg-mark-false/40`,
};

export const input =
  'w-full bg-page border border-edge hover:border-ink focus:border-pen rounded-lg px-3.5 py-2.5 text-base placeholder:text-muted transition-colors';

export const label = 'block text-sm font-semibold';

/** Page title and section title. */
export const h1 = 'text-3xl font-bold tracking-tight text-balance';
export const h2 = 'text-xl font-bold tracking-tight';

export const panel = 'bg-field rounded-xl p-5 sm:p-6';

const TONES = {
  error: 'bg-mark-false/50',
  warning: 'bg-mark-partly/40',
  success: 'bg-mark-true/50',
};

export function Notice({
  tone,
  children,
}: {
  tone: keyof typeof TONES;
  children: React.ReactNode;
}) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-lg text-sm leading-relaxed ${TONES[tone]}`}
    >
      {children}
    </div>
  );
}

/** Placeholder lines in the shape of the content that is coming. */
export function Loading({ text }: { text: string }) {
  return (
    <div role="status" className="py-4 space-y-5">
      <span className="sr-only">{text}</span>
      {['w-3/4', 'w-1/2', 'w-2/3', 'w-2/5'].map((width) => (
        <div key={width} className={`h-5 rounded bg-field animate-pulse ${width}`} />
      ))}
    </div>
  );
}

/** The name, struck with the pen. `inverted` is for the blue opening. */
export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className="inline-flex items-baseline gap-2">
      <span
        className={`rounded px-2 py-0.5 text-lg font-extrabold tracking-tight ${
          inverted ? 'bg-white text-[#2340d9]' : 'bg-pen-solid text-white'
        }`}
      >
        Evident
      </span>
      <span
        className={`max-sm:hidden text-sm font-semibold ${inverted ? 'text-white' : 'text-muted'}`}
      >
        v2
      </span>
    </span>
  );
}

/** Offer some text as a file download. */
export function downloadJson(filename: string, data: unknown): void {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
