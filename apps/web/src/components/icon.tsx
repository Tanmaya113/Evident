import React from 'react';

/** Line icons on a 24 grid, one stroke weight. */
const PATHS = {
  checks: 'M2 13l4.5 4.5L15 8M11 15.5l2 2L22 8',
  check: 'M4.5 12.5l5 5L19.5 7',
  half: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 3.5v17M12 8h7M12 12h8.5M12 16h7',
  warning: 'M12 4L2.5 20h19L12 4zM12 10v4.5M12 17.2v.1',
  cross: 'M6 6l12 12M18 6L6 18',
  question: 'M8.5 9a3.5 3.5 0 1 1 5 3.2c-1 .5-1.5 1.2-1.5 2.3M12 18.2v.1',
  text: 'M6 3h8l4 4v14H6zM9 11h6M9 15h6',
  mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21',
  audio: 'M4 15v-3a8 8 0 0 1 16 0v3M4 14h3v6H4zM17 14h3v6h-3z',
  video: 'M3 6h12v12H3zM15 10.5l6-3.5v10l-6-3.5',
  back: 'M14.5 5.5L8 12l6.5 6.5',
} as const;

export type IconName = keyof typeof PATHS;

export default function Icon({
  name,
  className = 'h-4 w-4',
}: {
  name: IconName;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={`flex-shrink-0 ${className}`}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
