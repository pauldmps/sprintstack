import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service';
import { REDIS_CLIENT } from '../redis/redis.module';
import { UserPreferenceService } from './user-preference.service';

describe('UserPreferenceService', () => {
  it('only evicts the preference that changed', async () => {
    const cache = new Map([
      ['api:preferences:v1:["u1","p1"]', '{"theme":"light"}'],
      ['api:preferences:v1:["u2","p1"]', '{"theme":"dark"}'],
    ]);
    const findFirst = vi.fn().mockResolvedValue({ theme: 'dim' });
    const module = await Test.createTestingModule({
      providers: [
        UserPreferenceService,
        { provide: PrismaService, useValue: { userPreference: { findFirst, upsert: vi.fn() } } },
        {
          provide: REDIS_CLIENT,
          useValue: {
            get: (key: string) => cache.get(key) ?? null,
            set: vi.fn(),
            del: (key: string) => cache.delete(key),
          },
        },
      ],
    }).compile();
    const service = module.get(UserPreferenceService);
    await expect(service.getUserPreferences('u1', 'p1')).resolves.toEqual({ theme: 'light' });
    await service.updateUserPreferences('u1', 'p1', { theme: 'dim' });
    await expect(service.getUserPreferences('u1', 'p1')).resolves.toEqual({ theme: 'dim' });
    await expect(service.getUserPreferences('u2', 'p1')).resolves.toEqual({ theme: 'dark' });
    expect(findFirst).toHaveBeenCalledTimes(1);
  });
});
