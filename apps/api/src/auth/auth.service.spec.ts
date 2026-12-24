import { Test } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import type { User } from '@evident/database';

import { UserRepository } from '../user/user.repository';

import { AuthService } from './auth.service';
import { LoginDto, RegisterDto } from './dtos';

/**
 * Unit tests for AuthService — registration, login, and token issuance.
 * bcrypt is aliased with a low cost factor so the suite stays fast.
 */

jest.mock('bcrypt', () => {
  const actual = jest.requireActual<typeof bcrypt>('bcrypt');
  return {
    ...actual,
    hash: (data: string, rounds: number) =>
      actual.hash(data, Math.min(rounds, 4)),
    hashSync: (data: string, rounds: number) =>
      actual.hashSync(data, Math.min(rounds, 4)),
  };
});

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 'u1',
    email: 'ada@example.com',
    passwordHash: null,
    displayName: 'Ada',
    avatarUrl: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
    ...overrides,
  };
}

describe('AuthService', () => {
  let service: AuthService;

  const mockUserRepository = {
    findByEmail: jest.fn().mockResolvedValue(null),
    findByEmailIncludingDeleted: jest.fn().mockResolvedValue(null),
    createUserWithPassword: jest.fn().mockResolvedValue(null),
  };

  const mockJwtService = {
    signAsync: jest.fn().mockResolvedValue('jwt-token-abc'),
  };

  const registerDto: RegisterDto = {
    email: 'ada@example.com',
    password: 'sup3r-secret!',
    displayName: 'Ada',
  };

  const loginDto: LoginDto = {
    email: 'ada@example.com',
    password: 'sup3r-secret!',
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    mockUserRepository.findByEmail.mockResolvedValue(null);
    mockUserRepository.findByEmailIncludingDeleted.mockResolvedValue(null);
    mockUserRepository.createUserWithPassword.mockResolvedValue(null);
    mockJwtService.signAsync.mockResolvedValue('jwt-token-abc');

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UserRepository, useValue: mockUserRepository },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    service = moduleRef.get(AuthService);
  });

  describe('register', () => {
    it('creates an account and returns a signed token', async () => {
      mockUserRepository.createUserWithPassword.mockResolvedValue(
        makeUser({ passwordHash: 'hashed' }),
      );

      const result = await service.register(registerDto);

      expect(result.accessToken).toBe('jwt-token-abc');
      expect(result.user.email).toBe('ada@example.com');
      expect(mockUserRepository.createUserWithPassword).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'ada@example.com',
          displayName: 'Ada',
        }),
      );
      const [[saved]] = mockUserRepository.createUserWithPassword.mock
        .calls as [[{ passwordHash: string }]];
      expect(saved.passwordHash).not.toBe(registerDto.password);
      expect(
        await bcrypt.compare(registerDto.password, saved.passwordHash),
      ).toBe(true);
    });

    it('normalizes the email to lowercase', async () => {
      mockUserRepository.createUserWithPassword.mockResolvedValue(makeUser());

      await service.register({ ...registerDto, email: 'ADA@Example.COM' });

      expect(mockUserRepository.createUserWithPassword).toHaveBeenCalledWith(
        expect.objectContaining({ email: 'ada@example.com' }),
      );
    });

    it('rejects duplicate emails with 409', async () => {
      mockUserRepository.findByEmail.mockResolvedValue(makeUser());

      await expect(service.register(registerDto)).rejects.toThrow(
        ConflictException,
      );
      expect(mockUserRepository.createUserWithPassword).not.toHaveBeenCalled();
    });

    it('does not leak the password hash in the response', async () => {
      mockUserRepository.createUserWithPassword.mockResolvedValue(
        makeUser({ passwordHash: 'super-secret-hash' }),
      );

      const result = await service.register(registerDto);
      expect(JSON.stringify(result)).not.toContain('super-secret-hash');
    });
  });

  describe('login', () => {
    it('returns a token for valid credentials', async () => {
      const passwordHash = await bcrypt.hash(loginDto.password, 4);
      mockUserRepository.findByEmailIncludingDeleted.mockResolvedValue(
        makeUser({ passwordHash }),
      );

      const result = await service.login(loginDto);

      expect(result.accessToken).toBe('jwt-token-abc');
      expect(result.user.id).toBe('u1');
    });

    it('rejects an unknown email without revealing it', async () => {
      mockUserRepository.findByEmailIncludingDeleted.mockResolvedValue(null);

      await expect(service.login(loginDto)).rejects.toThrow(
        new UnauthorizedException('Invalid email or password'),
      );
    });

    it('rejects a wrong password', async () => {
      const passwordHash = await bcrypt.hash('different-password', 4);
      mockUserRepository.findByEmailIncludingDeleted.mockResolvedValue(
        makeUser({ passwordHash }),
      );

      await expect(service.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('rejects an account without a password hash (dev-seeded user)', async () => {
      mockUserRepository.findByEmailIncludingDeleted.mockResolvedValue(
        makeUser({ passwordHash: null }),
      );

      await expect(service.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('rejects a soft-deleted account', async () => {
      const passwordHash = await bcrypt.hash(loginDto.password, 4);
      mockUserRepository.findByEmailIncludingDeleted.mockResolvedValue(
        makeUser({ passwordHash, deletedAt: new Date() }),
      );

      await expect(service.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('signs a payload containing sub and email', async () => {
      const passwordHash = await bcrypt.hash(loginDto.password, 4);
      mockUserRepository.findByEmailIncludingDeleted.mockResolvedValue(
        makeUser({ passwordHash }),
      );

      await service.login(loginDto);

      expect(mockJwtService.signAsync).toHaveBeenCalledWith({
        sub: 'u1',
        email: 'ada@example.com',
        pwd: expect.any(String) as string,
      });
    });
  });
});
