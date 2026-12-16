import { Module } from '@nestjs/common';
import { StorageService } from '@/storage/storage.service';
import { TeamController } from './team.controller.js';
import { TeamService } from './team.service.js';

/** A project's team: members, holidays, time off and sprint capacity. */
@Module({
  controllers: [TeamController],
  providers: [TeamService, StorageService],
})
export class TeamModule {}
