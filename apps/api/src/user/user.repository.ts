import { Injectable } from '@nestjs/common';
import {
  prisma,
  Prisma,
  User,
  UserSettings,
  PrivacyProfile,
} from '@evident/database';

// Re-exported for the auth module (createUserWithPassword lives here so all
// user persistence stays in one place)

export type UserWithRelations = User & {
  settings: UserSettings | null;
  privacyProfile: PrivacyProfile | null;
};

@Injectable()
export class UserRepository {
  /**
   * Find a user by their email address, including settings and privacy profile.
   */
  async findByEmail(email: string): Promise<UserWithRelations | null> {
    return prisma.user.findUnique({
      where: { email },
      include: {
        settings: true,
        privacyProfile: true,
      },
    });
  }

  /**
   * Find a user by email including soft-deleted rows (auth login path —
   * deleted accounts must not be able to log in, and the service needs to
   * distinguish "unknown email" from "deleted" consistently).
   */
  async findByEmailIncludingDeleted(email: string): Promise<User | null> {
    return prisma.user.findFirst({
      where: { email },
    });
  }

  /**
   * Create a user (with default settings/privacy) storing a bcrypt password
   * hash. Used by the auth module registration flow.
   */
  async createUserWithPassword(data: {
    email: string;
    passwordHash: string;
    displayName: string | null;
  }): Promise<User> {
    return prisma.user.create({
      data: {
        email: data.email,
        passwordHash: data.passwordHash,
        displayName: data.displayName,
        settings: {
          create: {},
        },
        privacyProfile: {
          create: {},
        },
      },
    });
  }

  /**
   * Find a user by their unique ID, including settings and privacy profile.
   */
  async findById(id: string): Promise<UserWithRelations | null> {
    return prisma.user.findFirst({
      where: { id, deletedAt: null },
      include: {
        settings: true,
        privacyProfile: true,
      },
    });
  }

  /**
   * Update a user's basic profile details.
   */
  async updateUser(
    id: string,
    data: Prisma.UserUpdateInput,
  ): Promise<UserWithRelations> {
    return prisma.user.update({
      where: { id },
      data,
      include: {
        settings: true,
        privacyProfile: true,
      },
    });
  }

  /**
   * Find the user settings for a user ID.
   */
  async findSettingsByUserId(userId: string): Promise<UserSettings | null> {
    return prisma.userSettings.findUnique({
      where: { userId },
    });
  }

  /**
   * Update user settings.
   */
  async updateSettings(
    userId: string,
    data: Prisma.UserSettingsUpdateInput,
  ): Promise<UserSettings> {
    return prisma.userSettings.update({
      where: { userId },
      data,
    });
  }

  /**
   * Find the privacy profile for a user ID.
   */
  async findPrivacyProfileByUserId(
    userId: string,
  ): Promise<PrivacyProfile | null> {
    return prisma.privacyProfile.findUnique({
      where: { userId },
    });
  }

  /**
   * Update a user's privacy profile.
   */
  async updatePrivacyProfile(
    userId: string,
    data: Prisma.PrivacyProfileUpdateInput,
  ): Promise<PrivacyProfile> {
    return prisma.privacyProfile.update({
      where: { userId },
      data,
    });
  }
}
