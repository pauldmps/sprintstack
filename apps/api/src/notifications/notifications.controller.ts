import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  type MessageEvent,
  Post,
  Put,
  Sse,
} from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import { interval, map, merge, type Observable } from 'rxjs';
import { pageSizeSchema, uuidSchema } from '@/common.schema';
import { ZodBody, ZodParam, ZodQuery } from '@/zod-validation.pipe';
import type { Auth } from '../auth/auth';
import type { PushPlatform } from '../generated/prisma/enums';
import { fidSchema, markReadSchema, pushDeviceSchema } from './notifications.schema';
import { NotificationsService } from './notifications.service';
import { RedisPushService } from './redis-push.service';

// Under the idle timeouts of Cloudflare (100s) and most proxies, so quiet streams stay open.
const HEARTBEAT = 25_000;

/** The signed-in user's bell, its live updates, and the devices their pushes go to. */
@Controller('notifications')
export class NotificationsController {
  constructor(
    private readonly redisPush: RedisPushService,
    private readonly notificationsService: NotificationsService,
  ) {}

  /** Newest first. `after` is the last id already shown. */
  @Get()
  list(
    @Session() session: UserSession<Auth>,
    @ZodQuery('first', pageSizeSchema(20)) first: number,
    @ZodQuery('after', uuidSchema.optional()) after?: string,
  ) {
    return this.notificationsService.list(session.user.id, { first, after });
  }

  @Get('unread-count')
  async unreadCount(@Session() session: UserSession<Auth>) {
    return { count: await this.notificationsService.unreadCount(session.user.id) };
  }

  /** Marks these, or all without ids, read. Returns how many. */
  @Post('read')
  @HttpCode(HttpStatus.OK)
  async markRead(
    @Session() session: UserSession<Auth>,
    @ZodBody(markReadSchema) ids: string[] | null | undefined,
  ) {
    return { count: await this.notificationsService.markRead(session.user.id, ids) };
  }

  /** Sends the user's pushes to this device (its Firebase Installation ID). */
  @Put('devices/:fid')
  @HttpCode(HttpStatus.NO_CONTENT)
  async registerPushDevice(
    @Session() session: UserSession<Auth>,
    @ZodParam('fid', fidSchema) fid: string,
    @ZodBody(pushDeviceSchema) { platform }: { platform: PushPlatform },
  ) {
    await this.notificationsService.registerDevice(session.user.id, fid, platform);
  }

  /** Stops pushes to this device. Call before signing out. */
  @Delete('devices/:fid')
  @HttpCode(HttpStatus.NO_CONTENT)
  async unregisterPushDevice(
    @Session() session: UserSession<Auth>,
    @ZodParam('fid', fidSchema) fid: string,
  ) {
    await this.notificationsService.unregisterDevice(session.user.id, fid);
  }

  /**
   * Server-sent events telling the signed-in user's tab that their bell changed: `created` or
   * `read`, plus a `ping` heartbeat. The browser reconnects by itself when the stream drops (on
   * deploys, or at Railway's request time limit); refetch then too, in case an event was missed.
   */
  @Sse('stream')
  stream(@Session() session: UserSession<Auth>): Observable<MessageEvent> {
    return merge(
      this.redisPush.stream(session.user.id).pipe(map((type) => ({ type, data: {} }))),
      interval(HEARTBEAT).pipe(map(() => ({ type: 'ping', data: {} }))),
    );
  }
}
