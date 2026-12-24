import { ClaimWithVerificationDto } from '@evident/shared';
import { describe, expect, it } from 'vitest';

import { locateClaims } from './locate-claims';

const claim = (text: string) => ({ id: text, text }) as ClaimWithVerificationDto;
const marked = (text: string, ...claims: string[]) =>
  locateClaims(text, claims.map(claim))
    .filter((s) => s.claim)
    .map((s) => s.text);

describe('locateClaims', () => {
  const text = 'Hello! The Earth  is\nflat. I like it. In 1969, two people walked on the Moon.';

  it('never changes the text', () => {
    const segments = locateClaims(text, [claim('the earth is flat.'), claim('I like it')]);
    expect(segments.map((s) => s.text).join('')).toBe(text);
  });

  it('ignores case, spacing and punctuation', () => {
    expect(marked(text, 'The earth is flat.')).toEqual(['The Earth  is\nflat']);
  });

  it('finds a reworded claim by its words, and leaves out unrelated ones', () => {
    expect(marked(text, 'Two people walked on the Moon in 1969')).toEqual([
      'In 1969, two people walked on the Moon',
    ]);
    expect(marked(text, 'Bananas are blue')).toEqual([]);
  });

  it('does not mark overlapping claims twice', () => {
    expect(marked(text, 'The Earth is flat', 'Earth is flat')).toHaveLength(1);
  });

  it('treats special characters in claims as text', () => {
    expect(marked('It costs $5 (or more).', 'costs $5 (or more)')).toEqual(['costs $5 (or more']);
    expect(marked(text, '...')).toEqual([]);
  });
});
