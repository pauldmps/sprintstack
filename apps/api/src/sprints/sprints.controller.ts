import { Controller, Get, Post } from '@nestjs/common';
import type { z } from 'zod';
import { uuidSchema } from '@/common.schema';
import { orNotFound } from '@/or-not-found';
import { ZodBody, ZodParam } from '@/zod-validation.pipe';
import { createSprintSchema } from './sprints.schema';
import { SprintsService } from './sprints.service';

@Controller()
export class SprintsController {
  constructor(private readonly sprintsService: SprintsService) {}

  @Get('projects/:projectId/sprints')
  list(@ZodParam('projectId', uuidSchema) projectId: string) {
    return this.sprintsService.findAllByProjectId(projectId);
  }

  /** The running sprint; 404 when none is. */
  @Get('projects/:projectId/sprints/current')
  current(@ZodParam('projectId', uuidSchema) projectId: string) {
    return orNotFound(
      this.sprintsService.findCurrentByProjectId(projectId),
      'No sprint is running.',
    );
  }

  @Post('projects/:projectId/sprints')
  create(
    @ZodParam('projectId', uuidSchema) projectId: string,
    @ZodBody(createSprintSchema) { name, startDate, endDate }: z.output<typeof createSprintSchema>,
  ) {
    return this.sprintsService.create(projectId, name, startDate, endDate);
  }

  @Get('sprints/:id')
  getById(@ZodParam('id', uuidSchema) id: string) {
    return orNotFound(this.sprintsService.findById(id), 'Sprint not found.');
  }
}
