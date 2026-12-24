import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ApiResponse, SessionDto, TimelineEntryDto } from '@evident/shared';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser, RequestUser } from '../user/current-user.decorator';

import { SessionService } from './session.service';
import { CreateSessionDto, UpdateSessionDto } from './dtos';

@ApiTags('sessions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller({ path: 'sessions', version: '1' })
export class SessionController {
  constructor(private readonly sessionService: SessionService) {}

  // ─── POST /sessions ────────────────────────────────────────────────────────

  @Post()
  @ApiOperation({
    summary: 'Create a new session',
    description:
      'Creates a new verification session for the authenticated user. Sessions always start with DRAFT status.',
  })
  @ApiCreatedResponse({ description: 'Session created successfully.' })
  async createSession(
    @CurrentUser() user: RequestUser,
    @Body() dto: CreateSessionDto,
  ): Promise<ApiResponse<SessionDto>> {
    const session = await this.sessionService.createSession(user.id, dto);
    return { success: true, data: this.toDto(session) };
  }

  // ─── GET /sessions ─────────────────────────────────────────────────────────

  @Get()
  @ApiOperation({
    summary: 'List all sessions',
    description:
      'Returns all non-deleted sessions belonging to the current user.',
  })
  @ApiOkResponse({ description: 'Sessions listed successfully.' })
  async getSessions(
    @CurrentUser() user: RequestUser,
  ): Promise<ApiResponse<SessionDto[]>> {
    const sessions = await this.sessionService.getSessions(user.id);
    return { success: true, data: sessions.map((s) => this.toDto(s)) };
  }

  // ─── GET /sessions/:id ─────────────────────────────────────────────────────

  @Get(':id')
  @ApiOperation({
    summary: 'Get a session by ID',
    description:
      'Returns a single session. Fails if the session does not belong to the current user.',
  })
  @ApiParam({ name: 'id', description: 'Session CUID' })
  @ApiOkResponse({ description: 'Session retrieved successfully.' })
  async getSession(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
  ): Promise<ApiResponse<SessionDto>> {
    const session = await this.sessionService.getSession(id, user.id);
    return { success: true, data: this.toDto(session) };
  }

  // ─── PATCH /sessions/:id ───────────────────────────────────────────────────

  @Patch(':id')
  @ApiOperation({
    summary: 'Update a session',
    description:
      'Updates session title, description, or status. Status changes follow the approved state machine: ' +
      'DRAFT→ACTIVE, ACTIVE→COMPLETED|FAILED, COMPLETED|FAILED→ARCHIVED, ARCHIVED→COMPLETED.',
  })
  @ApiParam({ name: 'id', description: 'Session CUID' })
  @ApiOkResponse({ description: 'Session updated successfully.' })
  async updateSession(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body() dto: UpdateSessionDto,
  ): Promise<ApiResponse<SessionDto>> {
    const session = await this.sessionService.updateSession(id, user.id, dto);
    return { success: true, data: this.toDto(session) };
  }

  // ─── DELETE /sessions/:id ──────────────────────────────────────────────────

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete a session',
    description:
      'Permanently deletes the session with its transcript, claims and media files.',
  })
  @ApiParam({ name: 'id', description: 'Session CUID' })
  @ApiNoContentResponse({ description: 'Session deleted successfully.' })
  async deleteSession(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
  ): Promise<void> {
    await this.sessionService.deleteSession(id, user.id);
  }

  // ─── GET /sessions/:id/timeline ────────────────────────────────────────────

  @Get(':id/timeline')
  @ApiOperation({
    summary: 'Get session timeline',
    description:
      'Returns all chronologically ordered timeline entries for a session. ' +
      'Timeline entries are system-managed and cannot be created directly by clients.',
  })
  @ApiParam({ name: 'id', description: 'Session CUID' })
  @ApiOkResponse({ description: 'Timeline retrieved successfully.' })
  async getTimeline(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
  ): Promise<ApiResponse<TimelineEntryDto[]>> {
    const entries = await this.sessionService.getTimeline(id, user.id);
    return {
      success: true,
      data: entries.map((e) => ({
        id: e.id,
        sessionId: e.sessionId,
        timestamp: e.timestamp,
        eventType: e.eventType as TimelineEntryDto['eventType'],
        message: e.message,
        createdAt: e.createdAt,
      })),
    };
  }

  // ─── Private Mapper ────────────────────────────────────────────────────────

  private toDto(session: {
    id: string;
    userId: string;
    title: string;
    description: string | null;
    sessionType: string;
    status: string;
    processingStatus?: string;
    processingProgress?: number;
    processingError?: string | null;
    startedAt: Date | null;
    completedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date | null;
  }): SessionDto {
    return {
      id: session.id,
      userId: session.userId,
      title: session.title,
      description: session.description ?? undefined,
      sessionType: session.sessionType as SessionDto['sessionType'],
      status: session.status as SessionDto['status'],
      processingStatus:
        (session.processingStatus as SessionDto['processingStatus']) ??
        ('IDLE' as SessionDto['processingStatus']),
      processingProgress: session.processingProgress ?? 0,
      processingError: session.processingError ?? undefined,
      startedAt: session.startedAt ?? undefined,
      completedAt: session.completedAt ?? undefined,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
      deletedAt: session.deletedAt ?? undefined,
    };
  }
}
