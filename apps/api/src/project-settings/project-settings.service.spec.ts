import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service';
import { REDIS_CLIENT } from '../redis/redis.module';
import { ProjectSettingsService } from './project-settings.service';

const viewer = { organizationId: 'org', userId: 'user' };

async function setup() {
  const member = vi.fn().mockResolvedValue({ role: 'admin' });
  const findUnique = vi.fn().mockResolvedValue({ projectId: 'project', sprintDuration: 14 });
  const upsert = vi.fn().mockResolvedValue({ projectId: 'project', sprintDuration: 21 });
  const prisma = {
    projectMember: { findFirst: member },
    projectSettings: { findUnique, upsert },
    $transaction: (fn: (tx: object) => unknown) => fn(prisma),
  };
  const redis = { get: vi.fn().mockResolvedValue(null), set: vi.fn(), del: vi.fn() };
  const module = await Test.createTestingModule({
    providers: [
      ProjectSettingsService,
      { provide: PrismaService, useValue: prisma },
      { provide: REDIS_CLIENT, useValue: redis },
    ],
  }).compile();
  return { service: module.get(ProjectSettingsService), member, findUnique, upsert, redis };
}

describe('ProjectSettingsService', () => {
  it('checks project membership even when the settings are in Redis', async () => {
    const { service, member, redis, findUnique } = await setup();
    redis.get.mockResolvedValue('{"projectId":"project","sprintDuration":14}');
    await expect(service.getProjectSettings(viewer, 'project')).resolves.toMatchObject({
      sprintDuration: 14,
    });
    expect(findUnique).not.toHaveBeenCalled();
    member.mockResolvedValue(null);
    await expect(service.getProjectSettings(viewer, 'project')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(redis.get).toHaveBeenCalledTimes(1);
  });

  it('stores settings for admins and evicts the cached read only after a successful write', async () => {
    const { service, member, upsert, redis } = await setup();
    const patch = {
      sprints: { length: 21, startDay: 'sun', autoStart: false, carryOver: true },
    } as const;
    member.mockResolvedValueOnce({ role: 'member' });
    await expect(service.updateProjectSettings(viewer, 'project', patch)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(upsert).not.toHaveBeenCalled();
    expect(redis.del).not.toHaveBeenCalled();
    await expect(service.updateProjectSettings(viewer, 'project', patch)).resolves.toMatchObject({
      sprintDuration: 21,
    });
    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: {
          sprintDuration: 21,
          sprintStartsOn: 0,
          startSprintAutomatically: false,
          carryOverIncompleteWork: true,
        },
      }),
    );
    expect(redis.del).toHaveBeenCalledWith('api:project-settings:v1:project');
  });
});
