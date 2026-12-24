import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SessionStatus, SessionType } from '@evident/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { titleFrom } from '../../lib/title';

import DashboardPage from './page';

const mocks = vi.hoisted(() => ({
  getSessions: vi.fn(),
  getAiStatus: vi.fn(),
  createSession: vi.fn(),
  upsertTranscript: vi.fn(),
  verifySession: vi.fn(),
  deleteSession: vi.fn(),
}));
vi.mock('../../lib/api', () => ({ api: mocks }));

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

const TEXT = 'The Earth is flat. The Moon is made of cheese.';

async function check() {
  const user = userEvent.setup();
  render(<DashboardPage />);
  await user.type(screen.getByLabelText('What do you want to check?'), TEXT);
  await user.click(screen.getByRole('button', { name: 'Check claims' }));
}

describe('Home page of a signed-in user', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.getSessions.mockResolvedValue({ success: true, data: [] });
    mocks.getAiStatus.mockResolvedValue({ success: true, data: { provider: 'mock', demo: false } });
    mocks.createSession.mockResolvedValue({ success: true, data: { id: 's1' } });
    mocks.deleteSession.mockResolvedValue(undefined);
  });

  it('checks pasted text in one step', async () => {
    await check();
    await waitFor(() => expect(push).toHaveBeenCalledWith('/sessions/s1'));
    expect(mocks.createSession).toHaveBeenCalledWith({
      title: TEXT,
      sessionType: SessionType.TRANSCRIPT,
    });
    expect(mocks.upsertTranscript).toHaveBeenCalledWith('s1', { content: TEXT });
    expect(mocks.verifySession).toHaveBeenCalledWith('s1');
  });

  it('keeps the text and leaves no empty session behind when that fails', async () => {
    mocks.verifySession.mockRejectedValue(new Error('Too many requests'));
    await check();
    expect(await screen.findByRole('alert')).toHaveTextContent('Too many requests');
    expect(mocks.deleteSession).toHaveBeenCalledWith('s1');
    expect(screen.getByLabelText('What do you want to check?')).toHaveValue(TEXT);
    expect(push).not.toHaveBeenCalled();
  });

  it('lists recent sessions as links', async () => {
    mocks.getSessions.mockResolvedValue({
      success: true,
      data: [
        {
          id: 's9',
          title: 'Debate night',
          sessionType: SessionType.LIVE,
          status: SessionStatus.COMPLETED,
          createdAt: '2026-09-01T10:00:00Z',
        },
      ],
    });
    render(<DashboardPage />);
    const link = await screen.findByRole('link', { name: /Debate night/ });
    expect(link).toHaveAttribute('href', '/sessions/s9');
  });

  it('says when there are no sessions, and lets the user retry a failed load', async () => {
    mocks.getSessions.mockRejectedValueOnce(new Error('Server down'));
    render(<DashboardPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Server down');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText(/No sessions yet/)).toBeInTheDocument();
  });
});

describe('titleFrom', () => {
  it('uses the first line and cuts long ones at a word', () => {
    expect(titleFrom('  Short title\nrest')).toBe('Short title');
    const cut = titleFrom('word '.repeat(40));
    expect(cut.length).toBeLessThanOrEqual(61);
    expect(cut).toMatch(/word…$/);
  });
});
