import { Controller, Get, Patch, Post } from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import type { z } from 'zod';
import type { Auth } from '@/auth/auth';
import { projectViewer } from '@/auth/project-access';
import { uuidSchema } from '@/common.schema';
import { orNotFound } from '@/or-not-found';
import { ZodBody, ZodParam } from '@/zod-validation.pipe';
import { changeSprintStateSchema, createSprintSchema } from './sprints.schema';
import { SprintsService } from './sprints.service';

@Controller()
export class SprintsController {
  constructor(private readonly sprintsService: SprintsService) {}

  @Get('projects/:projectId/sprints')
  list(
    @Session() session: UserSession<Auth>,
    @ZodParam('projectId', uuidSchema) projectId: string,
  ) {
    return this.sprintsService.list(projectViewer(session), projectId);
  }

  /** The running sprint; 404 when none is. */
  @Get('projects/:projectId/sprints/current')
  current(
    @Session() session: UserSession<Auth>,
    @ZodParam('projectId', uuidSchema) projectId: string,
  ) {
    return orNotFound(
      this.sprintsService.current(projectViewer(session), projectId),
      'No sprint is running.',
    );
  }

  @Post('projects/:projectId/sprints')
  create(
    @Session() session: UserSession<Auth>,
    @ZodParam('projectId', uuidSchema) projectId: string,
    @ZodBody(createSprintSchema) { name, startDate, endDate }: z.output<typeof createSprintSchema>,
  ) {
    return this.sprintsService.create(projectViewer(session), projectId, name, startDate, endDate);
  }

  @Get('sprints/:id')
  getById(@Session() session: UserSession<Auth>, @ZodParam('id', uuidSchema) id: string) {
    return orNotFound(
      this.sprintsService.findById(projectViewer(session), id),
      'Sprint not found.',
    );
  }

  @Patch('projects/:projectId/sprints/:id/state')
  changeState(
    @Session() session: UserSession<Auth>,
    @ZodParam('projectId', uuidSchema) projectId: string,
    @ZodParam('id', uuidSchema) id: string,
    @ZodBody(changeSprintStateSchema) { state }: z.output<typeof changeSprintStateSchema>,
  ) {
    return this.sprintsService.changeState(projectId, projectViewer(session), id, state);
  }
}
