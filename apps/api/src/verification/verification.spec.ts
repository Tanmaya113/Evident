import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import {
  ProcessingStatus,
  SessionStatus,
  VerificationVerdict,
  TimelineEventType,
} from '@evident/shared';

import { SessionService } from '../session/session.service';
import { TranscriptService } from '../transcript/transcript.service';
import { AiGatewayService } from '../ai-gateway/ai-gateway.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ClaimService } from '../claim/claim.service';
import { JobQueueService } from '../queue/job-queue.service';

import { VerificationRepository } from './verification.repository';
import { VerificationService } from './verification.service';
import { VerificationController } from './verification.controller';

describe('VerificationModule', () => {
  let controller: VerificationController;
  let service: VerificationService;
  let sessionService: SessionService;
  let transcriptService: TranscriptService;
  let aiGatewayService: AiGatewayService;
  let verificationRepository: VerificationRepository;
  let jobQueueService: JobQueueService;

  const mockUser = { id: 'usr_test' };
  const mockSession = {
    id: 'ses_123',
    userId: 'usr_test',
    title: 'Test Session',
    status: SessionStatus.ACTIVE,
  };

  const mockTranscript = {
    id: 'tx_123',
    sessionId: 'ses_123',
    content:
      'The solar system has 8 planets. Water boils at 100 degrees Celsius.',
  };

  const mockVerifiedClaims = [
    {
      id: 'clm_1',
      sessionId: 'ses_123',
      transcriptId: 'tx_123',
      text: 'The solar system has 8 planets.',
      position: 1,
      createdAt: new Date(),
      verification: {
        id: 'ver_1',
        claimId: 'clm_1',
        verdict: VerificationVerdict.TRUE,
        confidence: 90,
        explanation: 'Verified by planetary science.',
        createdAt: new Date(),
        evidence: [
          {
            id: 'ev_1',
            verificationId: 'ver_1',
            title: 'Planetary Astronomy',
            url: 'https://nasa.gov',
            publisher: 'NASA',
            snippet: 'Eight planets confirmed',
            createdAt: new Date(),
          },
        ],
      },
    },
  ];

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [VerificationController],
      providers: [
        VerificationService,
        {
          provide: VerificationRepository,
          useValue: {
            replaceVerificationRunTransaction: jest
              .fn()
              .mockResolvedValue(mockVerifiedClaims),
            findByClaimId: jest.fn().mockImplementation((id: string) => {
              if (id === 'clm_1')
                return Promise.resolve(mockVerifiedClaims[0]?.verification);
              return Promise.resolve(null);
            }),
          },
        },
        {
          provide: SessionService,
          useValue: {
            getSession: jest.fn().mockImplementation((id: string) => {
              if (id === 'ses_123') return Promise.resolve(mockSession);
              if (id === 'ses_archived')
                return Promise.resolve({
                  ...mockSession,
                  status: SessionStatus.ARCHIVED,
                });
              throw new NotFoundException(`Session ${id} not found.`);
            }),
            addTimelineEntry: jest.fn().mockResolvedValue(undefined),
          },
        },
        {
          provide: TranscriptService,
          useValue: {
            getTranscript: jest.fn().mockImplementation((id: string) => {
              if (id === 'ses_123') return Promise.resolve(mockTranscript);
              return Promise.resolve(null);
            }),
          },
        },
        {
          provide: AiGatewayService,
          useValue: {
            detectClaims: jest
              .fn()
              .mockResolvedValue([
                { text: 'The solar system has 8 planets.', position: 1 },
              ]),
            verifyClaim: jest.fn().mockResolvedValue({
              verdict: VerificationVerdict.TRUE,
              confidence: 90,
              explanation: 'Verified by planetary science.',
              evidence: [
                {
                  title: 'Planetary Astronomy',
                  url: 'https://nasa.gov',
                  publisher: 'NASA',
                },
              ],
            }),
          },
        },
        {
          provide: ClaimService,
          useValue: {
            getClaimById: jest.fn().mockImplementation((_id, userId) => {
              if (userId === mockUser.id) return Promise.resolve({});
              return Promise.reject(new ForbiddenException());
            }),
          },
        },
        {
          provide: JobQueueService,
          useValue: {
            enqueueVerification: jest.fn().mockResolvedValue(undefined),
          },
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<VerificationController>(VerificationController);
    service = module.get<VerificationService>(VerificationService);
    sessionService = module.get<SessionService>(SessionService);
    transcriptService = module.get<TranscriptService>(TranscriptService);
    aiGatewayService = module.get<AiGatewayService>(AiGatewayService);
    verificationRepository = module.get<VerificationRepository>(
      VerificationRepository,
    );
    jobQueueService = module.get<JobQueueService>(JobQueueService);

    expect(controller).toBeDefined();
    expect(service).toBeDefined();
    expect(sessionService).toBeDefined();
    expect(transcriptService).toBeDefined();
    expect(aiGatewayService).toBeDefined();
    expect(verificationRepository).toBeDefined();
    expect(jobQueueService).toBeDefined();
  });

  it('should queue background verification when controller is called', async () => {
    const spy = jest.spyOn(jobQueueService, 'enqueueVerification');

    const result = (await controller.verifySession('ses_123', mockUser)) as {
      success: boolean;
      data: { queued: boolean; message: string };
    };

    expect(result.success).toBe(true);
    expect(result.data.queued).toBe(true);
    expect(spy).toHaveBeenCalledWith({
      sessionId: 'ses_123',
      userId: mockUser.id,
    });
  });

  it('should execute the verification pipeline service successfully', async () => {
    const getSessionSpy = jest.spyOn(sessionService, 'getSession');
    const getTranscriptSpy = jest.spyOn(transcriptService, 'getTranscript');
    const detectClaimsSpy = jest.spyOn(aiGatewayService, 'detectClaims');
    const verifyClaimSpy = jest.spyOn(aiGatewayService, 'verifyClaim');
    const replaceTxSpy = jest.spyOn(
      verificationRepository,
      'replaceVerificationRunTransaction',
    );
    const addTimelineSpy = jest.spyOn(sessionService, 'addTimelineEntry');

    const result = await service.verifySession('ses_123', mockUser.id);

    expect(result).toEqual(mockVerifiedClaims);

    expect(getSessionSpy).toHaveBeenCalledWith('ses_123', mockUser.id);
    expect(getTranscriptSpy).toHaveBeenCalledWith('ses_123', mockUser.id);
    expect(detectClaimsSpy).toHaveBeenCalledWith(mockTranscript.content);
    expect(verifyClaimSpy).toHaveBeenCalledWith(
      'The solar system has 8 planets.',
    );
    expect(replaceTxSpy).toHaveBeenCalled();

    // Verify timeline entries recorded in correct sequence
    expect(addTimelineSpy).toHaveBeenCalledWith(
      'ses_123',
      TimelineEventType.VERIFICATION_STARTED,
      expect.any(String),
    );
    expect(addTimelineSpy).toHaveBeenCalledWith(
      'ses_123',
      TimelineEventType.CLAIMS_DETECTED,
      expect.any(String),
    );
    expect(addTimelineSpy).toHaveBeenCalledWith(
      'ses_123',
      TimelineEventType.VERIFICATION_COMPLETED,
      expect.any(String),
    );
  });

  it('should reject verification if session is archived', async () => {
    await expect(
      service.verifySession('ses_archived', mockUser.id),
    ).rejects.toThrow(BadRequestException);
  });

  it('should reject verification if transcript is missing or empty', async () => {
    jest.spyOn(transcriptService, 'getTranscript').mockResolvedValueOnce(
      null as unknown as {
        id: string;
        sessionId: string;
        content: string;
        language: string | null;
        wordCount: number;
        createdAt: Date;
        updatedAt: Date;
      },
    );
    await expect(service.verifySession('ses_123', mockUser.id)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('should retrieve claim verification details by claim ID', async () => {
    const result = (await controller.getClaimVerification(
      'clm_1',
      mockUser,
    )) as {
      success: boolean;
      data: { id: string; verdict: string };
    };
    expect(result.success).toBe(true);
    expect(result.data.id).toBe('ver_1');
    expect(result.data.verdict).toBe(VerificationVerdict.TRUE);
  });

  it('should throw NotFoundException if verification for claim is not found', async () => {
    await expect(
      controller.getClaimVerification('clm_invalid', mockUser),
    ).rejects.toThrow(NotFoundException);
  });

  it("should not reveal another user's claim verification", async () => {
    await expect(
      controller.getClaimVerification('clm_1', { id: 'usr_other' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('should not queue a session that is missing or already processing', async () => {
    const enqueue = jest.spyOn(jobQueueService, 'enqueueVerification');
    await expect(
      controller.verifySession('ses_unknown', mockUser),
    ).rejects.toThrow(NotFoundException);

    jest.spyOn(sessionService, 'getSession').mockResolvedValueOnce({
      ...mockSession,
      processingStatus: ProcessingStatus.VERIFYING,
    } as unknown as Awaited<ReturnType<SessionService['getSession']>>);
    await expect(controller.verifySession('ses_123', mockUser)).rejects.toThrow(
      ConflictException,
    );
    expect(enqueue).not.toHaveBeenCalled();
  });

  describe('checkClaims', () => {
    const claims = ['a', 'b', 'c', 'd', 'e'].map((text, i) => ({
      text,
      position: i + 1,
    }));
    const ok = {
      verdict: VerificationVerdict.TRUE,
      confidence: 90,
      explanation: 'ok',
      evidence: [],
    };

    it('keeps claim order and marks a single failed claim as unchecked', async () => {
      jest
        .spyOn(aiGatewayService, 'verifyClaim')
        .mockImplementation((text) =>
          text === 'b'
            ? Promise.reject(new Error('quota'))
            : Promise.resolve(ok),
        );
      const results = await service.checkClaims(claims);
      expect(results.map((r) => r.text)).toEqual(['a', 'b', 'c', 'd', 'e']);
      expect(results[1]?.verification).toBeNull();
      expect(results[2]?.verification).toEqual(ok);
    });

    it('fails the run when every claim fails', async () => {
      jest
        .spyOn(aiGatewayService, 'verifyClaim')
        .mockRejectedValue(new Error('invalid key'));
      await expect(service.checkClaims(claims)).rejects.toThrow('invalid key');
    });
  });
});
