import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  AIProvider,
  Language,
  Theme,
  UpdatePrivacyProfileDto as IUpdatePrivacyProfileDto,
  UpdateUserDto as IUpdateUserDto,
  UpdateUserSettingsDto as IUpdateUserSettingsDto,
} from '@evident/shared';

export class UpdateUserDto implements IUpdateUserDto {
  @ApiPropertyOptional({
    description: 'Display name of the user',
    maxLength: 255,
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  displayName?: string;

  @ApiPropertyOptional({
    description: 'Avatar image URL',
    maxLength: 2048,
    nullable: true,
  })
  @IsOptional()
  @IsUrl()
  @MaxLength(2048)
  avatarUrl?: string | null;
}

export class UpdateUserSettingsDto implements IUpdateUserSettingsDto {
  @ApiPropertyOptional({ description: 'Language preference', enum: Language })
  @IsOptional()
  @IsEnum(Language)
  language?: Language;

  @ApiPropertyOptional({ description: 'UI Theme preference', enum: Theme })
  @IsOptional()
  @IsEnum(Theme)
  theme?: Theme;

  @ApiPropertyOptional({
    description: 'Default AI Provider for claims verification',
    enum: AIProvider,
  })
  @IsOptional()
  @IsEnum(AIProvider)
  defaultAIProvider?: AIProvider;

  @ApiPropertyOptional({ description: 'Whether notifications are enabled' })
  @IsOptional()
  @IsBoolean()
  notificationsEnabled?: boolean;

  @ApiPropertyOptional({
    description: 'IANA Timezone string',
    default: 'UTC',
    maxLength: 100,
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  timeZone?: string;
}

export class UpdatePrivacyProfileDto implements IUpdatePrivacyProfileDto {
  @ApiPropertyOptional({
    description: 'Whether to save audio recordings locally',
  })
  @IsOptional()
  @IsBoolean()
  saveRecordings?: boolean;

  @ApiPropertyOptional({ description: 'Whether to save text transcripts' })
  @IsOptional()
  @IsBoolean()
  saveTranscripts?: boolean;

  @ApiPropertyOptional({ description: 'Consent to analytical tracking' })
  @IsOptional()
  @IsBoolean()
  analyticsConsent?: boolean;

  @ApiPropertyOptional({
    description: 'Data retention days',
    minimum: 1,
    maximum: 3650,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(3650)
  retentionDays?: number;
}
