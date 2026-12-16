import { Controller, Get } from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import { pageSizeSchema, uuidSchema } from '@/common.schema';
import { ZodParam, ZodQuery } from '@/zod-validation.pipe';
import type { Auth } from '../auth/auth';
import { ActivityService, DEFAULT_ACTIVITY_PAGE_SIZE } from './activity.service';

@Controller('projects/:projectId/activity')
export class ActivityController {
  constructor(private readonly activityService: ActivityService) {}

  /**
   * Recent activity in a project, newest first. `first` is the page size, at most 50; `after` is
   * the id of the last activity of the previous page.
   */
  @Get()
  list(
    @Session() session: UserSession<Auth>,
    @ZodParam('projectId', uuidSchema) projectId: string,
    @ZodQuery('first', pageSizeSchema(DEFAULT_ACTIVITY_PAGE_SIZE)) first: number,
    @ZodQuery('after', uuidSchema.optional()) after?: string,
  ) {
    const { activeOrganizationId } = session.session;
    if (!activeOrganizationId) return [];
    return this.activityService.getAllByProjectId(
      activeOrganizationId,
      session.user.id,
      projectId,
      { first, after },
    );
  }
}
