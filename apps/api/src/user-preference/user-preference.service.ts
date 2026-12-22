import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Cacheable, CacheEvict } from '../redis/cacheable';
import type { UserPreferenceFields } from './user-preference.schema';

/** Null and left-out fields keep their stored (or default) values. */
const sentFields = (input: UserPreferenceFields) => ({
  ...(input.widgets != null && { widgets: input.widgets }),
  ...(input.theme != null && { theme: input.theme }),
});

const preferenceKey = (userId: string, projectId: string) =>
  `api:preferences:v1:${JSON.stringify([userId, projectId])}`;

@Injectable()
export class UserPreferenceService {
  constructor(private readonly prisma: PrismaService) {}

  @Cacheable({ key: preferenceKey, ttl: 60_000 })
  async getUserPreferences(userId: string, projectId: string) {
    return this.prisma.userPreference.findFirst({
      where: { userId, projectId },
      select: {
        id: true,
        userId: true,
        projectId: true,
        widgets: true,
        theme: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  @CacheEvict(preferenceKey)
  async createUserPreferences(userId: string, projectId: string, input: UserPreferenceFields) {
    return this.prisma.userPreference.create({
      data: { userId, projectId, ...sentFields(input) },
    });
  }

  @CacheEvict(preferenceKey)
  async updateUserPreferences(userId: string, projectId: string, input: UserPreferenceFields) {
    const data = sentFields(input);
    return this.prisma.userPreference.upsert({
      where: { userId_projectId: { userId, projectId } },
      create: { userId, projectId, ...data },
      update: data,
    });
  }
}
