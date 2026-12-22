import { Controller, Get } from '@nestjs/common';
import { ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import type { Auth } from '@/auth/auth';
import { projectViewer } from '@/auth/project-access';
import { uuidSchema } from '@/common.schema';
import { ZodParam } from '@/zod-validation.pipe';
import {
  capacityResponse,
  dashboardResponse,
  timelineResponse,
  velocityResponse,
} from './project-insights.openapi';
import { ProjectInsightsService } from './project-insights.service';

@ApiTags('Project insights')
@ApiNotFoundResponse({ description: 'Project or sprint is not visible to the caller.' })
@Controller('projects/:projectId')
export class ProjectInsightsController {
  constructor(private readonly insights: ProjectInsightsService) {}

  @ApiOperation({ summary: 'List scheduled epics and features with progress' })
  @ApiOkResponse({ standardSchema: timelineResponse })
  @Get('timeline')
  timeline(
    @Session() session: UserSession<Auth>,
    @ZodParam('projectId', uuidSchema) projectId: string,
  ) {
    return this.insights.timeline(projectViewer(session), projectId);
  }

  @ApiOperation({
    summary: 'Get sprint counts, current-scope burndown, and the viewer’s assignments',
  })
  @ApiOkResponse({ standardSchema: dashboardResponse })
  @Get('dashboard')
  dashboard(
    @Session() session: UserSession<Auth>,
    @ZodParam('projectId', uuidSchema) projectId: string,
  ) {
    return this.insights.dashboard(projectViewer(session), projectId);
  }

  @ApiOperation({ summary: 'Get completed points for the last six closed sprints, oldest first' })
  @ApiOkResponse({ standardSchema: velocityResponse })
  @Get('velocity')
  velocity(
    @Session() session: UserSession<Auth>,
    @ZodParam('projectId', uuidSchema) projectId: string,
  ) {
    return this.insights.velocity(projectViewer(session), projectId);
  }

  @ApiOperation({
    summary: 'Calculate sprint capacity from the calendar, time off, and adjustments',
  })
  @ApiOkResponse({ standardSchema: capacityResponse })
  @Get('sprints/:sprintId/capacity')
  capacity(
    @Session() session: UserSession<Auth>,
    @ZodParam('projectId', uuidSchema) projectId: string,
    @ZodParam('sprintId', uuidSchema) sprintId: string,
  ) {
    return this.insights.capacity(projectViewer(session), projectId, sprintId);
  }
}
