import { Module } from '@nestjs/common';
import { StorageService } from '@/storage/storage.service';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

/** Finding people in the viewer's organization. */
@Module({
  controllers: [UsersController],
  providers: [UsersService, StorageService],
  exports: [UsersService],
})
export class UsersModule {}
