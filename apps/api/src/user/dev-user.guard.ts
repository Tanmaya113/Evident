import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';

import { UserService } from './user.service';
import { RequestUser } from './current-user.decorator';

/**
 * DevUserGuard — Temporary authentication bypass guard for development.
 *
 * Checks if the server is in development or test mode, then retrieves the
 * seeded "developer@evident.local" user and binds it to the request.
 *
 * Replace this Guard with a secure passport JWT authentication guard in Sprint 3.
 */
@Injectable()
export class DevUserGuard implements CanActivate {
  constructor(private readonly userService: UserService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isDevelopment = process.env['NODE_ENV'] === 'development';
    const isTesting = process.env['NODE_ENV'] === 'test';

    // Prohibit execution in production
    if (!isDevelopment && !isTesting) {
      throw new Error(
        '[Security Exception] DevUserGuard is prohibited in production environments!',
      );
    }

    const request = context.switchToHttp().getRequest<{ user?: RequestUser }>();

    // Fetch and bind mock user
    const user = await this.userService.getOrCreateDevUser();
    request.user = {
      id: user.id,
      email: user.email,
    };

    return true;
  }
}
