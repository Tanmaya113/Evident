import { SessionType } from '@evident/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { api, auth } from './api';

/**
 * Unit tests for the API client (`lib/api.ts`).
 *
 * All tests stub global fetch to verify URL construction, method/headers,
 * error mapping (NestJS-style `{ message }` and `{ error: { message } }`
 * envelopes), and multipart upload behaviour.
 */

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('api client — request construction', () => {
  it('builds the correct URL and sends JSON headers', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ success: true, data: { id: 's1' } }));

    await api.getSession('s1');

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(String(url)).toBe('http://localhost:4000/api/v1/sessions/s1');
    expect(init.method).toBeUndefined(); // GET default
    expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/json');
  });

  it('serializes JSON bodies for POST requests', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ success: true, data: { id: 'new' } }));

    await api.createSession({ title: 'My Session', sessionType: SessionType.VIDEO });

    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(init.method).toBe('POST');
    expect(JSON.parse(String(init.body))).toEqual({
      title: 'My Session',
      sessionType: 'VIDEO',
    });
  });

  it('uses DELETE method and no JSON body for deletions', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));

    await api.deleteSession('s1');

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(String(url)).toBe('http://localhost:4000/api/v1/sessions/s1');
    expect(init.method).toBe('DELETE');
  });

  it('does not set Content-Type for multipart uploads (browser sets boundary)', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ success: true, data: { id: 'm1' } }));

    const file = new File(['audio-bytes'], 'clip.mp3', { type: 'audio/mpeg' });
    await api.uploadMedia('s1', file);

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(String(url)).toBe('http://localhost:4000/api/v1/sessions/s1/media');
    expect(init.method).toBe('POST');
    expect(init.body).toBeInstanceOf(FormData);
    const headers = init.headers as Record<string, string> | undefined;
    expect(headers?.['Content-Type']).toBeUndefined();
  });
});

describe('api client — session token', () => {
  afterEach(() => auth.clearToken());

  it('sends the token with deletions', async () => {
    auth.setToken('tok');
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));

    await api.deleteMedia('s1', 'm1');

    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>)['Authorization']).toBe('Bearer tok');
  });

  it('rejects when a deletion fails instead of reporting success', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: { message: 'Nope' } }, 403));
    await expect(api.deleteSession('s1')).rejects.toThrow('Nope');
  });
});

describe('api client — error mapping', () => {
  it('maps NestJS { message } error bodies to a thrown Error', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ message: 'Session not found', error: 'Not Found' }, 404),
    );

    await expect(api.getSession('missing')).rejects.toThrow('Session not found');
  });

  it('maps nested { error: { message } } error bodies', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ error: { message: 'Invalid share token' } }, 403),
    );

    await expect(api.getSharedReport('bad-token')).rejects.toThrow('Invalid share token');
  });

  it('falls back to the HTTP status message when the body is not JSON', async () => {
    fetchMock.mockResolvedValueOnce(new Response('Internal Server Error', { status: 500 }));

    await expect(api.getSessions()).rejects.toThrow('HTTP error! status: 500');
  });

  it('falls back to the status message when the error body has no message field', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ foo: 'bar' }, 502));

    await expect(api.getSettings()).rejects.toThrow('HTTP error! status: 502');
  });
});

describe('api client — endpoint paths', () => {
  it('targets the report endpoints under the session scope', async () => {
    fetchMock.mockImplementation(() =>
      Promise.resolve(jsonResponse({ success: true, data: null })),
    );

    await api.getReport('s1');
    await api.createReportShare('s1');
    await api.getReportShare('s1');
    await api.revokeReportShare('s1');
    await api.getSharedReport('tok123');

    const urls = fetchMock.mock.calls.map((c) => String((c as unknown as [string])[0]));
    expect(urls).toEqual([
      'http://localhost:4000/api/v1/sessions/s1/report',
      'http://localhost:4000/api/v1/sessions/s1/report/share',
      'http://localhost:4000/api/v1/sessions/s1/report/share',
      'http://localhost:4000/api/v1/sessions/s1/report/share',
      'http://localhost:4000/api/v1/reports/tok123',
    ]);
  });

  it('passes method + body for PATCH updates', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ success: true, data: {} }));

    await api.updateMe({ displayName: 'New Name' });

    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(init.method).toBe('PATCH');
    expect(JSON.parse(String(init.body))).toEqual({ displayName: 'New Name' });
  });
});

describe('api client — account', () => {
  it('exposes the HTTP status of a failure', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ message: 'Gone' }, 404));
    await expect(api.getSession('x')).rejects.toMatchObject({ status: 404, message: 'Gone' });
  });

  it('keeps the new token after a password change', async () => {
    auth.setToken('old');
    fetchMock.mockResolvedValueOnce(jsonResponse({ success: true, data: { accessToken: 'new' } }));
    await api.changePassword({ currentPassword: 'a', newPassword: 'b' });
    expect(auth.getToken()).toBe('new');
  });

  it('logs out only when the account was really deleted', async () => {
    auth.setToken('t');
    fetchMock.mockResolvedValueOnce(jsonResponse({ message: 'Wrong password' }, 400));
    await expect(api.deleteAccount('bad')).rejects.toThrow('Wrong password');
    expect(auth.getToken()).toBe('t');

    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
    await api.deleteAccount('good');
    const [, init] = fetchMock.mock.calls[1] as unknown as [string, RequestInit];
    expect(init.body).toBe(JSON.stringify({ password: 'good' }));
    expect(auth.getToken()).toBeNull();
  });
});
