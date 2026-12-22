import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from '@thallesp/nestjs-better-auth';
import { ActivityModule } from './activity/activity.module.js';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { createAuth } from './auth/auth';
import { ViewerController } from './auth/viewer.controller';
import { JsonOnlyGuard } from './csrf/json-only.guard';
import { CsvParseModule } from './csv-parse/csv-parse.module';
import { ErrorReportingFilter } from './error-reporting.filter';
import { HealthController } from './health/health.controller';
import { NotificationsModule } from './notifications/notifications.module';
import { PrismaModule } from './prisma/prisma.module';
import { PrismaService } from './prisma/prisma.service';
import { ProjectInsightsController } from './project-insights/project-insights.controller';
import { ProjectInsightsService } from './project-insights/project-insights.service';
import { ProjectSettingsModule } from './project-settings/project-settings.module.js';
import { ProjectsModule } from './projects/projects.module';
import { RedisModule } from './redis/redis.module';
import { RobotsController } from './robots/robots.controller';
import { SprintsModule } from './sprints/sprints.module.js';
import { StorageModule } from './storage/storage.module.js';
import { TeamModule } from './team/team.module.js';
import { ClientThrottlerGuard } from './throttler/client-throttler.guard';
import { UserPreferenceModule } from './user-preference/user-preference.module.js';
import { UsersModule } from './users/users.module';
import { WorkItemsModule } from './work-items/work-items.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    // Backs @Cacheable and @CacheEvict (src/redis/cacheable.ts).
    RedisModule,
    // A backstop behind Cloudflare: 60 requests a minute per client IP on each route. Generous for
    // people, tight enough that one client can't flood the API or database.
    ThrottlerModule.forRoot({ throttlers: [{ ttl: 60_000, limit: 60 }] }),
    // Mounts Better Auth at /api/auth and registers a global AuthGuard: routes need a session
    // unless they're marked @AllowAnonymous() or @OptionalAuth().
    AuthModule.forRootAsync({
      inject: [PrismaService, ConfigService],
      useFactory: (prisma: PrismaService, config: ConfigService) => ({
        auth: createAuth(prisma, (key) => config.get<string>(key)),
      }),
    }),
    NotificationsModule,
    ProjectsModule,
    UsersModule,
    CsvParseModule,
    SprintsModule,
    StorageModule,
    WorkItemsModule,
    UserPreferenceModule,
    ActivityModule,
    ProjectSettingsModule,
    TeamModule,
  ],
  controllers: [
    AppController,
    HealthController,
    RobotsController,
    ViewerController,
    ProjectInsightsController,
  ],
  providers: [
    AppService,
    ProjectInsightsService,
    { provide: APP_GUARD, useClass: ClientThrottlerGuard },
    // Blocks simple cross-site requests, which cookie auth would otherwise let through.
    { provide: APP_GUARD, useClass: JsonOnlyGuard },
    { provide: APP_FILTER, useClass: ErrorReportingFilter },
  ],
})
export class AppModule {}
