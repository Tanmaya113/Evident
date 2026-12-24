import '@testing-library/jest-dom';

import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SessionDto, SessionStatus, SessionType } from '@evident/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { api } from '../../lib/api';

import SessionsPage from './page';

/**
 * Component tests for the Sessions list page.
 * The `api` module is mocked so no network calls are made.
 */

const deleteSessionMock = vi.fn<(id: string) => Promise<Response>>();

vi.mock('../../lib/api', () => ({
  api: {
    getSessions: vi.fn(),
    deleteSession: (id: string) => deleteSessionMock(id),
  },
}));

const replaceMock = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: replaceMock,
    replace: replaceMock,
    back: vi.fn(),
  }),
}));

const mockedApi = vi.mocked(api);

function makeSession(overrides: Partial<SessionDto> = {}): SessionDto {
  return {
    id: 's-default',
    title: 'Default Session',
    sessionType: SessionType.TRANSCRIPT,
    status: SessionStatus.ACTIVE,
    createdAt: '2026-09-01T10:00:00Z',
    ...overrides,
  } as SessionDto;
}

describe('Sessions page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    deleteSessionMock.mockClear();
    deleteSessionMock.mockImplementation(() =>
      Promise.resolve(new Response(null, { status: 204 })),
    );
  });

  it('only offers filters that match something', async () => {
    mockedApi.getSessions.mockResolvedValue({
      success: true,
      data: [makeSession({ status: SessionStatus.COMPLETED })],
    });

    render(<SessionsPage />);

    expect(screen.getByRole('heading', { name: 'Sessions' })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'All 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Completed 1' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Failed/ })).not.toBeInTheDocument();
  });

  it('searches by title', async () => {
    mockedApi.getSessions.mockResolvedValue({
      success: true,
      data: [
        makeSession({ id: 's1', title: 'Debate night' }),
        makeSession({ id: 's2', title: 'Morning podcast' }),
      ],
    });
    render(<SessionsPage />);
    await userEvent.type(await screen.findByLabelText('Search sessions'), 'debate');
    expect(screen.getByText('Debate night')).toBeInTheDocument();
    expect(screen.queryByText('Morning podcast')).not.toBeInTheDocument();
  });

  it('shows the empty state when no sessions exist', async () => {
    mockedApi.getSessions.mockResolvedValue({ success: true, data: [] });

    render(<SessionsPage />);

    await waitFor(() => {
      expect(screen.getByText(/No sessions found/i)).toBeInTheDocument();
    });
  });

  it('lists sessions returned by the API', async () => {
    mockedApi.getSessions.mockResolvedValue({
      success: true,
      data: [
        makeSession({ id: 's1', title: 'First Session' }),
        makeSession({ id: 's2', title: 'Second Session', status: SessionStatus.DRAFT }),
      ],
    });

    render(<SessionsPage />);

    await waitFor(() => {
      expect(screen.getByText('First Session')).toBeInTheDocument();
    });
    expect(screen.getByText('Second Session')).toBeInTheDocument();
  });

  it('filters sessions when a status tab is clicked', async () => {
    const user = userEvent.setup();
    mockedApi.getSessions.mockResolvedValue({
      success: true,
      data: [
        makeSession({ id: 's1', title: 'Done One', status: SessionStatus.COMPLETED }),
        makeSession({ id: 's2', title: 'Draft One', status: SessionStatus.DRAFT }),
      ],
    });

    render(<SessionsPage />);

    await waitFor(() => {
      expect(screen.getByText('Done One')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /^Draft \d/ }));

    expect(screen.getByText('Draft One')).toBeInTheDocument();
    expect(screen.queryByText('Done One')).not.toBeInTheDocument();
  });

  it('shows an error message when loading fails', async () => {
    mockedApi.getSessions.mockRejectedValue(new Error('Boom'));

    render(<SessionsPage />);

    await waitFor(() => {
      expect(screen.getByText('Boom')).toBeInTheDocument();
    });
  });

  it('deletes a session after confirmation', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      'confirm',
      vi.fn(() => true),
    );

    mockedApi.getSessions.mockResolvedValue({
      success: true,
      data: [makeSession({ id: 's1', title: 'Doomed Session' })],
    });

    render(<SessionsPage />);

    await waitFor(() => {
      expect(screen.getByText('Doomed Session')).toBeInTheDocument();
    });

    const card = screen.getByText('Doomed Session').closest('li') as HTMLElement;
    const deleteBtn = within(card).getByRole('button', { name: /Delete session/i });
    await user.click(deleteBtn);

    await waitFor(() => {
      expect(deleteSessionMock).toHaveBeenCalledWith('s1');
    });
    expect(screen.queryByText('Doomed Session')).not.toBeInTheDocument();

    vi.unstubAllGlobals();
  });
});
