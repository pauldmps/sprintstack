import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { generateKeyBetween } from 'fractional-indexing';
import { type ProjectViewer, requireProject, visibleProject } from '@/auth/project-access';
import { Prisma } from '@/generated/prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { Cacheable, CacheEvict } from '@/redis/cacheable';

const listKey = (projectId: string) => `api:sprints:v1:${projectId}`;
const currentKey = (projectId: string) => `api:sprints:current:v1:${projectId}`;
const sprintKeys = (projectId: string) => [listKey(projectId), currentKey(projectId)];

export const automaticSprintWindow = (now: Date) => {
  const today = new Date(now);
  today.setUTCHours(0, 0, 0, 0);
  const dueThrough = new Date(today);
  if (now.getUTCHours() < 9) dueThrough.setUTCDate(dueThrough.getUTCDate() - 1);
  return { today, dueThrough };
};

@Injectable()
export class SprintsService {
  constructor(private readonly prismaService: PrismaService) {}

  async list(viewer: ProjectViewer, projectId: string) {
    await requireProject(this.prismaService, viewer, projectId);
    return this.findAllByProjectId(projectId);
  }

  @Cacheable({ key: listKey, ttl: 30_000 })
  private async findAllByProjectId(projectId: string) {
    return this.prismaService.sprint.findMany({
      where: {
        projectId,
      },
      orderBy: { startDate: 'asc' },
    });
  }

  findById(viewer: ProjectViewer, id: string) {
    return this.prismaService.sprint.findFirst({
      where: {
        id,
        project: visibleProject(viewer),
      },
    });
  }

  async current(viewer: ProjectViewer, projectId: string) {
    await requireProject(this.prismaService, viewer, projectId);
    return this.findCurrentByProjectId(projectId);
  }

  @Cacheable({ key: currentKey, ttl: 30_000 })
  private async findCurrentByProjectId(projectId: string) {
    return this.prismaService.sprint.findFirst({
      where: {
        projectId,
        state: 'active',
      },
    });
  }

  /**
   * Time off isn't copied in: it lives in TimeOff, and SprintCapacity only holds the days people
   * change by hand. The Team page works out availability from both.
   */
  async create(
    viewer: ProjectViewer,
    projectId: string,
    name: string,
    startDate: Date,
    endDate: Date,
  ) {
    await requireProject(this.prismaService, viewer, projectId, 'write');
    return this.createSprint(projectId, name, startDate, endDate);
  }

  @CacheEvict(listKey)
  private async createSprint(projectId: string, name: string, startDate: Date, endDate: Date) {
    return this.prismaService.sprint.create({
      data: { projectId, name, startDate, endDate },
    });
  }

  @CacheEvict(sprintKeys)
  async changeState(
    projectId: string,
    viewer: ProjectViewer,
    id: string,
    state: 'active' | 'closed',
  ) {
    try {
      return await this.prismaService.$transaction(
        async (tx) => {
          await requireProject(tx, viewer, projectId, 'admin');
          const sprint = await tx.sprint.findFirst({ where: { id, projectId } });
          if (!sprint) throw new NotFoundException('Sprint not found.');
          if (sprint.state === state) return sprint;
          const expected = state === 'active' ? 'planned' : 'active';
          if (sprint.state !== expected) {
            throw new ConflictException(`Only a ${expected} sprint can become ${state}.`);
          }
          const now = new Date();
          const result = await tx.sprint.updateMany({
            where: { id, state: expected },
            data: { state, ...(state === 'active' ? { startedAt: now } : { closedAt: now }) },
          });
          if (!result.count) throw new ConflictException('Sprint state changed. Reload and retry.');
          if (state === 'closed')
            await this.carryOver(tx, projectId, id, sprint.startDate, viewer.userId);
          return tx.sprint.findUniqueOrThrow({ where: { id } });
        },
        { isolationLevel: 'Serializable' },
      );
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') throw new ConflictException('A sprint is already active.');
        if (error.code === 'P2034')
          throw new ConflictException('Sprint changed. Reload and retry.');
      }
      throw error;
    }
  }

  dueProjects(now: Date) {
    const { today, dueThrough } = automaticSprintWindow(now);
    return this.prismaService.project.findMany({
      where: {
        archivedAt: null,
        projectSettings: { is: { startSprintAutomatically: true } },
        OR: [
          { sprints: { some: { state: 'active', endDate: { lt: today } } } },
          {
            AND: [
              { sprints: { none: { state: 'active' } } },
              {
                sprints: {
                  some: {
                    state: 'planned',
                    startDate: { lte: dueThrough },
                    endDate: { gte: today },
                  },
                },
              },
            ],
          },
        ],
      },
      select: { id: true },
      orderBy: { id: 'asc' },
    });
  }

  @CacheEvict(sprintKeys)
  async advanceAutomatically(projectId: string, now: Date) {
    const { today, dueThrough } = automaticSprintWindow(now);
    return this.prismaService.$transaction(
      async (tx) => {
        const settings = await tx.projectSettings.findFirst({
          where: { projectId, startSprintAutomatically: true, project: { archivedAt: null } },
        });
        if (!settings) return;
        const active = await tx.sprint.findFirst({ where: { projectId, state: 'active' } });
        if (active && active.endDate >= today) return;
        const next = await tx.sprint.findFirst({
          where: {
            projectId,
            state: 'planned',
            startDate: { lte: dueThrough },
            endDate: { gte: today },
          },
          orderBy: [{ startDate: 'asc' }, { id: 'asc' }],
          select: { id: true },
        });
        if (active) {
          await tx.sprint.update({
            where: { id: active.id },
            data: { state: 'closed', closedAt: now },
          });
          if (settings.carryOverIncompleteWork) {
            await this.carryOver(tx, projectId, active.id, active.startDate, null, next?.id, today);
          }
        }
        if (next) {
          await tx.sprint.update({
            where: { id: next.id },
            data: { state: 'active', startedAt: now },
          });
        }
      },
      { isolationLevel: 'Serializable' },
    );
  }

  private async carryOver(
    tx: Prisma.TransactionClient,
    projectId: string,
    id: string,
    startDate: Date,
    actorId: string | null,
    destination?: string,
    notExpiredOn?: Date,
  ) {
    const settings = await tx.projectSettings.findUnique({ where: { projectId } });
    if (!(settings?.carryOverIncompleteWork ?? true)) return;
    const sprintId =
      destination ??
      (
        await tx.sprint.findFirst({
          where: {
            projectId,
            state: 'planned',
            startDate: { gt: startDate },
            ...(notExpiredOn && { endDate: { gte: notExpiredOn } }),
          },
          orderBy: [{ startDate: 'asc' }, { id: 'asc' }],
          select: { id: true },
        })
      )?.id ??
      null;
    const [items, last] = await Promise.all([
      tx.workItem.findMany({
        where: { sprintId: id, projectId, deletedAt: null, status: { not: 'done' } },
        select: { id: true },
        orderBy: [{ rank: 'asc' }, { id: 'asc' }],
      }),
      tx.workItem.findFirst({
        where: { projectId, sprintId, deletedAt: null },
        orderBy: { rank: 'desc' },
        select: { rank: true },
      }),
    ]);
    let rank = last?.rank ?? null;
    for (const item of items) {
      rank = generateKeyBetween(rank, null);
      await tx.workItem.update({ where: { id: item.id }, data: { sprintId, rank } });
    }
    if (items.length)
      await tx.activity.createMany({
        data: items.map((item) => ({
          projectId,
          workItemId: item.id,
          actorId,
          action: 'sprint_changed',
          data: { from: id, to: sprintId },
        })),
      });
  }
}
