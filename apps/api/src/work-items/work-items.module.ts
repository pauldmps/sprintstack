import { Module } from '@nestjs/common';
import { StorageService } from '../storage/storage.service.js';
import { WorkItemsController } from './work-items.controller.js';
import { WorkItemsService } from './work-items.service.js';

@Module({
  controllers: [WorkItemsController],
  providers: [WorkItemsService, StorageService],
})
export class WorkItemsModule {}
