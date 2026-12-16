import { Controller, Get } from '@nestjs/common';
import { uuidSchema } from '@/common.schema';
import { orNotFound } from '@/or-not-found';
import { ZodParam } from '@/zod-validation.pipe';
import { ProjectSettingsService } from './project-settings.service';

@Controller('projects/:projectId/settings')
export class ProjectSettingsController {
  constructor(private readonly projectSettingsService: ProjectSettingsService) {}

  @Get()
  get(@ZodParam('projectId', uuidSchema) projectId: string) {
    return orNotFound(
      this.projectSettingsService.getProjectSettings(projectId),
      'This project has no settings yet.',
    );
  }
}
