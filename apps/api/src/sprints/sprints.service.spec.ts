import { Test } from '@nestjs/testing';
import { describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service';
import { REDIS_CLIENT } from '../redis/redis.module';
import { automaticSprintWindow, SprintsService } from './sprints.service';

describe('automaticSprintWindow', () => {
  it('only makes a sprint starting today eligible at 09:00 UTC or later', () => {
    expect(automaticSprintWindow(new Date('2026-12-22T08:59:59Z')).dueThrough).toEqual(
      new Date('2026-12-21'),
    );
    expect(automaticSprintWindow(new Date('2026-12-22T09:00:00Z')).dueThrough).toEqual(
      new Date('2026-12-22'),
    );
  });
});

describe('SprintsService.create', () => {
  it('creates the sprint without copying time off into capacity adjustments', async () => {
    const prisma = {
      sprint: { create: vi.fn().mockResolvedValue({ id: 's1' }) },
      sprintCapacity: { create: vi.fn() },
      timeOff: { findMany: vi.fn() },
      projectMember: { findFirst: vi.fn().mockResolvedValue({ role: 'member' }) },
    };
    const redis = { del: vi.fn() };
    const module = await Test.createTestingModule({
      providers: [
        SprintsService,
        { provide: PrismaService, useValue: prisma },
        { provide: REDIS_CLIENT, useValue: redis },
      ],
    }).compile();
    const service = module.get(SprintsService);
    const startDate = new Date('2026-11-16');
    const endDate = new Date('2026-11-29');

    await expect(
      service.create({ organizationId: 'o1', userId: 'u1' }, 'p1', 'Sprint 26', startDate, endDate),
    ).resolves.toEqual({
      id: 's1',
    });

    expect(prisma.sprint.create).toHaveBeenCalledWith({
      data: { projectId: 'p1', name: 'Sprint 26', startDate, endDate },
    });
    expect(prisma.timeOff.findMany).not.toHaveBeenCalled();
    expect(prisma.sprintCapacity.create).not.toHaveBeenCalled();
    expect(redis.del).toHaveBeenCalledWith('api:sprints:v1:p1');
  });
});
