import { createHash, randomUUID } from 'crypto';

import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { Prisma, User } from '@evident/database';

import { UserRepository } from '../user/user.repository';

import {
  AuthResponseDto,
  ChangePasswordDto,
  LoginDto,
  RegisterDto,
} from './dtos';

const BCRYPT_ROUNDS = 12;

/** Valid hash of a random value; compared against when the account is unknown. */
const DUMMY_HASH = bcrypt.hashSync(randomUUID(), BCRYPT_ROUNDS);

/** Ties a token to the password it was issued under, without revealing it. */
export function passwordFingerprint(passwordHash: string | null): string {
  return createHash('sha256')
    .update(passwordHash ?? '')
    .digest('hex')
    .slice(0, 16);
}

/**
 * AuthService — Handles registration, login, and JWT issuance.
 *
 * Passwords are hashed with bcrypt (12 rounds). Tokens are signed HS256
 * JWTs carrying { sub: userId, email, pwd: password fingerprint }. The same JWT_SECRET must be set
 * on every environment (see JwtStrategy).
 */
@Injectable()
export class AuthService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    const email = dto.email.toLowerCase().trim();
    const existing = await this.userRepository.findByEmail(email);
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const user = await this.userRepository
      .createUserWithPassword({
        email,
        passwordHash,
        displayName: dto.displayName?.trim() || null,
      })
      .catch((err: unknown) => {
        // Two simultaneous registrations: the unique index decides
        if (
          err instanceof Prisma.PrismaClientKnownRequestError &&
          err.code === 'P2002'
        ) {
          throw new ConflictException(
            'An account with this email already exists',
          );
        }
        throw err;
      });

    return this.buildAuthResponse(user);
  }

  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const email = dto.email.toLowerCase().trim();
    // Include soft-deleted users in the lookup so deleted accounts cannot log in
    const user = await this.userRepository.findByEmailIncludingDeleted(email);
    if (!user?.passwordHash) {
      // Same message and same work for unknown email and wrong password, so
      // neither the response nor its timing reveals whether an account exists
      await bcrypt.compare(dto.password, DUMMY_HASH);
      throw new UnauthorizedException('Invalid email or password');
    }

    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }
    if (user.deletedAt) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.buildAuthResponse(user);
  }

  /** Throws unless the password is the account's current one. */
  async assertPassword(userId: string, password: string): Promise<User> {
    const user = await this.userRepository.findById(userId);
    const valid =
      user?.passwordHash && (await bcrypt.compare(password, user.passwordHash));
    if (!valid) {
      // Not a 401: the login itself is fine, and clients log out on a 401
      throw new BadRequestException('The current password is not correct');
    }
    return user;
  }

  /** Sets a new password; every token issued before stops working. */
  async changePassword(
    userId: string,
    dto: ChangePasswordDto,
  ): Promise<AuthResponseDto> {
    await this.assertPassword(userId, dto.currentPassword);
    const passwordHash = await bcrypt.hash(dto.newPassword, BCRYPT_ROUNDS);
    const user = await this.userRepository.updateUser(userId, { passwordHash });
    return this.buildAuthResponse(user);
  }

  private async buildAuthResponse(user: User): Promise<AuthResponseDto> {
    const payload = {
      sub: user.id,
      email: user.email,
      pwd: passwordFingerprint(user.passwordHash),
    };
    return {
      accessToken: await this.jwtService.signAsync(payload),
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
      },
    };
  }
}
