import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { memoryStorage } from 'multer';
import { ApiResponse, MediaFileDto, MediaType } from '@evident/shared';
import type { MediaFile } from '@evident/database';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser, RequestUser } from '../user/current-user.decorator';

import { MediaService } from './media.service';

@ApiTags('media')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller({ path: 'sessions/:sessionId/media', version: '1' })
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  // ─── POST /sessions/:sessionId/media ──────────────────────────────────────

  @Post()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Upload media file',
    description:
      'Upload an audio or video file (.mp3, .wav, .m4a, .mp4, .mov) up to 50 MB. ' +
      'Stores the file on disk and persists metadata in the database.',
  })
  @ApiCreatedResponse({
    description: 'Media file uploaded and metadata persisted.',
  })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB hard limit at Multer layer
    }),
  )
  async uploadMedia(
    @Param('sessionId') sessionId: string,
    @CurrentUser() user: RequestUser,
    @UploadedFile() file: Express.Multer.File,
  ): Promise<ApiResponse<MediaFileDto>> {
    const mediaFile = await this.mediaService.uploadMedia(
      sessionId,
      user.id,
      file,
    );
    return { success: true, data: this.toDto(mediaFile) };
  }

  // ─── GET /sessions/:sessionId/media ───────────────────────────────────────

  @Get()
  @ApiOperation({
    summary: 'List media files',
    description: 'Returns all media files uploaded to the session.',
  })
  @ApiOkResponse({ description: 'Media files listed.' })
  @ApiParam({ name: 'sessionId', description: 'Session ID' })
  async listMedia(
    @Param('sessionId') sessionId: string,
    @CurrentUser() user: RequestUser,
  ): Promise<ApiResponse<MediaFileDto[]>> {
    const files = await this.mediaService.listMedia(sessionId, user.id);
    return { success: true, data: files.map((f) => this.toDto(f)) };
  }

  // ─── DELETE /sessions/:sessionId/media/:mediaId ────────────────────────────

  @Delete(':mediaId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete media file',
    description:
      'Removes the media file from storage and deletes its metadata.',
  })
  @ApiNoContentResponse({ description: 'Media file deleted.' })
  @ApiParam({ name: 'sessionId', description: 'Session ID' })
  @ApiParam({ name: 'mediaId', description: 'Media File ID' })
  async deleteMedia(
    @Param('sessionId') sessionId: string,
    @Param('mediaId') mediaId: string,
    @CurrentUser() user: RequestUser,
  ): Promise<void> {
    await this.mediaService.deleteMedia(sessionId, mediaId, user.id);
  }

  // ─── Mapper ────────────────────────────────────────────────────────────────

  private toDto(f: MediaFile): MediaFileDto {
    return {
      id: f.id,
      sessionId: f.sessionId,
      filename: f.filename,
      mimeType: f.mimeType,
      mediaType: f.mediaType as MediaType,
      sizeBytes: f.sizeBytes,
      durationSeconds: f.durationSeconds,
      storageKey: f.storageKey,
      uploadedAt: f.uploadedAt,
    };
  }
}
