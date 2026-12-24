import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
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

const Trim = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  );

export class CreateSessionDto implements ICreateSessionDto {
  @ApiProperty({
    description: 'Human-readable title for the session',
    minLength: 1,
    maxLength: 255,
    example: 'Presidential Debate 2026 Analysis',
  })
  @Trim()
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
  @Trim()
  @IsNotEmpty()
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
      'Target status transition. Only valid transitions are accepted: DRAFT→ACTIVE, ACTIVE→COMPLETED|FAILED, COMPLETED|FAILED→ARCHIVED, ARCHIVED→COMPLETED.',
    enum: SessionStatus,
  })
  @IsOptional()
  @IsEnum(SessionStatus)
  status?: SessionStatus;
}
