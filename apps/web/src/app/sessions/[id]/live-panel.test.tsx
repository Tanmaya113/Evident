import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LivePanel from './live-panel';

const send = vi.fn();
vi.mock('../../../lib/api', () => ({
  api: { sendLiveSegment: (...args: unknown[]) => send(...args) as unknown },
}));

class FakeRecognizer {
  static last: FakeRecognizer;
  onresult: ((e: unknown) => void) | null = null;
  onend: (() => void) | null = null;
  start = vi.fn();
  stop = vi.fn(() => this.onend?.());
  constructor() {
    FakeRecognizer.last = this;
  }
  say(transcript: string, isFinal: boolean) {
    const result = Object.assign([{ transcript }], { isFinal });
    act(() => this.onresult?.({ resultIndex: 0, results: [result] }));
  }
}

describe('LivePanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    send.mockResolvedValue({ success: true, data: [{ id: 'c1' }] });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('sends finished speech when stopped and does not restart', async () => {
    vi.stubGlobal('webkitSpeechRecognition', FakeRecognizer);
    const user = userEvent.setup();
    const onClaims = vi.fn();
    render(<LivePanel sessionId="s1" onClaims={onClaims} onEnd={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Start listening' }));
    const rec = FakeRecognizer.last;
    rec.say('water is', false);
    expect(screen.getByText('water is')).toBeInTheDocument();
    expect(send).not.toHaveBeenCalled();

    rec.say('water is wet', true);
    await user.click(screen.getByRole('button', { name: 'Stop listening' }));

    await waitFor(() => expect(onClaims).toHaveBeenCalledWith([{ id: 'c1' }]));
    expect(send).toHaveBeenCalledWith('s1', 'water is wet');
    expect(rec.start).toHaveBeenCalledTimes(1);
  });

  it('keeps listening when the browser ends recognition after a silence', async () => {
    vi.stubGlobal('webkitSpeechRecognition', FakeRecognizer);
    render(<LivePanel sessionId="s1" onClaims={vi.fn()} onEnd={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Start listening' }));
    FakeRecognizer.last.onend?.();
    expect(FakeRecognizer.last.start).toHaveBeenCalledTimes(2);
  });

  it('checks the last words before ending the session', async () => {
    vi.stubGlobal('webkitSpeechRecognition', FakeRecognizer);
    const user = userEvent.setup();
    const calls: string[] = [];
    send.mockImplementation(() => {
      calls.push('send');
      return Promise.resolve({ success: true, data: [] });
    });
    const onEnd = vi.fn(() => Promise.resolve(void calls.push('end')));
    render(<LivePanel sessionId="s1" onClaims={vi.fn()} onEnd={onEnd} />);

    await user.click(screen.getByRole('button', { name: 'Start listening' }));
    FakeRecognizer.last.say('one more thing', true);
    await user.click(screen.getByRole('button', { name: 'End session' }));

    await waitFor(() => expect(calls).toEqual(['send', 'end']));
    expect(FakeRecognizer.last.stop).toHaveBeenCalled();
  });

  it('works by typing when the browser has no speech recognition', async () => {
    const user = userEvent.setup();
    render(<LivePanel sessionId="s1" onClaims={vi.fn()} onEnd={vi.fn()} />);

    expect(screen.queryByRole('button', { name: 'Start listening' })).toBeNull();
    send.mockRejectedValueOnce(new Error('Server down'));
    await user.type(screen.getByLabelText('Type a statement to check'), 'The sky is blue');
    await user.click(screen.getByRole('button', { name: 'Check' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Server down');
    expect(send).toHaveBeenCalledWith('s1', 'The sky is blue');
  });
});
