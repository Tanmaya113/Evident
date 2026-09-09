import { Global, Module } from '@nestjs/common';

import { UserController } from './user.controller';
import { SettingsController } from './settings.controller';
import { PrivacyController } from './privacy.controller';
import { UserService } from './user.service';
import { UserRepository } from './user.repository';
import { DevUserGuard } from './dev-user.guard';

@Global()
@Module({
  controllers: [UserController, SettingsController, PrivacyController],
  providers: [UserService, UserRepository, DevUserGuard],
  exports: [UserService, UserRepository, DevUserGuard],
})
export class UserModule {}
