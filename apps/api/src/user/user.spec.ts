import { Test } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { Language, Theme, AIProvider } from '@evident/shared';

import { UserController } from './user.controller';
import { SettingsController } from './settings.controller';
import { PrivacyController } from './privacy.controller';
import { UserService } from './user.service';
import { UserRepository } from './user.repository';

describe('User Module Unit Tests', () => {
  let userController: UserController;
  let settingsController: SettingsController;
  let privacyController: PrivacyController;
  let userService: UserService;

  const mockUser = {
    id: 'user-cuid',
    email: 'developer@evident.local',
    displayName: 'Developer',
    avatarUrl: 'https://avatar.url',
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
  };

  const mockSettings = {
    id: 'settings-cuid',
    userId: 'user-cuid',
    language: Language.EN,
    theme: Theme.SYSTEM,
    defaultAIProvider: AIProvider.OPENAI,
    notificationsEnabled: true,
    timeZone: 'UTC',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockPrivacy = {
    id: 'privacy-cuid',
    userId: 'user-cuid',
    saveRecordings: false,
    saveTranscripts: true,
    analyticsConsent: false,
    retentionDays: 30,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockUserRepository = {
    findByEmail: jest.fn().mockImplementation((email: string) => {
      if (email === 'developer@evident.local') return Promise.resolve(mockUser);
      return Promise.resolve(null);
    }),
    findById: jest.fn().mockImplementation((id: string) => {
      if (id === 'user-cuid') return Promise.resolve(mockUser);
      return Promise.resolve(null);
    }),
    updateUser: jest
      .fn()
      .mockImplementation((_id: string, data: Partial<typeof mockUser>) => {
        return Promise.resolve({ ...mockUser, ...data });
      }),
    findSettingsByUserId: jest.fn().mockImplementation((userId: string) => {
      if (userId === 'user-cuid') return Promise.resolve(mockSettings);
      return Promise.resolve(null);
    }),
    updateSettings: jest
      .fn()
      .mockImplementation(
        (_userId: string, data: Partial<typeof mockSettings>) => {
          return Promise.resolve({ ...mockSettings, ...data });
        },
      ),
    findPrivacyProfileByUserId: jest
      .fn()
      .mockImplementation((userId: string) => {
        if (userId === 'user-cuid') return Promise.resolve(mockPrivacy);
        return Promise.resolve(null);
      }),
    updatePrivacyProfile: jest
      .fn()
      .mockImplementation(
        (_userId: string, data: Partial<typeof mockPrivacy>) => {
          return Promise.resolve({ ...mockPrivacy, ...data });
        },
      ),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [UserController, SettingsController, PrivacyController],
      providers: [
        UserService,
        {
          provide: UserRepository,
          useValue: mockUserRepository,
        },
      ],
    }).compile();

    userController = moduleRef.get(UserController);
    settingsController = moduleRef.get(SettingsController);
    privacyController = moduleRef.get(PrivacyController);
    userService = moduleRef.get(UserService);
  });

  describe('UserService', () => {
    it('should be defined', () => {
      expect(userService).toBeDefined();
    });

    it('should get or create dev user successfully', async () => {
      const user = await userService.getOrCreateDevUser();
      expect(user.email).toBe('developer@evident.local');
    });

    it('should throw NotFoundException on getOrCreateDevUser if email not matching', async () => {
      mockUserRepository.findByEmail.mockReturnValueOnce(null);
      await expect(userService.getOrCreateDevUser()).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should get profile details successfully', async () => {
      const user = await userService.getMe('user-cuid');
      expect(user.id).toBe('user-cuid');
    });

    it('should throw NotFoundException if profile not found', async () => {
      await expect(userService.getMe('invalid-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('Controllers', () => {
    const mockReqUser = { id: 'user-cuid', email: 'developer@evident.local' };

    it('UserController.getMe should return user info', async () => {
      const response = await userController.getMe(mockReqUser);
      expect(response.success).toBe(true);
      expect(response.data.email).toBe('developer@evident.local');
    });

    it('UserController.updateMe should return updated user info', async () => {
      const response = await userController.updateMe(mockReqUser, {
        displayName: 'New Dev Name',
      });
      expect(response.success).toBe(true);
      expect(response.data.displayName).toBe('New Dev Name');
    });

    it('SettingsController.getSettings should return user preferences', async () => {
      const response = await settingsController.getSettings(mockReqUser);
      expect(response.success).toBe(true);
      expect(response.data.timeZone).toBe('UTC');
    });

    it('SettingsController.updateSettings should return updated preferences', async () => {
      const response = await settingsController.updateSettings(mockReqUser, {
        theme: Theme.DARK,
        timeZone: 'Asia/Kolkata',
      });
      expect(response.success).toBe(true);
      expect(response.data.theme).toBe(Theme.DARK);
      expect(response.data.timeZone).toBe('Asia/Kolkata');
    });

    it('PrivacyController.getPrivacy should return privacy profile', async () => {
      const response = await privacyController.getPrivacy(mockReqUser);
      expect(response.success).toBe(true);
      expect(response.data.saveTranscripts).toBe(true);
    });

    it('PrivacyController.updatePrivacy should return updated privacy settings', async () => {
      const response = await privacyController.updatePrivacy(mockReqUser, {
        saveRecordings: true,
        retentionDays: 90,
      });
      expect(response.success).toBe(true);
      expect(response.data.saveRecordings).toBe(true);
      expect(response.data.retentionDays).toBe(90);
    });
  });
});
