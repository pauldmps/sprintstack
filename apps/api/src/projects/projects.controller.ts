import { Controller, Get, Post } from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import { activeOrganizationOf } from '@/auth/active-organization';
import type { Auth } from '@/auth/auth';
import { uuidSchema } from '@/common.schema';
import { orNotFound } from '@/or-not-found';
import { ZodBody, ZodParam } from '@/zod-validation.pipe';
import { type CreateProject, createProjectSchema } from './projects.schema';
import { ProjectsService } from './projects.service';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  /** The viewer's projects in the active organization, for the project switcher. */
  @Get()
  list(@Session() session: UserSession<Auth>) {
    const { activeOrganizationId } = session.session;
    if (!activeOrganizationId) return [];
    return this.projectsService.listFor(activeOrganizationId, session.user.id);
  }

  /** Creates a project in the active organization, with the viewer as its admin. */
  @Post()
  create(
    @Session() session: UserSession<Auth>,
    @ZodBody(createProjectSchema) input: CreateProject,
  ) {
    return this.projectsService.create(activeOrganizationOf(session), session.user.id, input);
  }

  @Get(':id')
  getById(@Session() session: UserSession<Auth>, @ZodParam('id', uuidSchema) id: string) {
    return orNotFound(
      this.projectsService.getById(activeOrganizationOf(session), id, session.user.id),
      'Project not found.',
    );
  }
}
