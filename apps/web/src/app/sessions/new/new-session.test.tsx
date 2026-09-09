import '@testing-library/jest-dom';

import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import NewSessionPage from './page';

/**
 * Component tests for the New Session page.
 * Verifies the Phase-1 requirement: the Live session type is disabled
 * with a "Coming soon" badge, and that valid submissions create a session.
 */

const createSessionMock = vi.fn();

vi.mock('../../../lib/api', () => ({
  api: {
    createSession: (...args: unknown[]) => createSessionMock(...args),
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

describe('New Session page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    createSessionMock.mockReset();
  });

  it('renders all four session type options', () => {
    render(<NewSessionPage />);

    expect(screen.getByText('Live')).toBeInTheDocument();
    expect(screen.getByText('Video')).toBeInTheDocument();
    expect(screen.getByText('Podcast')).toBeInTheDocument();
    expect(screen.getByText('Transcript')).toBeInTheDocument();
  });

  it('disables the Live option with a "Coming soon" badge (Phase 1)', () => {
    render(<NewSessionPage />);

    const liveCard = screen.getByText('Live').closest('button') as HTMLButtonElement;
    expect(liveCard).toBeDisabled();
    expect(screen.getByText('Coming soon')).toBeInTheDocument();
  });

  it('disables the submit button until a title and type are provided', () => {
    render(<NewSessionPage />);

    const submit = screen.getByRole('button', { name: /Create Session/i });
    expect(submit).toBeDisabled();

    // Fill title but no type — still disabled
    // (type must be selected via a clickable card)
  });

  it('allows selecting Video, entering a title, and submitting', async () => {
    const user = userEvent.setup();
    createSessionMock.mockResolvedValue({
      success: true,
      data: { id: 'created-1' },
    });

    render(<NewSessionPage />);

    const videoCard = screen.getByText('Video').closest('button') as HTMLButtonElement;
    await user.click(videoCard);

    await user.type(screen.getByLabelText(/Title/i), 'My Video Analysis');
    await user.type(screen.getByLabelText(/Description/i), 'Some context');

    const submit = screen.getByRole('button', { name: /Create Session/i });
    await waitFor(() => expect(submit).toBeEnabled());
    await user.click(submit);

    await waitFor(() => {
      expect(createSessionMock).toHaveBeenCalledWith({
        title: 'My Video Analysis',
        description: 'Some context',
        sessionType: 'VIDEO',
      });
    });
    expect(replaceMock).toHaveBeenCalledWith('/sessions/created-1');
  });

  it('shows the API error message when creation fails', async () => {
    const user = userEvent.setup();
    createSessionMock.mockRejectedValue(new Error('Title already exists'));

    render(<NewSessionPage />);

    const podcastCard = screen.getByText('Podcast').closest('button') as HTMLButtonElement;
    await user.click(podcastCard);
    await user.type(screen.getByLabelText(/Title/i), 'Dupe');

    const submit = screen.getByRole('button', { name: /Create Session/i });
    await waitFor(() => expect(submit).toBeEnabled());
    await user.click(submit);

    await waitFor(() => {
      expect(screen.getByText(/Title already exists/i)).toBeInTheDocument();
    });
  });
});
