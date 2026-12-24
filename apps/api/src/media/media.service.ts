import {
  Injectable,
  Inject,
  BadRequestException,
  ConflictException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { MediaFile, MediaType } from '@evident/database';
import { isBusy, TimelineEventType, SessionStatus } from '@evident/shared';

import { SessionService } from '../session/session.service';
import { StorageProvider } from '../storage/storage.types';
import { JobQueueService } from '../queue/job-queue.service';

import { MediaRepository } from './media.repository';

// ─── Media Upload Constraints ─────────────────────────────────────────────────

/** Maximum allowed file size: 50 MB */
const MEDIA_MAX_BYTES = 50 * 1024 * 1024;

/** Allowed MIME types mapped to their MediaType classification */
const ALLOWED_MEDIA_TYPES = new Map<string, MediaType>([
  ['audio/mpeg', MediaType.AUDIO],
  ['audio/mp3', MediaType.AUDIO],
  ['audio/wav', MediaType.AUDIO],
  ['audio/x-wav', MediaType.AUDIO],
  ['audio/x-m4a', MediaType.AUDIO],
  ['audio/m4a', MediaType.AUDIO],
  ['audio/mp4', MediaType.AUDIO],
  ['video/mp4', MediaType.VIDEO],
  ['video/quicktime', MediaType.VIDEO],
]);

/** Allowed file extensions for double validation */
const ALLOWED_EXTENSIONS = new Set(['.mp3', '.wav', '.m4a', '.mp4', '.mov']);

/** Check the first bytes, because names and MIME types are easy to get wrong. */
export function looksLikeMedia(ext: string, data: Buffer): boolean {
  const tag = (from: number) => data.toString('latin1', from, from + 4);
  if (ext === '.wav') return tag(0) === 'RIFF' && tag(8) === 'WAVE';
  if (ext === '.mp3') {
    return (
      tag(0).startsWith('ID3') ||
      (data[0] === 0xff && ((data[1] ?? 0) & 0xe0) === 0xe0)
    );
  }
  // .m4a, .mp4 and .mov share one container; old .mov files lack "ftyp"
  return ['ftyp', 'moov', 'mdat', 'wide', 'free', 'skip'].includes(tag(4));
}

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  constructor(
    private readonly mediaRepository: MediaRepository,
    private readonly sessionService: SessionService,
    private readonly jobQueueService: JobQueueService,
    @Inject('STORAGE_PROVIDER') private readonly storage: StorageProvider,
  ) {}

  /**
   * Upload a media file to storage and persist metadata.
   * Validates MIME type, extension, and size before accepting.
   */
  async uploadMedia(
    sessionId: string,
    userId: string,
    file: Express.Multer.File,
  ): Promise<MediaFile> {
    const session = await this.sessionService.getSession(sessionId, userId);
    this.assertSessionAcceptsMedia(session.status as SessionStatus);
    if (isBusy(session.processingStatus)) {
      throw new ConflictException(
        'Wait until the current file has been processed before adding another.',
      );
    }

    // ─── Validate file ──────────────────────────────────────────────────────
    if (!file || file.size === 0) {
      throw new BadRequestException('No file provided or file is empty.');
    }

    if (file.size > MEDIA_MAX_BYTES) {
      throw new BadRequestException(
        `File too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Maximum allowed is 50 MB.`,
      );
    }

    const ext = this.getExtension(file.originalname);
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      throw new BadRequestException(
        `Unsupported file extension "${ext}". Allowed: ${[...ALLOWED_EXTENSIONS].join(', ')}`,
      );
    }

    const mediaType = ALLOWED_MEDIA_TYPES.get(file.mimetype);
    if (!mediaType) {
      throw new BadRequestException(
        `Unsupported MIME type "${file.mimetype}". Upload .mp3, .wav, .m4a, .mp4, or .mov files.`,
      );
    }

    if (!looksLikeMedia(ext, file.buffer)) {
      throw new BadRequestException(
        `This file is damaged or not really a ${ext} file.`,
      );
    }

    // ─── Store file and persist metadata ───────────────────────────────────
    const storageKey = await this.storage.upload(file, 'media');

    const mediaFile = await this.mediaRepository.create({
      sessionId,
      filename: file.originalname,
      mimeType: file.mimetype,
      mediaType,
      sizeBytes: file.size,
      storageKey,
    });

    await this.sessionService.addTimelineEntry(
      sessionId,
      TimelineEventType.MEDIA_UPLOADED,
      `Media file "${file.originalname}" uploaded (${(file.size / 1024).toFixed(0)} KB, ${mediaType}).`,
    );

    this.logger.log(`Media uploaded for session ${sessionId}: ${storageKey}`);

    // ─── Auto-trigger Transcription Pipeline for Audio/Video ───────────────
    if (mediaType === MediaType.AUDIO || mediaType === MediaType.VIDEO) {
      try {
        await this.jobQueueService.enqueueTranscription({
          sessionId,
          userId,
          mediaFileId: mediaFile.id,
          storageKey,
        });
      } catch (err) {
        // Another job got in first: do not keep a file nobody will process
        await this.storage.delete(storageKey);
        await this.mediaRepository.delete(mediaFile.id);
        throw err;
      }
    }

    return mediaFile;
  }

  /**
   * List all media files for a session, enforcing ownership.
   */
  async listMedia(sessionId: string, userId: string): Promise<MediaFile[]> {
    await this.sessionService.getSession(sessionId, userId); // ownership check
    return this.mediaRepository.findAllBySessionId(sessionId);
  }

  /**
   * Delete a media file by ID, enforcing session ownership.
   */
  async deleteMedia(
    sessionId: string,
    mediaId: string,
    userId: string,
  ): Promise<void> {
    const session = await this.sessionService.getSession(sessionId, userId);
    if (session.processingStatus === 'TRANSCRIBING') {
      throw new ConflictException('This file is still being transcribed.');
    }

    const mediaFile = await this.mediaRepository.findById(mediaId);
    if (!mediaFile) {
      throw new NotFoundException(`Media file ${mediaId} not found.`);
    }
    if (mediaFile.sessionId !== sessionId) {
      throw new NotFoundException(
        `Media file ${mediaId} does not belong to session ${sessionId}.`,
      );
    }

    await this.storage.delete(mediaFile.storageKey);
    await this.mediaRepository.delete(mediaId);

    await this.sessionService.addTimelineEntry(
      sessionId,
      TimelineEventType.MEDIA_REMOVED,
      `Media file "${mediaFile.filename}" removed.`,
    );
  }

  // ─── Private helpers ────────────────────────────────────────────────────────

  private getExtension(filename: string): string {
    const idx = filename.lastIndexOf('.');
    return idx >= 0 ? filename.slice(idx).toLowerCase() : '';
  }

  private assertSessionAcceptsMedia(status: SessionStatus): void {
    if (status === SessionStatus.ARCHIVED) {
      throw new BadRequestException(
        'Cannot upload media to an archived session.',
      );
    }
  }
}
