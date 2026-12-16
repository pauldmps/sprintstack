import { Controller, Get } from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import type { Auth } from './auth';
import type { UserModel } from './user.model';

/** The signed-in user. Protected by the global AuthGuard, like every route without @AllowAnonymous. */
@Controller('viewer')
export class ViewerController {
  @Get()
  viewer(@Session() session: UserSession<Auth>): UserModel {
    const { user } = session;
    return { ...user, twoFactorEnabled: Boolean(user.twoFactorEnabled) };
  }
}
