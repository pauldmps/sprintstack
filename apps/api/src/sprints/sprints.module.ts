import { Module } from '@nestjs/common';
import { SprintScheduler } from './sprint-scheduler.service';
import { SprintsController } from './sprints.controller';
import { SprintsService } from './sprints.service';

@Module({
  controllers: [SprintsController],
  providers: [SprintsService, SprintScheduler],
})
export class SprintsModule {}
