import { BadRequestException, ConflictException } from '@nestjs/common';

import { ProcessingOrchestratorService } from '../orchestrator/processing-orchestrator.service';

import { JobQueueService } from './job-queue.service';

const findMany = jest.fn();
const updateMany = jest.fn();
jest.mock('@evident/database', () => ({
  prisma: {
    session: {
      updateMany: (...args: unknown[]) => updateMany(...args) as unknown,
      findMany: (...args: unknown[]) => findMany(...args) as unknown,
    },
  },
}));

const flush = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

describe('JobQueueService', () => {
  const orchestrator = {
    processTranscription: jest.fn(),
    processVerification: jest.fn(),
    handleProcessingFailure: jest.fn(),
  };
  let queue: JobQueueService;

  const transcription = {
    sessionId: 's1',
    userId: 'u1',
    mediaFileId: 'm1',
    storageKey: 'media/a.mp3',
  };

  beforeEach(() => {
    jest.resetAllMocks();
    updateMany.mockResolvedValue({ count: 1 });
    orchestrator.handleProcessingFailure.mockResolvedValue(undefined);
    jest.useFakeTimers();
    queue = new JobQueueService(
      orchestrator as unknown as ProcessingOrchestratorService,
    );
  });
  afterEach(() => jest.useRealTimers());

  it('does not transcribe again when only verification fails', async () => {
    orchestrator.processVerification.mockRejectedValueOnce(new Error('quota'));

    await queue.enqueueTranscription(transcription);
    await flush();
    await jest.runAllTimersAsync();

    expect(orchestrator.processTranscription).toHaveBeenCalledTimes(1);
    expect(orchestrator.processVerification).toHaveBeenCalledTimes(2);
    expect(orchestrator.handleProcessingFailure).not.toHaveBeenCalled();
  });

  it('marks the session failed after three attempts', async () => {
    orchestrator.processVerification.mockRejectedValue(new Error('down'));

    await queue.enqueueVerification({ sessionId: 's1', userId: 'u1' });
    await flush();
    await jest.runAllTimersAsync();

    expect(orchestrator.processVerification).toHaveBeenCalledTimes(3);
    expect(orchestrator.handleProcessingFailure).toHaveBeenCalledWith(
      's1',
      expect.any(Error),
      undefined,
    );
  });

  it('refuses a second job while one is running', async () => {
    updateMany.mockResolvedValue({ count: 0 });
    await expect(
      queue.enqueueVerification({ sessionId: 's1', userId: 'u1' }),
    ).rejects.toThrow(ConflictException);
    expect(orchestrator.processVerification).not.toHaveBeenCalled();
  });

  it('does not retry input that can never succeed', async () => {
    orchestrator.processVerification.mockRejectedValue(
      new BadRequestException('empty'),
    );
    await queue.enqueueVerification({ sessionId: 's1', userId: 'u1' });
    await flush();
    await jest.runAllTimersAsync();
    expect(orchestrator.processVerification).toHaveBeenCalledTimes(1);
  });

  it('survives a failure that cannot be recorded', async () => {
    orchestrator.processVerification.mockRejectedValue(
      new BadRequestException('gone'),
    );
    orchestrator.handleProcessingFailure.mockRejectedValue(
      new Error('database down'),
    );
    await queue.enqueueVerification({ sessionId: 's1', userId: 'u1' });
    // An unhandled rejection here would fail the test run
    await flush();
    expect(orchestrator.handleProcessingFailure).toHaveBeenCalled();
  });

  it('resumes or fails sessions interrupted by a restart', async () => {
    const media = [{ id: 'm1', storageKey: 'media/a.mp3' }];
    findMany.mockResolvedValue([
      {
        id: 'audio',
        userId: 'u1',
        processingStatus: 'QUEUED',
        processingProgress: 10,
        mediaFiles: media,
        transcript: null,
      },
      {
        id: 'text',
        userId: 'u1',
        processingStatus: 'VERIFYING',
        processingProgress: 60,
        mediaFiles: media,
        transcript: { id: 't1' },
      },
      {
        id: 'lost',
        userId: 'u1',
        processingStatus: 'QUEUED',
        processingProgress: 15,
        mediaFiles: [],
        transcript: null,
      },
    ]);

    await expect(queue.resumeInterruptedJobs()).resolves.toBe(3);
    await flush();

    expect(orchestrator.processTranscription).toHaveBeenCalledTimes(1);
    expect(orchestrator.processVerification).toHaveBeenCalledWith({
      sessionId: 'text',
      userId: 'u1',
    });
    expect(orchestrator.handleProcessingFailure).toHaveBeenCalledWith(
      'lost',
      expect.any(Error),
    );
  });
});
