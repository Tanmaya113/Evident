import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import LoginPage from './page';

const push = vi.fn();
const router = { push, replace: vi.fn(), refresh: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const login = vi.fn();
vi.mock('../../../lib/api', () => ({
  api: {
    login: (...args: unknown[]) => login(...args) as unknown,
    getSettings: () => Promise.reject(new Error('settings are optional here')),
  },
  auth: { getToken: () => null },
}));

async function submit() {
  const user = userEvent.setup();
  render(<LoginPage />);
  await user.type(screen.getByLabelText('Email'), 'ada@example.com ');
  await user.type(screen.getByLabelText('Password'), 'sup3r-secret!');
  await user.click(screen.getByRole('button', { name: 'Log in' }));
}

describe('Login page', () => {
  beforeEach(() => vi.clearAllMocks());

  it('logs in and opens the dashboard', async () => {
    login.mockResolvedValue({ success: true });
    await submit();
    await waitFor(() => expect(push).toHaveBeenCalledWith('/dashboard'));
    expect(login).toHaveBeenCalledWith({ email: 'ada@example.com', password: 'sup3r-secret!' });
  });

  it('shows why a login failed', async () => {
    login.mockRejectedValue(new Error('Invalid email or password'));
    await submit();
    expect(await screen.findByText(/Invalid email or password/)).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });
});
