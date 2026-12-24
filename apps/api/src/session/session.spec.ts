import { Test } from '@nestjs/testing';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { SessionStatus, SessionType, TimelineEventType } from '@evident/shared';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';

import { SessionController } from './session.controller';
import { SessionService } from './session.service';
import { SessionRepository } from './session.repository';

describe('Session Module Unit Tests', () => {
  let sessionController: SessionController;
  let sessionService: SessionService;

  const userId = 'user-cuid';
  const sessionId = 'session-cuid';
  const now = new Date();

  const mockTimeline = [
    {
      id: 'tl-1',
      sessionId,
      timestamp: now,
      eventType: TimelineEventType.SESSION_CREATED,
      message: 'Session "Test" created with type LIVE.',
      createdAt: now,
    },
  ];

  const mockSession = {
    id: sessionId,
    userId,
    title: 'Test Session',
    description: null,
    sessionType: SessionType.LIVE,
    status: SessionStatus.DRAFT,
    startedAt: null,
    completedAt: null,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    timelineEvents: mockTimeline,
    mediaFiles: [],
  };

  const mockSessionRepository = {
    createSession: jest.fn().mockResolvedValue(mockSession),
    findAllByUserId: jest.fn().mockResolvedValue([mockSession]),
    findById: jest
      .fn()
      .mockImplementation((id: string) =>
        id === sessionId ? Promise.resolve(mockSession) : Promise.resolve(null),
      ),
    updateSession: jest
      .fn()
      .mockImplementation((_id: string, data: Record<string, unknown>) =>
        Promise.resolve({ ...mockSession, ...data }),
      ),
    clearTranscriptIfNotSaved: jest.fn().mockResolvedValue(undefined),
    markChecked: jest.fn().mockResolvedValue(undefined),
    delete: jest.fn().mockResolvedValue(undefined),
    findTimeline: jest.fn().mockResolvedValue(mockTimeline),
  };

  const storage = { delete: jest.fn().mockResolvedValue(undefined) };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [SessionController],
      providers: [
        SessionService,
        { provide: SessionRepository, useValue: mockSessionRepository },
        { provide: 'STORAGE_PROVIDER', useValue: storage },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    sessionController = moduleRef.get(SessionController);
    sessionService = moduleRef.get(SessionService);
  });

  afterEach(() => {
    jest.clearAllMocks();
    // reset findById to default behavior after each test
    mockSessionRepository.findById.mockImplementation((id: string) =>
      id === sessionId ? Promise.resolve(mockSession) : Promise.resolve(null),
    );
  });

  // ─── SessionService ──────────────────────────────────────────────────────────

  describe('SessionService', () => {
    it('should be defined', () => {
      expect(sessionService).toBeDefined();
    });

    it('createSession should call repository with DRAFT status and SESSION_CREATED entry', async () => {
      await sessionService.createSession(userId, {
        title: 'Test Session',
        sessionType: SessionType.LIVE,
      });
      expect(mockSessionRepository.createSession).toHaveBeenCalledWith(
        expect.objectContaining({ status: SessionStatus.DRAFT }),
        expect.objectContaining({
          eventType: TimelineEventType.SESSION_CREATED,
        }),
      );
    });

    it('getSessions should return all sessions for user', async () => {
      const result = await sessionService.getSessions(userId);
      expect(result).toHaveLength(1);
      expect(result[0]?.id).toBe(sessionId);
    });

    it('getSession should throw NotFoundException when session not found', async () => {
      await expect(
        sessionService.getSession('nonexistent', userId),
      ).rejects.toThrow(NotFoundException);
    });

    it('getSession should throw ForbiddenException when wrong user', async () => {
      await expect(
        sessionService.getSession(sessionId, 'other-user-id'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('updateSession should throw BadRequestException on invalid transition DRAFT→COMPLETED', async () => {
      await expect(
        sessionService.updateSession(sessionId, userId, {
          status: SessionStatus.COMPLETED,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('updateSession DRAFT→ACTIVE should succeed and set startedAt', async () => {
      mockSessionRepository.updateSession.mockResolvedValueOnce({
        ...mockSession,
        status: SessionStatus.ACTIVE,
        startedAt: now,
      });
      const result = await sessionService.updateSession(sessionId, userId, {
        status: SessionStatus.ACTIVE,
      });
      expect(result.status).toBe(SessionStatus.ACTIVE);
    });

    it('deleteSession should remove the files, then the session', async () => {
      mockSessionRepository.findById.mockResolvedValue({
        ...mockSession,
        mediaFiles: [{ storageKey: 'media/a.mp3' }],
      });
      await sessionService.deleteSession(sessionId, userId);
      expect(storage.delete).toHaveBeenCalledWith('media/a.mp3');
      expect(mockSessionRepository.delete).toHaveBeenCalledWith(sessionId);
    });

    it('getTimeline should return timeline entries ordered by timestamp', async () => {
      const entries = await sessionService.getTimeline(sessionId, userId);
      expect(entries).toHaveLength(1);
      expect(entries[0]?.eventType).toBe(TimelineEventType.SESSION_CREATED);
    });
  });

  // ─── SessionController ───────────────────────────────────────────────────────

  describe('SessionController', () => {
    const mockReqUser = { id: userId, email: 'developer@evident.local' };

    it('should be defined', () => {
      expect(sessionController).toBeDefined();
    });

    it('POST /sessions should return created session with success:true', async () => {
      mockSessionRepository.createSession.mockResolvedValueOnce(mockSession);
      const result = await sessionController.createSession(mockReqUser, {
        title: 'Test Session',
        sessionType: SessionType.LIVE,
      });
      expect(result.success).toBe(true);
      expect(result.data.status).toBe(SessionStatus.DRAFT);
    });

    it('GET /sessions should return array of sessions', async () => {
      const result = await sessionController.getSessions(mockReqUser);
      expect(result.success).toBe(true);
      expect(Array.isArray(result.data)).toBe(true);
    });

    it('GET /sessions/:id should return the session', async () => {
      const result = await sessionController.getSession(mockReqUser, sessionId);
      expect(result.success).toBe(true);
      expect(result.data.id).toBe(sessionId);
    });

    it('GET /sessions/:id should throw NotFoundException for missing session', async () => {
      await expect(
        sessionController.getSession(mockReqUser, 'nonexistent'),
      ).rejects.toThrow(NotFoundException);
    });

    it('PATCH /sessions/:id should return updated session', async () => {
      mockSessionRepository.updateSession.mockResolvedValueOnce({
        ...mockSession,
        title: 'Updated Title',
      });
      const result = await sessionController.updateSession(
        mockReqUser,
        sessionId,
        {
          title: 'Updated Title',
        },
      );
      expect(result.success).toBe(true);
      expect(result.data.title).toBe('Updated Title');
    });

    it('DELETE /sessions/:id should not throw', async () => {
      await expect(
        sessionController.deleteSession(mockReqUser, sessionId),
      ).resolves.toBeUndefined();
      expect(mockSessionRepository.delete).toHaveBeenCalledWith(sessionId);
    });

    it('GET /sessions/:id/timeline should return timeline entries', async () => {
      const result = await sessionController.getTimeline(
        mockReqUser,
        sessionId,
      );
      expect(result.success).toBe(true);
      const data = result.data;
      expect(data).toHaveLength(1);
      expect(data[0]?.eventType).toBe(TimelineEventType.SESSION_CREATED);
    });
  });
});
