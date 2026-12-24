import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { RequestUser } from '../user/current-user.decorator';

export interface JwtPayload {
  sub: string;
  email: string;
  /** Missing in tokens issued before v2. */
  pwd?: string;
}

/**
 * JwtStrategy — Validates the bearer token on every guarded request.
 *
 * The signature is already verified by passport; the payload `sub` is the
 * user ID issued at login. User existence is checked in JwtAuthGuard's
 * database lookup so revoked/deleted users are rejected immediately.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
    });
  }

  validate(payload: JwtPayload): RequestUser & { pwd?: string } {
    // Whatever is returned here becomes request.user
    return {
      id: payload.sub,
      email: payload.email,
      ...(payload.pwd !== undefined && { pwd: payload.pwd }),
    };
  }
}
