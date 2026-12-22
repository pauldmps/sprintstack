import { Module } from '@nestjs/common';
import { StorageService } from '../storage/storage.service.js';
import { WorkItemDetailsService } from './work-item-details.service';
import { WorkItemsController } from './work-items.controller.js';
import { WorkItemsService } from './work-items.service.js';

@Module({
  controllers: [WorkItemsController],
  providers: [WorkItemsService, WorkItemDetailsService, StorageService],
})
export class WorkItemsModule {}
