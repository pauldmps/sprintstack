import { Module } from '@nestjs/common';
import { UserPreferenceController } from './user-preference.controller.js';
import { UserPreferenceService } from './user-preference.service.js';

@Module({
  controllers: [UserPreferenceController],
  providers: [UserPreferenceService],
})
export class UserPreferenceModule {}
