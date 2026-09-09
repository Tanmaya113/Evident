import { IsString, MaxLength, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateTranscriptDto {
  @ApiProperty({
    description: 'The full text content of the transcript.',
    example: "Welcome to today's session. We will be discussing...",
  })
  @IsString()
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
  @IsString()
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
