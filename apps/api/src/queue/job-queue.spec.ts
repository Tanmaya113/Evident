import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';

import { ProcessingOrchestratorService } from '../orchestrator/processing-orchestrator.service';

import { JobQueueService } from './job-queue.service';

describe('JobQueueService', () => {
  let queueService: JobQueueService;

  const mockOrchestrator = {
    processTranscription: jest.fn().mockResolvedValue(undefined),
    processVerification: jest.fn().mockResolvedValue(undefined),
    handleProcessingFailure: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JobQueueService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockReturnValue(undefined),
          },
        },
        {
          provide: ProcessingOrchestratorService,
          useValue: mockOrchestrator,
        },
      ],
    }).compile();

    queueService = module.get<JobQueueService>(JobQueueService);
  });

  it('should initialize in InMemoryQueue mode when Redis is not configured', () => {
    expect(queueService.getQueueModeName()).toBe('InMemoryQueue');
  });
});
