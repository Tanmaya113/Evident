import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { EvidenceItem } from './interfaces/ai-provider.interface';

const API_URL = 'https://en.wikipedia.org/w/api.php';
const TIMEOUT_MS = 8_000;
const MAX_SOURCES = 3;
const RETRY_WAIT_MS = 1_500;
/** After being rate limited, how long to do without full pages. */
const COOLDOWN_MS = 30_000;
const CACHE_SIZE = 200;
const MAX_SNIPPET_CHARS = 700;

/** Words that carry no search value; Wikipedia requires every term to match. */
const STOPWORDS = new Set(
  (
    'a an the of in on at to for from by with and or but not no as is are was were be been being ' +
    'has have had do does did will would can could should may might must it its this that these ' +
    'those there their they them he she his her we our you your i my than then so if about into ' +
    'over only just also very more most every all any some who which what when where how why said ' +
    'says according'
  ).split(' '),
);

export interface EvidenceLookup {
  sources: EvidenceItem[];
  /** True when the lookup broke, as opposed to finding nothing. */
  failed: boolean;
}

interface SearchHit {
  pageid: number;
  title: string;
  snippet?: string;
}

interface SearchResponse {
  query?: { search?: SearchHit[] };
}

interface ExtractResponse {
  query?: {
    pages?: Record<
      string,
      { title: string; extract?: string; fullurl?: string }
    >;
  };
}

/** Search excerpts arrive as HTML with highlighted matches. */
function plainText(html: string): string {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

/** Lower-cased content words of a text, used for search and passage scoring. */
export function keywords(text: string): string[] {
  const words = text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  return [...new Set(words)].filter(
    (w) => !STOPWORDS.has(w) && (w.length > 1 || /\d/.test(w)),
  );
}

/**
 * Pick the run of consecutive sentences that shares the most keywords with the
 * claim. Returns null when the page never mentions anything relevant.
 */
export function bestPassage(text: string, terms: string[]): string | null {
  const sentences = text
    .replace(/^=+.*=+$/gm, ' ')
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 20);

  let best: { score: number; text: string } = { score: 0, text: '' };
  for (let i = 0; i < sentences.length; i++) {
    const passage = sentences.slice(i, i + 3).join(' ');
    const words = new Set(keywords(passage));
    const score = terms.filter((t) => words.has(t)).length;
    if (score > best.score) best = { score, text: passage };
  }

  // One shared word is a coincidence unless the claim only has one or two
  const needed = Math.min(2, terms.length);
  if (best.score < needed || needed === 0) return null;
  return best.text.length > MAX_SNIPPET_CHARS
    ? `${best.text.slice(0, MAX_SNIPPET_CHARS).trimEnd()}…`
    : best.text;
}

/**
 * EvidenceSearchService — retrieves real source passages for a claim.
 *
 * Citations shown to users come from here, never from a language model, so
 * every URL points to a page that was actually fetched. A failed lookup
 * yields no evidence rather than failing the verification.
 */
@Injectable()
export class EvidenceSearchService {
  private readonly logger = new Logger(EvidenceSearchService.name);
  private readonly enabled: boolean;
  private readonly userAgent: string;
  /** Recent responses; claims in one session often lead to the same pages. */
  private readonly cache = new Map<string, unknown>();
  /** Wikipedia asks clients to send one request at a time. */
  private queue: Promise<unknown> = Promise.resolve();
  private pausedUntil = 0;

  constructor(config: ConfigService) {
    this.userAgent =
      config.get<string>('EVIDENCE_USER_AGENT') || 'EvidentFactCheck/1.0';
    this.enabled = config.get<string>('EVIDENCE_SEARCH_ENABLED') !== 'false';
  }

  async search(claim: string): Promise<EvidenceLookup> {
    const terms = keywords(claim).slice(0, 12);
    if (!this.enabled || terms.length === 0) {
      return { sources: [], failed: false };
    }

    try {
      let pages = await this.findPages(terms.join(' '));
      if (pages.length < 2 && terms.length > 1) {
        // Nothing has every word: accept pages matching some of them
        const broader = await this.findPages(terms.join(' OR '));
        const known = new Set(pages.map((p) => p.pageid));
        pages = [...pages, ...broader.filter((p) => !known.has(p.pageid))];
      }

      const results = await Promise.all(
        pages.slice(0, MAX_SOURCES).map((p) => this.readPage(p, terms)),
      );
      return {
        sources: results.filter((r): r is EvidenceItem => r !== null),
        failed: false,
      };
    } catch (err) {
      this.warn('search', err);
      return { sources: [], failed: true };
    }
  }

  private async findPages(srsearch: string): Promise<SearchHit[]> {
    const data = await this.request<SearchResponse>({
      list: 'search',
      srsearch: srsearch.slice(0, 300),
      srlimit: String(MAX_SOURCES),
    });
    return data.query?.search ?? [];
  }

  /**
   * Best passage of the full page. When the page cannot be read, the excerpt
   * from the search result is used, which is real text of the same page.
   */
  private async readPage(
    hit: SearchHit,
    terms: string[],
  ): Promise<EvidenceItem | null> {
    let text = plainText(hit.snippet ?? '');
    let url = `https://en.wikipedia.org/?curid=${hit.pageid}`;

    if (Date.now() >= this.pausedUntil) {
      try {
        const data = await this.request<ExtractResponse>({
          prop: 'extracts|info',
          explaintext: '1',
          inprop: 'url',
          pageids: String(hit.pageid),
        });
        const page = data.query?.pages?.[String(hit.pageid)];
        text = page?.extract || text;
        url = page?.fullurl || url;
      } catch (err) {
        this.warn(`page "${hit.title}"`, err);
      }
    }

    const snippet = bestPassage(text, terms);
    if (!snippet) return null;
    return { title: hit.title, url, publisher: 'Wikipedia', snippet };
  }

  private request<T>(params: Record<string, string>): Promise<T> {
    const query = new URLSearchParams({
      action: 'query',
      format: 'json',
      ...params,
    }).toString();
    const result = this.queue.then(async () => {
      if (!this.cache.has(query)) {
        this.cache.set(query, await this.fetchJson(query));
        if (this.cache.size > CACHE_SIZE) {
          const [oldest] = this.cache.keys();
          this.cache.delete(oldest!);
        }
      }
      return this.cache.get(query) as T;
    });
    this.queue = result.catch(() => undefined);
    return result;
  }

  private async fetchJson(query: string): Promise<unknown> {
    for (let attempt = 1; ; attempt++) {
      const res = await fetch(`${API_URL}?${query}`, {
        headers: { 'User-Agent': this.userAgent },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (res.ok) return res.json();
      if (res.status === 429) this.pausedUntil = Date.now() + COOLDOWN_MS;
      if (res.status !== 429 || attempt > 1) {
        throw new Error(`Wikipedia responded ${res.status}`);
      }
      await new Promise((resolve) => setTimeout(resolve, RETRY_WAIT_MS));
    }
  }

  private warn(what: string, err: unknown): void {
    this.logger.warn(
      `Evidence ${what} failed: ${err instanceof Error ? err.message : String(err)}`,
    );
  }
}
