import '@testing-library/jest-dom';

import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { SessionDto, SessionStatus, SessionType, UserDto } from '@evident/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import DashboardPage from './page';

/**
 * Component tests for the Dashboard page.
 * The `api` module is mocked so no network calls are made.
 */

vi.mock('../../lib/api', () => ({
  api: {
    getMe: vi.fn(),
    getSessions: vi.fn(),
  },
}));

// eslint-disable-next-line import/order -- mock must be declared after vi.mock hoisting
import { api } from '../../lib/api';

const mockedApi = vi.mocked(api);

const mockUser: UserDto = {
  id: 'u1',
  email: 'dev@evident.app',
  displayName: 'Dev User',
} as unknown as UserDto;

const mockSessions: SessionDto[] = [
  {
    id: 's1',
    title: 'Debate Night Analysis',
    sessionType: SessionType.TRANSCRIPT,
    status: SessionStatus.ACTIVE,
    createdAt: '2026-09-01T10:00:00Z',
  },
  {
    id: 's2',
    title: 'Podcast Fact Check',
    sessionType: SessionType.PODCAST,
    status: SessionStatus.COMPLETED,
    createdAt: '2026-09-02T10:00:00Z',
  },
  {
    id: 's3',
    title: 'Draft Talk',
    sessionType: SessionType.VIDEO,
    status: SessionStatus.DRAFT,
    createdAt: '2026-09-03T10:00:00Z',
  },
] as unknown as SessionDto[];

describe('Dashboard page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders a loading state before data arrives', async () => {
    mockedApi.getMe.mockReturnValue(new Promise(() => undefined)); // never resolves
    mockedApi.getSessions.mockReturnValue(new Promise(() => undefined));

    render(<DashboardPage />);

    expect(screen.getByText(/Loading dashboard/i)).toBeInTheDocument();
  });

  it('renders the welcome message and session stats after load', async () => {
    mockedApi.getMe.mockResolvedValue({ success: true, data: mockUser });
    mockedApi.getSessions.mockResolvedValue({ success: true, data: mockSessions });

    render(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText(/Welcome back, Dev User/i)).toBeInTheDocument();
    });

    // Stats row counts
    expect(screen.getByText('Total Sessions')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument(); // total
  });

  it('lists recent sessions with their titles', async () => {
    mockedApi.getMe.mockResolvedValue({ success: true, data: mockUser });
    mockedApi.getSessions.mockResolvedValue({ success: true, data: mockSessions });

    render(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText('Debate Night Analysis')).toBeInTheDocument();
    });
    expect(screen.getByText('Podcast Fact Check')).toBeInTheDocument();
  });

  it('shows the empty state when there are no sessions', async () => {
    mockedApi.getMe.mockResolvedValue({ success: true, data: mockUser });
    mockedApi.getSessions.mockResolvedValue({ success: true, data: [] });

    render(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText(/No sessions yet/i)).toBeInTheDocument();
    });
  });

  it('shows an error banner when the API calls fail', async () => {
    mockedApi.getMe.mockRejectedValue(new Error('Network down'));
    mockedApi.getSessions.mockRejectedValue(new Error('Network down'));

    render(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText(/Failed to Load Dashboard/i)).toBeInTheDocument();
    });
    expect(screen.getByText('Network down')).toBeInTheDocument();
  });
});
