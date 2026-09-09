import { Injectable } from '@nestjs/common';
import { prisma, MediaFile, MediaType } from '@evident/database';

export interface CreateMediaFileData {
  sessionId: string;
  filename: string;
  mimeType: string;
  mediaType: MediaType;
  sizeBytes: number;
  storageKey: string;
}

@Injectable()
export class MediaRepository {
  /**
   * Persist a new media file metadata record.
   */
  async create(data: CreateMediaFileData): Promise<MediaFile> {
    return prisma.mediaFile.create({
      data: {
        session: { connect: { id: data.sessionId } },
        filename: data.filename,
        mimeType: data.mimeType,
        mediaType: data.mediaType,
        sizeBytes: data.sizeBytes,
        storageKey: data.storageKey,
      },
    });
  }

  /**
   * List all media files for a session.
   */
  async findAllBySessionId(sessionId: string): Promise<MediaFile[]> {
    return prisma.mediaFile.findMany({
      where: { sessionId },
      orderBy: { uploadedAt: 'desc' },
    });
  }

  /**
   * Find a single media file by its ID.
   */
  async findById(id: string): Promise<MediaFile | null> {
    return prisma.mediaFile.findUnique({ where: { id } });
  }

  /**
   * Delete a media file metadata record.
   */
  async delete(id: string): Promise<void> {
    await prisma.mediaFile.delete({ where: { id } });
  }
}
