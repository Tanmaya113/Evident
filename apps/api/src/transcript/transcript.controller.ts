import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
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
import { memoryStorage } from 'multer';
import { ApiResponse, TranscriptDto } from '@evident/shared';

import { DevUserGuard } from '../user/dev-user.guard';
import { CurrentUser, RequestUser } from '../user/current-user.decorator';

import { TranscriptService } from './transcript.service';
import { CreateTranscriptDto, UpdateTranscriptDto } from './dtos';

/** Allowed MIME types for transcript file uploads */
const TRANSCRIPT_MIME_TYPES = new Set([
  'text/plain',
  'text/markdown',
  'text/x-markdown',
]);
/** 2 MB limit for transcript file uploads */
const TRANSCRIPT_MAX_BYTES = 2 * 1024 * 1024;

@ApiTags('transcripts')
@ApiBearerAuth()
@UseGuards(DevUserGuard)
@Controller({ path: 'sessions/:sessionId/transcript', version: '1' })
export class TranscriptController {
  constructor(private readonly transcriptService: TranscriptService) {}

  // ─── POST /sessions/:sessionId/transcript (JSON body) ─────────────────────

  @Post()
  @ApiOperation({
    summary: 'Create or replace transcript (JSON)',
    description:
      'Creates or replaces the session transcript from a JSON body. A session can have at most one transcript — subsequent calls update the existing one.',
  })
  @ApiCreatedResponse({ description: 'Transcript created or updated.' })
  async upsertFromJson(
    @Param('sessionId') sessionId: string,
    @CurrentUser() user: RequestUser,
    @Body() dto: CreateTranscriptDto,
  ): Promise<ApiResponse<TranscriptDto>> {
    const transcript = await this.transcriptService.upsertTranscript(
      sessionId,
      user.id,
      dto,
    );
    return { success: true, data: this.toDto(transcript) };
  }

  // ─── POST /sessions/:sessionId/transcript/upload (multipart) ──────────────

  @Post('upload')
  @ApiOperation({
    summary: 'Create or replace transcript (file upload)',
    description:
      'Uploads a .txt or .md file (max 2 MB). Reads its content and stores it as the session transcript.',
  })
  @ApiCreatedResponse({
    description: 'Transcript created or updated from file.',
  })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: TRANSCRIPT_MAX_BYTES },
    }),
  )
  async upsertFromFile(
    @Param('sessionId') sessionId: string,
    @CurrentUser() user: RequestUser,
    @UploadedFile() file: Express.Multer.File,
  ): Promise<ApiResponse<TranscriptDto>> {
    if (!file) {
      throw new BadRequestException('No file provided.');
    }
    if (file.size === 0) {
      throw new BadRequestException('Uploaded file is empty.');
    }
    if (!TRANSCRIPT_MIME_TYPES.has(file.mimetype)) {
      throw new BadRequestException(
        `Unsupported file type "${file.mimetype}". Allowed: .txt, .md`,
      );
    }

    const content = file.buffer.toString('utf-8');
    const dto: CreateTranscriptDto = { content };
    const transcript = await this.transcriptService.upsertTranscript(
      sessionId,
      user.id,
      dto,
    );
    return { success: true, data: this.toDto(transcript) };
  }

  // ─── GET /sessions/:sessionId/transcript ──────────────────────────────────

  @Get()
  @ApiOperation({
    summary: 'Get session transcript',
    description: 'Returns the transcript for the session, if one exists.',
  })
  @ApiOkResponse({ description: 'Transcript returned.' })
  @ApiParam({ name: 'sessionId', description: 'Session ID' })
  async getTranscript(
    @Param('sessionId') sessionId: string,
    @CurrentUser() user: RequestUser,
  ): Promise<ApiResponse<TranscriptDto>> {
    const transcript = await this.transcriptService.getTranscript(
      sessionId,
      user.id,
    );
    return { success: true, data: this.toDto(transcript) };
  }

  // ─── PUT /sessions/:sessionId/transcript ──────────────────────────────────

  @Put()
  @ApiOperation({
    summary: 'Update session transcript',
    description:
      'Partially update the content or language of an existing transcript.',
  })
  @ApiOkResponse({ description: 'Transcript updated.' })
  async updateTranscript(
    @Param('sessionId') sessionId: string,
    @CurrentUser() user: RequestUser,
    @Body() dto: UpdateTranscriptDto,
  ): Promise<ApiResponse<TranscriptDto>> {
    const transcript = await this.transcriptService.updateTranscript(
      sessionId,
      user.id,
      dto,
    );
    return { success: true, data: this.toDto(transcript) };
  }

  // ─── DELETE /sessions/:sessionId/transcript ────────────────────────────────

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete session transcript',
    description: 'Removes the transcript from the session.',
  })
  @ApiNoContentResponse({ description: 'Transcript deleted.' })
  async deleteTranscript(
    @Param('sessionId') sessionId: string,
    @CurrentUser() user: RequestUser,
  ): Promise<void> {
    await this.transcriptService.deleteTranscript(sessionId, user.id);
  }

  // ─── Mapper ────────────────────────────────────────────────────────────────

  private toDto(t: {
    id: string;
    sessionId: string;
    content: string;
    language: string | null;
    wordCount: number;
    createdAt: Date;
    updatedAt: Date;
  }): TranscriptDto {
    return {
      id: t.id,
      sessionId: t.sessionId,
      content: t.content,
      language: t.language,
      wordCount: t.wordCount,
      createdAt: t.createdAt,
      updatedAt: t.updatedAt,
    };
  }
}
