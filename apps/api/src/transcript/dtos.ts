import { IsString, MaxLength, IsOptional } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Longest transcript accepted, matching the 2 MB file limit. */
const MAX_CHARS = 2 * 1024 * 1024;

/** PostgreSQL text cannot hold NUL characters. */
const StripNul = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.replaceAll('\0', '') : value,
  );

export class CreateTranscriptDto {
  @ApiProperty({
    description: 'The full text content of the transcript.',
    example: "Welcome to today's session. We will be discussing...",
  })
  @StripNul()
  @IsString()
  @MaxLength(MAX_CHARS)
  content!: string;

  @ApiPropertyOptional({
    description: 'BCP 47 language code for the transcript (e.g. "en", "hi").',
    example: 'en',
    maxLength: 10,
  })
  @IsString()
  @MaxLength(10)
  @IsOptional()
  language?: string;
}

export class UpdateTranscriptDto {
  @ApiPropertyOptional({
    description: 'Updated transcript text. Must not be empty if provided.',
    example: 'Updated content here...',
  })
  @StripNul()
  @IsString()
  @MaxLength(MAX_CHARS)
  @IsOptional()
  content?: string;

  @ApiPropertyOptional({
    description: 'Updated BCP 47 language code.',
    example: 'hi',
    maxLength: 10,
  })
  @IsString()
  @MaxLength(10)
  @IsOptional()
  language?: string | null;
}
