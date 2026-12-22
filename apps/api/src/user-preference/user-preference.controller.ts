import { Controller, Get, Patch, Post } from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import type { Auth } from '@/auth/auth';
import { projectViewer, requireProject } from '@/auth/project-access';
import { uuidSchema } from '@/common.schema';
import { orNotFound } from '@/or-not-found';
import { PrismaService } from '@/prisma/prisma.service';
import { ZodBody, ZodParam } from '@/zod-validation.pipe';
import { type UserPreferenceFields, userPreferenceSchema } from './user-preference.schema';
import { UserPreferenceService } from './user-preference.service';

/** The viewer's own preferences for a project. */
@Controller('projects/:projectId/preferences')
export class UserPreferenceController {
  constructor(
    private readonly userPreferenceService: UserPreferenceService,
    private readonly prisma: PrismaService,
  ) {}

  @Get()
  async get(
    @Session() session: UserSession<Auth>,
    @ZodParam('projectId', uuidSchema) projectId: string,
  ) {
    await requireProject(this.prisma, projectViewer(session), projectId);
    return orNotFound(
      this.userPreferenceService.getUserPreferences(session.user.id, projectId),
      'No preferences saved for this project yet.',
    );
  }

  @Post()
  async create(
    @Session() session: UserSession<Auth>,
    @ZodParam('projectId', uuidSchema) projectId: string,
    @ZodBody(userPreferenceSchema) input: UserPreferenceFields,
  ) {
    await requireProject(this.prisma, projectViewer(session), projectId);
    return this.userPreferenceService.createUserPreferences(session.user.id, projectId, input);
  }

  /** Only the fields sent change; creates the preferences if there are none yet. */
  @Patch()
  async update(
    @Session() session: UserSession<Auth>,
    @ZodParam('projectId', uuidSchema) projectId: string,
    @ZodBody(userPreferenceSchema) input: UserPreferenceFields,
  ) {
    await requireProject(this.prisma, projectViewer(session), projectId);
    return this.userPreferenceService.updateUserPreferences(session.user.id, projectId, input);
  }
}
