import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import {
  CreateSessionDto as ICreateSessionDto,
  UpdateSessionDto as IUpdateSessionDto,
  SessionType,
  SessionStatus,
} from '@evident/shared';

export class CreateSessionDto implements ICreateSessionDto {
  @ApiProperty({
    description: 'Human-readable title for the session',
    minLength: 1,
    maxLength: 255,
    example: 'Presidential Debate 2026 Analysis',
  })
  @IsNotEmpty()
  @IsString()
  @MaxLength(255)
  title!: string;

  @ApiPropertyOptional({
    description: 'Optional longer description or notes for this session',
    maxLength: 1000,
    example: 'Fact-checking claims from the second presidential debate.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiProperty({
    description: 'The type of analysis this session performs',
    enum: SessionType,
    example: SessionType.LIVE,
  })
  @IsEnum(SessionType)
  sessionType!: SessionType;
}

export class UpdateSessionDto implements IUpdateSessionDto {
  @ApiPropertyOptional({
    description: 'Updated title for the session',
    minLength: 1,
    maxLength: 255,
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  title?: string;

  @ApiPropertyOptional({
    description: 'Updated description',
    maxLength: 1000,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string | null;

  @ApiPropertyOptional({
    description:
      'Target status transition. Only valid transitions are accepted: DRAFT→ACTIVE, ACTIVE→COMPLETED, ACTIVE→FAILED, COMPLETED→ARCHIVED.',
    enum: SessionStatus,
  })
  @IsOptional()
  @IsEnum(SessionStatus)
  status?: SessionStatus;
}
