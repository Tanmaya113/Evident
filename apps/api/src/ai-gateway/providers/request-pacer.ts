const MINUTE_MS = 60_000;

/**
 * A `fetch` that stays under a provider's requests-per-minute limit: requests
 * over it wait for their turn instead of failing. When the provider asks for a
 * short pause, everyone waits; when it asks for a long one (the daily limit),
 * requests fail at once rather than hang.
 */
export class RequestPacer {
  private sent: number[] = [];
  private pausedUntil = 0;
  private limitReply = '';

  constructor(private readonly perMinute: number) {}

  readonly fetch: typeof globalThis.fetch = async (url, init) => {
    if (!(await this.waitForTurn())) return this.limitReached();

    const response = await globalThis.fetch(url, init);
    if (response.status !== 429) return response;

    const pauseMs = Number(response.headers.get('retry-after') ?? NaN) * 1000;
    if (Number.isNaN(pauseMs)) return response;
    this.pausedUntil = Math.max(this.pausedUntil, Date.now() + pauseMs);
    if (pauseMs <= MINUTE_MS) return response;
    this.limitReply = await response.text();
    return this.limitReached();
  };

  /** False when the wait would be longer than a minute. */
  private async waitForTurn(): Promise<boolean> {
    for (;;) {
      const now = Date.now();
      if (this.pausedUntil - now > MINUTE_MS) return false;
      this.sent = this.sent.filter((time) => time > now - MINUTE_MS);
      const slotFree =
        this.sent.length < this.perMinute ? now : this.sent[0]! + MINUTE_MS;
      const wait = Math.max(slotFree, this.pausedUntil) - now;
      if (wait <= 0) {
        this.sent.push(now);
        return true;
      }
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
  }

  private limitReached(): Response {
    return new Response(this.limitReply, {
      status: 429,
      headers: {
        'content-type': 'application/json',
        // Without this the OpenAI SDK would sleep for the whole pause
        'x-should-retry': 'false',
      },
    });
  }
}
