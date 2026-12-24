/** A failed API request, with the HTTP status so pages can tell cases apart. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function errorText(err: unknown, fallback: string): string {
  // fetch rejects with a TypeError when the server cannot be reached
  if (err instanceof TypeError) return 'The server cannot be reached. Check your connection.';
  return err instanceof Error && err.message ? err.message : fallback;
}

export function errorStatus(err: unknown): number | undefined {
  return err instanceof ApiError ? err.status : undefined;
}
