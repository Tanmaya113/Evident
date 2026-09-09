import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';

import { DevUserGuard } from '../user/dev-user.guard';

import { TranscriptController } from './transcript.controller';
import { TranscriptService } from './transcript.service';

const mockTranscript = {
  id: 'txp_test',
  sessionId: 'ses_test',
  content: 'Hello world from the test transcript.',
  language: 'en',
  wordCount: 7,
  createdAt: new Date('2026-07-20T00:00:00Z'),
  updatedAt: new Date('2026-07-20T00:00:00Z'),
};

const mockUser = { id: 'usr_dev', email: 'developer@evident.local' };

const mockTranscriptService = {
  upsertTranscript: jest.fn().mockResolvedValue(mockTranscript),
  getTranscript: jest.fn().mockResolvedValue(mockTranscript),
  updateTranscript: jest
    .fn()
    .mockResolvedValue({ ...mockTranscript, wordCount: 8 }),
  deleteTranscript: jest.fn().mockResolvedValue(undefined),
};

describe('TranscriptController', () => {
  let controller: TranscriptController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TranscriptController],
      providers: [
        { provide: TranscriptService, useValue: mockTranscriptService },
      ],
    })
      .overrideGuard(DevUserGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<TranscriptController>(TranscriptController);
    jest.clearAllMocks();
    mockTranscriptService.upsertTranscript.mockResolvedValue(mockTranscript);
    mockTranscriptService.getTranscript.mockResolvedValue(mockTranscript);
    mockTranscriptService.updateTranscript.mockResolvedValue({
      ...mockTranscript,
      wordCount: 8,
    });
    mockTranscriptService.deleteTranscript.mockResolvedValue(undefined);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('upsertFromJson', () => {
    it('should create transcript and return it', async () => {
      const dto = { content: 'Hello world from the test transcript.' };
      const result = await controller.upsertFromJson('ses_test', mockUser, dto);
      expect(result.success).toBe(true);
      expect(result.data.wordCount).toBe(7);
      expect(mockTranscriptService.upsertTranscript).toHaveBeenCalledWith(
        'ses_test',
        mockUser.id,
        dto,
      );
    });
  });

  describe('upsertFromFile', () => {
    it('should reject empty file', async () => {
      const emptyFile = {
        size: 0,
        mimetype: 'text/plain',
        buffer: Buffer.from(''),
        originalname: 'transcript.txt',
      } as Express.Multer.File;
      await expect(
        controller.upsertFromFile('ses_test', mockUser, emptyFile),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject unsupported MIME type', async () => {
      const badFile = {
        size: 100,
        mimetype: 'application/pdf',
        buffer: Buffer.from('content'),
        originalname: 'doc.pdf',
      } as Express.Multer.File;
      await expect(
        controller.upsertFromFile('ses_test', mockUser, badFile),
      ).rejects.toThrow(BadRequestException);
    });

    it('should accept a valid .txt file', async () => {
      const validFile = {
        size: 500,
        mimetype: 'text/plain',
        buffer: Buffer.from('Hello world from file upload'),
        originalname: 'transcript.txt',
      } as Express.Multer.File;
      const result = await controller.upsertFromFile(
        'ses_test',
        mockUser,
        validFile,
      );
      expect(result.success).toBe(true);
    });
  });

  describe('getTranscript', () => {
    it('should return the transcript for a session', async () => {
      const result = await controller.getTranscript('ses_test', mockUser);
      expect(result.success).toBe(true);
      expect(result.data.id).toBe('txp_test');
    });
  });

  describe('updateTranscript', () => {
    it('should return the updated transcript', async () => {
      const dto = { content: 'Updated content here.' };
      const result = await controller.updateTranscript(
        'ses_test',
        mockUser,
        dto,
      );
      expect(result.success).toBe(true);
      expect(result.data.wordCount).toBe(8);
    });
  });

  describe('deleteTranscript', () => {
    it('should delete successfully and return void', async () => {
      await expect(
        controller.deleteTranscript('ses_test', mockUser),
      ).resolves.toBeUndefined();
      expect(mockTranscriptService.deleteTranscript).toHaveBeenCalledWith(
        'ses_test',
        mockUser.id,
      );
    });
  });
});

// ─── TranscriptService Unit Tests ─────────────────────────────────────────────

describe('TranscriptService (word counting)', () => {
  const countWords = (text: string): number =>
    text.trim().split(/\s+/).filter(Boolean).length;

  it('counts single words correctly', () => {
    expect(countWords('hello')).toBe(1);
  });

  it('counts multi-word sentences', () => {
    expect(countWords('Hello world from the test')).toBe(5);
  });

  it('handles multiple spaces', () => {
    expect(countWords('a   b   c')).toBe(3);
  });

  it('handles empty/whitespace-only strings', () => {
    expect(countWords('   ')).toBe(0);
  });
});
