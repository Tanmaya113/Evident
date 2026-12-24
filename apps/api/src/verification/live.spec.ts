import { BadRequestException } from '@nestjs/common';
import { SessionStatus, SessionType } from '@evident/shared';

import { LiveService } from './live.service';

describe('LiveService', () => {
  const session = {
    sessionType: SessionType.LIVE,
    status: SessionStatus.DRAFT,
  };
  const sessions = {
    getSession: jest.fn(),
    updateSession: jest.fn(),
    addTimelineEntry: jest.fn(),
  };
  const transcripts = { appendTranscript: jest.fn() };
  const claims = { getClaimsBySession: jest.fn() };
  const ai = { detectClaims: jest.fn() };
  const verification = { checkClaims: jest.fn() };
  const repository = { appendClaims: jest.fn() };
  let live: LiveService;

  beforeEach(() => {
    jest.resetAllMocks();
    sessions.getSession.mockResolvedValue(session);
    transcripts.appendTranscript.mockResolvedValue({ id: 't1' });
    claims.getClaimsBySession.mockResolvedValue([]);
    verification.checkClaims.mockImplementation((c) => Promise.resolve(c));
    repository.appendClaims.mockImplementation((_s, _t, c) =>
      Promise.resolve(c),
    );
    live = new LiveService(
      ...([
        sessions,
        transcripts,
        claims,
        ai,
        verification,
        repository,
      ] as unknown as ConstructorParameters<typeof LiveService>),
    );
  });

  it('starts a draft session and checks only claims not seen before', async () => {
    claims.getClaimsBySession.mockResolvedValue([{ text: 'Water is wet.' }]);
    ai.detectClaims.mockResolvedValue([
      { text: 'water is wet', position: 1 },
      { text: 'The sky is blue.', position: 2 },
      { text: 'The sky is blue', position: 3 },
    ]);

    const result = await live.addSegment('s1', 'u1', ' some speech ');

    expect(sessions.updateSession).toHaveBeenCalledWith('s1', 'u1', {
      status: SessionStatus.ACTIVE,
    });
    expect(transcripts.appendTranscript).toHaveBeenCalledWith(
      's1',
      'some speech',
    );
    expect(result).toEqual([{ text: 'The sky is blue.', position: 2 }]);
  });

  it('keeps the words when the claim check fails', async () => {
    ai.detectClaims.mockRejectedValue(new Error('down'));
    await expect(live.addSegment('s1', 'u1', 'speech')).rejects.toThrow('down');
    expect(transcripts.appendTranscript).toHaveBeenCalled();
  });

  it.each([
    { ...session, sessionType: SessionType.TRANSCRIPT },
    { ...session, status: SessionStatus.COMPLETED },
  ])('rejects %o', async (other) => {
    sessions.getSession.mockResolvedValue(other);
    await expect(live.addSegment('s1', 'u1', 'speech')).rejects.toThrow(
      BadRequestException,
    );
    expect(transcripts.appendTranscript).not.toHaveBeenCalled();
  });
});
