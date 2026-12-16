import { Module } from '@nestjs/common';
import { ProjectSettingsController } from './project-settings.controller.js';
import { ProjectSettingsService } from './project-settings.service.js';

@Module({
  controllers: [ProjectSettingsController],
  providers: [ProjectSettingsService],
})
export class ProjectSettingsModule {}
