import {
  ExecutionContext,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

import { UserService } from '../user/user.service';
import { RequestUser } from '../user/current-user.decorator';

import { passwordFingerprint } from './auth.service';

/**
 * JwtAuthGuard — Production authentication guard.
 *
 * Verifies the bearer JWT (via JwtStrategy), then confirms the user still
 * exists in the database so deleted/revoked accounts cannot keep using
 * previously issued tokens.
 *
 * When DEV_AUTH=true (dev/test only), the guard falls back to the seeded
 * developer user so existing workflows keep working without logging in.
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly userService: UserService) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (process.env['DEV_AUTH'] === 'true') {
      if (
        process.env['NODE_ENV'] === 'production' &&
        process.env['ALLOW_DEV_AUTH_IN_PROD'] !== 'true'
      ) {
        throw new Error(
          '[Security Exception] DEV_AUTH=true is not allowed in production!',
        );
      }
      return this.bindDevUser(context);
    }

    const authed = (await super.canActivate(context)) as boolean;
    if (!authed) return false;

    // Re-check the account still exists (tokens outlive user deletion)
    const request = context
      .switchToHttp()
      .getRequest<{ user?: RequestUser & { pwd?: string } }>();
    const payloadUser = request.user;
    if (!payloadUser?.id)
      throw new UnauthorizedException('Invalid token payload');

    // 401 (not 404) so clients drop the token and return to the login page
    const user = await this.userService
      .getMe(payloadUser.id)
      .catch((err: unknown) => {
        if (err instanceof NotFoundException) {
          throw new UnauthorizedException('Account no longer exists');
        }
        throw err;
      });
    if (
      payloadUser.pwd !== undefined &&
      payloadUser.pwd !== passwordFingerprint(user.passwordHash)
    ) {
      throw new UnauthorizedException('The password was changed. Log in again');
    }
    request.user = { id: user.id, email: user.email };
    return true;
  }

  private async bindDevUser(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{ user?: RequestUser }>();
    const user = await this.userService.getOrCreateDevUser();
    request.user = { id: user.id, email: user.email };
    return true;
  }
}
