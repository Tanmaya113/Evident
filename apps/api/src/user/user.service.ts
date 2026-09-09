import { Injectable, NotFoundException } from '@nestjs/common';
import { UserSettings, PrivacyProfile, Prisma } from '@evident/database';

import { UserRepository, UserWithRelations } from './user.repository';
import {
  UpdateUserDto,
  UpdateUserSettingsDto,
  UpdatePrivacyProfileDto,
} from './dtos';

@Injectable()
export class UserService {
  constructor(private readonly userRepository: UserRepository) {}

  /**
   * Temporary development method to retrieve or seed the mock user 'developer@evident.local'.
   */
  async getOrCreateDevUser(): Promise<UserWithRelations> {
    const email = 'developer@evident.local';
    const user = await this.userRepository.findByEmail(email);
    if (!user) {
      throw new NotFoundException(
        `Mock development user '${email}' not found. Please run the database seeding command.`,
      );
    }
    return user;
  }

  /**
   * Get user profile details by User ID.
   */
  async getMe(userId: string): Promise<UserWithRelations> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }
    return user;
  }

  /**
   * Update user profile details.
   */
  async updateMe(
    userId: string,
    data: UpdateUserDto,
  ): Promise<UserWithRelations> {
    await this.getMe(userId); // check existence
    const updateData: Prisma.UserUpdateInput = {};
    if (data.displayName !== undefined) {
      updateData['displayName'] = data.displayName;
    }
    if (data.avatarUrl !== undefined) {
      updateData['avatarUrl'] = data.avatarUrl;
    }
    return this.userRepository.updateUser(userId, updateData);
  }

  /**
   * Get settings for a specific user.
   */
  async getSettings(userId: string): Promise<UserSettings> {
    const settings = await this.userRepository.findSettingsByUserId(userId);
    if (!settings) {
      throw new NotFoundException(`Settings not found for user ${userId}`);
    }
    return settings;
  }

  /**
   * Update user settings.
   */
  async updateSettings(
    userId: string,
    data: UpdateUserSettingsDto,
  ): Promise<UserSettings> {
    await this.getSettings(userId); // check existence
    const updateData: Prisma.UserSettingsUpdateInput = {};
    if (data.language !== undefined) {
      updateData['language'] = data.language;
    }
    if (data.theme !== undefined) {
      updateData['theme'] = data.theme;
    }
    if (data.defaultAIProvider !== undefined) {
      updateData['defaultAIProvider'] = data.defaultAIProvider;
    }
    if (data.notificationsEnabled !== undefined) {
      updateData['notificationsEnabled'] = data.notificationsEnabled;
    }
    if (data.timeZone !== undefined) {
      updateData['timeZone'] = data.timeZone;
    }
    return this.userRepository.updateSettings(userId, updateData);
  }

  /**
   * Get privacy profile for a specific user.
   */
  async getPrivacyProfile(userId: string): Promise<PrivacyProfile> {
    const privacy =
      await this.userRepository.findPrivacyProfileByUserId(userId);
    if (!privacy) {
      throw new NotFoundException(
        `Privacy profile not found for user ${userId}`,
      );
    }
    return privacy;
  }

  /**
   * Update user privacy profile.
   */
  async updatePrivacyProfile(
    userId: string,
    data: UpdatePrivacyProfileDto,
  ): Promise<PrivacyProfile> {
    await this.getPrivacyProfile(userId); // check existence
    const updateData: Prisma.PrivacyProfileUpdateInput = {};
    if (data.saveRecordings !== undefined) {
      updateData['saveRecordings'] = data.saveRecordings;
    }
    if (data.saveTranscripts !== undefined) {
      updateData['saveTranscripts'] = data.saveTranscripts;
    }
    if (data.analyticsConsent !== undefined) {
      updateData['analyticsConsent'] = data.analyticsConsent;
    }
    if (data.retentionDays !== undefined) {
      updateData['retentionDays'] = data.retentionDays;
    }
    return this.userRepository.updatePrivacyProfile(userId, updateData);
  }
}
