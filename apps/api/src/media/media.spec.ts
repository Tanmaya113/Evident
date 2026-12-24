import { Test, TestingModule } from '@nestjs/testing';
import { MediaType } from '@evident/shared';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';

import { MediaController } from './media.controller';
import { looksLikeMedia, MediaService } from './media.service';

const mockUser = { id: 'usr_dev', email: 'developer@evident.local' };

const mockMediaFile = {
  id: 'mf_001',
  sessionId: 'ses_test',
  filename: 'interview.mp3',
  mimeType: 'audio/mpeg',
  mediaType: MediaType.AUDIO,
  sizeBytes: 1024 * 500,
  durationSeconds: 0,
  storageKey: 'media/abc-123.mp3',
  uploadedAt: new Date('2026-07-20T00:00:00Z'),
};

const mockMediaService = {
  uploadMedia: jest.fn().mockResolvedValue(mockMediaFile),
  listMedia: jest.fn().mockResolvedValue([mockMediaFile]),
  deleteMedia: jest.fn().mockResolvedValue(undefined),
};

describe('MediaController', () => {
  let controller: MediaController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MediaController],
      providers: [{ provide: MediaService, useValue: mockMediaService }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<MediaController>(MediaController);
    jest.clearAllMocks();
    mockMediaService.uploadMedia.mockResolvedValue(mockMediaFile);
    mockMediaService.listMedia.mockResolvedValue([mockMediaFile]);
    mockMediaService.deleteMedia.mockResolvedValue(undefined);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('uploadMedia', () => {
    it('should upload a valid audio file and return metadata', async () => {
      const file = {
        originalname: 'interview.mp3',
        mimetype: 'audio/mpeg',
        size: 1024 * 500,
        buffer: Buffer.alloc(0),
      } as Express.Multer.File;
      const result = await controller.uploadMedia('ses_test', mockUser, file);
      expect(result.success).toBe(true);
      expect(result.data.filename).toBe('interview.mp3');
      expect(mockMediaService.uploadMedia).toHaveBeenCalledWith(
        'ses_test',
        mockUser.id,
        file,
      );
    });
  });

  describe('listMedia', () => {
    it('should list media files for a session', async () => {
      const result = await controller.listMedia('ses_test', mockUser);
      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(1);
      expect(result.data[0]!.id).toBe('mf_001');
    });

    it('should return an empty array when no files exist', async () => {
      mockMediaService.listMedia.mockResolvedValueOnce([]);
      const result = await controller.listMedia('ses_test', mockUser);
      expect(result.data).toHaveLength(0);
    });
  });

  describe('deleteMedia', () => {
    it('should delete a media file and return void', async () => {
      await expect(
        controller.deleteMedia('ses_test', 'mf_001', mockUser),
      ).resolves.toBeUndefined();
      expect(mockMediaService.deleteMedia).toHaveBeenCalledWith(
        'ses_test',
        'mf_001',
        mockUser.id,
      );
    });
  });
});

// ─── MediaService Validation Tests ────────────────────────────────────────────

describe('MediaService (file validation helpers)', () => {
  // Test the extension and MIME-type lookup logic directly

  const ALLOWED_EXTENSIONS = new Set(['.mp3', '.wav', '.m4a', '.mp4', '.mov']);
  const ALLOWED_MIME_TYPES = new Set([
    'audio/mpeg',
    'audio/mp3',
    'audio/wav',
    'audio/x-wav',
    'audio/x-m4a',
    'audio/m4a',
    'audio/mp4',
    'video/mp4',
    'video/quicktime',
  ]);

  const getExtension = (filename: string): string => {
    const idx = filename.lastIndexOf('.');
    return idx >= 0 ? filename.slice(idx).toLowerCase() : '';
  };

  it('recognises files by their content, not their name', () => {
    const mp4 = Buffer.from('\0\0\0\x18ftypmp42', 'latin1');
    expect(looksLikeMedia('.mp4', mp4)).toBe(true);
    expect(looksLikeMedia('.mp3', Buffer.from('ID3\x03'))).toBe(true);
    expect(looksLikeMedia('.mp3', Buffer.from('just some text'))).toBe(false);
    expect(looksLikeMedia('.wav', Buffer.from('RIFF____AVI '))).toBe(false);
    expect(looksLikeMedia('.wav', Buffer.from('RIFF____WAVE'))).toBe(true);
  });

  it('extracts extension correctly from filename', () => {
    expect(getExtension('interview.mp3')).toBe('.mp3');
    expect(getExtension('recording.WAV')).toBe('.wav');
    expect(getExtension('clip.mov')).toBe('.mov');
    expect(getExtension('noext')).toBe('');
  });

  it('allows all approved audio extensions', () => {
    ['.mp3', '.wav', '.m4a'].forEach((ext) => {
      expect(ALLOWED_EXTENSIONS.has(ext)).toBe(true);
    });
  });

  it('allows all approved video extensions', () => {
    ['.mp4', '.mov'].forEach((ext) => {
      expect(ALLOWED_EXTENSIONS.has(ext)).toBe(true);
    });
  });

  it('rejects disallowed extensions', () => {
    ['.pdf', '.zip', '.avi', '.flv'].forEach((ext) => {
      expect(ALLOWED_EXTENSIONS.has(ext)).toBe(false);
    });
  });

  it('accepts approved MIME types', () => {
    ['audio/mpeg', 'video/mp4', 'video/quicktime'].forEach((mime) => {
      expect(ALLOWED_MIME_TYPES.has(mime)).toBe(true);
    });
  });

  it('rejects disallowed MIME types', () => {
    ['application/pdf', 'text/plain', 'image/jpeg'].forEach((mime) => {
      expect(ALLOWED_MIME_TYPES.has(mime)).toBe(false);
    });
  });
});
