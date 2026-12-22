import { Controller, Get, Patch } from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import type { Auth } from '@/auth/auth';
import { projectViewer } from '@/auth/project-access';
import { uuidSchema } from '@/common.schema';
import { orNotFound } from '@/or-not-found';
import { ZodBody, ZodParam } from '@/zod-validation.pipe';
import { type UpdateProjectSettings, updateProjectSettingsSchema } from './project-settings.schema';
import { ProjectSettingsService } from './project-settings.service';

@Controller('projects/:projectId/settings')
export class ProjectSettingsController {
  constructor(private readonly projectSettingsService: ProjectSettingsService) {}

  @Get()
  get(@Session() session: UserSession<Auth>, @ZodParam('projectId', uuidSchema) projectId: string) {
    return orNotFound(
      this.projectSettingsService.getProjectSettings(projectViewer(session), projectId),
      'This project has no settings yet.',
    );
  }

  @Patch()
  update(
    @Session() session: UserSession<Auth>,
    @ZodParam('projectId', uuidSchema) projectId: string,
    @ZodBody(updateProjectSettingsSchema) input: UpdateProjectSettings,
  ) {
    return this.projectSettingsService.updateProjectSettings(
      projectViewer(session),
      projectId,
      input,
    );
  }
}
