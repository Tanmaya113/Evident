import React, { Suspense } from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProcessingStatus, SessionStatus, SessionType, VerificationVerdict } from '@evident/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../../../lib/errors';

import SessionPage from './page';

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  getTimeline: vi.fn(),
  listMedia: vi.fn(),
  getSessionClaims: vi.fn(),
  getTranscript: vi.fn(),
  getAiStatus: vi.fn(),
  getReport: vi.fn(),
  getReportShare: vi.fn(),
  upsertTranscript: vi.fn(),
  verifySession: vi.fn(),
}));
vi.mock('../../../lib/api', () => ({ api: mocks }));
const router = { push: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const ok = (data: unknown) => ({ success: true, data });

const session = {
  id: 's1',
  title: 'Myths',
  sessionType: SessionType.TRANSCRIPT,
  status: SessionStatus.COMPLETED,
  processingStatus: ProcessingStatus.COMPLETED,
  processingProgress: 100,
  createdAt: '2026-09-01T10:00:00Z',
};
const claim = (id: string, text: string, verdict: VerificationVerdict) => ({
  id,
  text,
  position: 1,
  createdAt: '2026-09-01T10:05:00Z',
  verification: { id: `v-${id}`, verdict, confidence: 80, explanation: 'Because.', evidence: [] },
});
const transcript = (updatedAt: string) => ({ id: 't1', content: 'Old text', updatedAt });

async function open() {
  const params = Promise.resolve({ id: 's1' });
  await act(async () => {
    render(
      <Suspense>
        <SessionPage params={params} />
      </Suspense>,
    );
    await params;
  });
}

describe('Session page', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal('scrollTo', vi.fn());
    mocks.getSession.mockResolvedValue(ok(session));
    mocks.getTimeline.mockResolvedValue(ok([]));
    mocks.listMedia.mockResolvedValue(ok([]));
    mocks.getSessionClaims.mockResolvedValue(ok([]));
    mocks.getTranscript.mockResolvedValue(ok(transcript('2026-09-01T10:01:00Z')));
    mocks.getAiStatus.mockResolvedValue(ok({ provider: 'gemini', demo: false }));
    mocks.getReport.mockRejectedValue(new Error('not needed'));
    mocks.getReportShare.mockResolvedValue(ok(null));
  });

  it('saves edited text before checking it', async () => {
    const order: string[] = [];
    mocks.upsertTranscript.mockImplementation(() => Promise.resolve(order.push('save')));
    mocks.verifySession.mockImplementation(() => Promise.resolve(order.push('verify')));
    await open();

    const box = await screen.findByLabelText('Transcript text');
    await userEvent.clear(box);
    await userEvent.type(box, 'New text');
    await userEvent.click(screen.getByRole('button', { name: 'Check claims' }));

    await waitFor(() => expect(order).toEqual(['save', 'verify']));
    expect(mocks.upsertTranscript).toHaveBeenCalledWith('s1', { content: 'New text' });
  });

  it('shows results without a warning while the text is unchanged', async () => {
    mocks.getSessionClaims.mockResolvedValue(ok([claim('c1', 'A', VerificationVerdict.TRUE)]));
    await open();
    expect(await screen.findByText('1 claim')).toBeInTheDocument();
    expect(screen.queryByText(/changed after this check/)).toBeNull();
  });

  it('warns when the text is newer than the results, and filters by verdict', async () => {
    mocks.getTranscript.mockResolvedValue(ok(transcript('2026-09-01T11:00:00Z')));
    mocks.getSessionClaims.mockResolvedValue(
      ok([
        claim('c1', 'Water is wet', VerificationVerdict.TRUE),
        claim('c2', 'The Earth is flat', VerificationVerdict.FALSE),
      ]),
    );
    await open();
    expect(await screen.findByText(/changed after this check/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /^False/ }));
    expect(screen.getByText(/The Earth is flat/)).toBeInTheDocument();
    expect(screen.queryByText(/Water is wet/)).toBeNull();
  });

  it('marks claims in the text and shows the one that is picked', async () => {
    mocks.getTranscript.mockResolvedValue(
      ok({
        ...transcript('2026-09-01T10:01:00Z'),
        content: 'Hi. Water is wet. The Earth is flat.',
      }),
    );
    mocks.getSessionClaims.mockResolvedValue(
      ok([
        claim('c1', 'Water is wet', VerificationVerdict.TRUE),
        claim('c2', 'The Earth is flat', VerificationVerdict.FALSE),
      ]),
    );
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    await open();
    // Hidden by the filter until it is picked in the text
    await userEvent.click(await screen.findByRole('button', { name: /^True/ }));
    const mark = screen.getByRole('button', { name: 'The Earth is flat' });
    await userEvent.click(mark);

    expect(mark).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => expect(scroll).toHaveBeenCalled());
    expect(document.getElementById('claim-c2')).toBeInTheDocument();
  });

  it('asks for the recording first in a podcast session', async () => {
    mocks.getSession.mockResolvedValue(
      ok({
        ...session,
        sessionType: SessionType.PODCAST,
        status: SessionStatus.DRAFT,
        processingStatus: ProcessingStatus.IDLE,
      }),
    );
    mocks.getTranscript.mockRejectedValue(new ApiError('none', 404));
    await open();
    expect(await screen.findByLabelText(/Choose a recording/)).toBeEnabled();
    expect(screen.getByText('Paste the transcript instead')).toBeInTheDocument();
  });

  it('tells a missing session from a server problem', async () => {
    mocks.getSession.mockRejectedValueOnce(new ApiError('Oops', 500));
    await open();
    expect(await screen.findByText('The session could not be loaded')).toBeInTheDocument();

    mocks.getSession.mockRejectedValueOnce(new ApiError('Nope', 404));
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Session not found')).toBeInTheDocument();
  });
});
