import { ClaimWithVerificationDto } from '@evident/shared';

export interface Segment {
  text: string;
  /** The claim made in this stretch of text, if any. */
  claim?: ClaimWithVerificationDto;
}

interface Range {
  start: number;
  end: number;
}

/** Comparing every sentence with every claim is too slow beyond this. */
const MAX_FUZZY_CHARS = 200_000;
/** Share of words a reworded claim must have in common with its sentence. */
const MIN_OVERLAP = 0.6;

const words = (text: string) => new Set(text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []);

function overlap(a: Set<string>, b: Set<string>): number {
  let shared = 0;
  for (const word of a) if (b.has(word)) shared += 1;
  return (2 * shared) / (a.size + b.size || 1);
}

function findVerbatim(text: string, claim: string): Range | null {
  const parts = claim.match(/[\p{L}\p{N}]+/gu);
  if (!parts) return null;
  // Same words in the same order, whatever is between them
  const match = new RegExp(parts.join('[^\\p{L}\\p{N}]+'), 'iu').exec(text);
  return match && { start: match.index, end: match.index + match[0].length };
}

/**
 * Split a text so that each claim found in it can be marked. The AI may have
 * reworded a claim; then the most similar sentence is taken, or none.
 */
export function locateClaims(text: string, claims: ClaimWithVerificationDto[]): Segment[] {
  const found: (Range & { claim: ClaimWithVerificationDto })[] = [];
  const isFree = (r: Range) => found.every((f) => r.end <= f.start || r.start >= f.end);
  const reworded: ClaimWithVerificationDto[] = [];

  for (const claim of claims) {
    const range = findVerbatim(text, claim.text);
    if (range && isFree(range)) found.push({ ...range, claim });
    else if (!range) reworded.push(claim);
  }

  if (reworded.length > 0 && text.length <= MAX_FUZZY_CHARS) {
    const sentences = [...text.matchAll(/[^\s.!?][^.!?\n]*/g)].map((m) => ({
      start: m.index,
      end: m.index + m[0].trimEnd().length,
      words: words(m[0]),
    }));
    for (const claim of reworded) {
      const target = words(claim.text);
      let best: Range | null = null;
      let bestScore = MIN_OVERLAP;
      for (const sentence of sentences) {
        const score = overlap(target, sentence.words);
        if (score >= bestScore && isFree(sentence)) {
          best = sentence;
          bestScore = score;
        }
      }
      if (best) found.push({ start: best.start, end: best.end, claim });
    }
  }

  const segments: Segment[] = [];
  let position = 0;
  for (const { start, end, claim } of found.sort((a, b) => a.start - b.start)) {
    if (start > position) segments.push({ text: text.slice(position, start) });
    segments.push({ text: text.slice(start, end), claim });
    position = end;
  }
  if (position < text.length) segments.push({ text: text.slice(position) });
  return segments;
}
