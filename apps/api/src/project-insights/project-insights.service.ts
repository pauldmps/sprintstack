import { Injectable, NotFoundException } from '@nestjs/common';
import { type ProjectViewer, requireProject } from '@/auth/project-access';
import { WorkItemStatus } from '@/generated/prisma/enums';
import { PrismaService } from '@/prisma/prisma.service';
import { Cacheable } from '@/redis/cacheable';

const DAY = 86_400_000;
const dayStart = (date: Date) => Math.floor(date.getTime() / DAY) * DAY;
const isoDay = (time: number) => new Date(time).toISOString().slice(0, 10);
const executionTypes = ['story', 'bug', 'task'] as const;
const pointsOf = (items: { points: number | null }[]) =>
  items.reduce((sum, item) => sum + (item.points ?? 0), 0);

export function burndownOf(
  sprint: { startDate: Date; endDate: Date; closedAt: Date | null },
  items: { points: number | null; completedAt: Date | null }[],
  now: Date,
) {
  const start = dayStart(sprint.startDate);
  const length = Math.floor((dayStart(sprint.endDate) - start) / DAY) + 1;
  const cutoff = dayStart(sprint.closedAt ?? now);
  const total = pointsOf(items);
  const completed = new Map<number, number>();
  for (const { points, completedAt } of items) {
    if (!completedAt) continue;
    const day = Math.max(start, dayStart(completedAt));
    completed.set(day, (completed.get(day) ?? 0) + (points ?? 0));
  }
  let remaining = total;
  return Array.from({ length }, (_, i) => {
    const day = start + i * DAY;
    remaining -= completed.get(day) ?? 0;
    return {
      date: isoDay(day),
      remaining: day > cutoff ? null : remaining,
      ideal: length === 1 ? 0 : (total * (length - 1 - i)) / (length - 1),
    };
  });
}

@Injectable()
export class ProjectInsightsService {
  constructor(private readonly prisma: PrismaService) {}

  async timeline(viewer: ProjectViewer, projectId: string) {
    await requireProject(this.prisma, viewer, projectId);
    return this.readTimeline(projectId);
  }

  @Cacheable({ key: (projectId: string) => `api:timeline:v1:${projectId}`, ttl: 15_000 })
  private async readTimeline(projectId: string) {
    const [project, items] = await Promise.all([
      this.prisma.project.findUniqueOrThrow({ where: { id: projectId }, select: { key: true } }),
      this.prisma.workItem.findMany({
        where: { projectId, deletedAt: null },
        select: {
          id: true,
          number: true,
          title: true,
          type: true,
          status: true,
          atRisk: true,
          startDate: true,
          targetDate: true,
          parentId: true,
          assignee: { select: { id: true, name: true } },
        },
        orderBy: [{ startDate: 'asc' }, { number: 'asc' }],
      }),
    ]);
    type Item = (typeof items)[number];
    const children = new Map<string, Item[]>();
    for (const item of items) {
      if (!item.parentId) continue;
      const siblings = children.get(item.parentId) ?? [];
      siblings.push(item);
      children.set(item.parentId, siblings);
    }
    const progress = (item: Item) => {
      const visited = new Set([item.id]);
      const pending = [...(children.get(item.id) ?? [])];
      let total = 0;
      let completed = 0;
      for (let i = 0; i < pending.length; i++) {
        const child = pending[i];
        if (visited.has(child.id)) continue;
        visited.add(child.id);
        const descendants = children.get(child.id) ?? [];
        for (const descendant of descendants) pending.push(descendant);
        if (descendants.length === 0) {
          total++;
          if (child.status === 'done') completed++;
        }
      }
      return total ? Math.round((completed * 100) / total) : item.status === 'done' ? 100 : 0;
    };
    const plan = (item: Item) => {
      if (!item.startDate || !item.targetDate) return [];
      return [
        {
          id: item.id,
          key: `${project.key}-${item.number}`,
          title: item.title,
          status:
            item.status === 'done'
              ? 'done'
              : item.atRisk || item.status === 'blocked'
                ? 'warning'
                : item.status,
          progress: progress(item),
          start: isoDay(dayStart(item.startDate)),
          end: isoDay(dayStart(item.targetDate)),
        },
      ];
    };
    return items
      .filter(({ type }) => type === 'epic')
      .flatMap((epic) =>
        plan(epic).map((entry) => ({
          ...entry,
          owner: epic.assignee,
          features: (children.get(epic.id) ?? [])
            .filter(({ type }) => type === 'feature')
            .flatMap(plan),
        })),
      );
  }

  async dashboard(viewer: ProjectViewer, projectId: string) {
    await requireProject(this.prisma, viewer, projectId);
    const now = new Date();
    const start = dayStart(now);
    const daysUntilSunday = 7 - (new Date(start).getUTCDay() || 7);
    const [summary, assigned] = await Promise.all([
      this.readDashboard(projectId, isoDay(start)),
      this.prisma.workItem.findMany({
        where: {
          projectId,
          deletedAt: null,
          assigneeId: viewer.userId,
          type: { in: [...executionTypes] },
          status: { not: 'done' },
        },
        orderBy: [{ targetDate: 'asc' }, { number: 'asc' }],
      }),
    ]);
    return {
      ...summary,
      assigned: {
        total: assigned.length,
        dueToday: assigned.filter((item) => item.targetDate?.getTime() === start).length,
        dueThisWeek: assigned.filter(
          ({ targetDate }) =>
            targetDate &&
            targetDate.getTime() >= start &&
            targetDate.getTime() <= start + daysUntilSunday * DAY,
        ).length,
      },
      nextItems: assigned.slice(0, 5),
    };
  }

  @Cacheable({
    key: (projectId: string, day: string) => `api:dashboard:v1:${projectId}:${day}`,
    ttl: 15_000,
  })
  private async readDashboard(projectId: string, day: string) {
    const sprint = await this.prisma.sprint.findFirst({
      where: { projectId, state: 'active' },
      include: {
        workItems: {
          where: { deletedAt: null, type: { in: [...executionTypes] } },
          select: { status: true, points: true, completedAt: true },
        },
      },
    });
    if (!sprint) return { sprint: null, burndown: [], awaitingReview: 0, counts: [] };
    const { workItems, ...active } = sprint;
    return {
      sprint: {
        ...active,
        pointsTotal: pointsOf(workItems),
        pointsDone: pointsOf(workItems.filter(({ status }) => status === 'done')),
      },
      awaitingReview: workItems.filter(({ status }) => status === 'in_review').length,
      counts: Object.values(WorkItemStatus).map((tone) => ({
        tone,
        count: workItems.filter(({ status }) => status === tone).length,
      })),
      burndown: burndownOf(active, workItems, new Date(day)),
    };
  }

  async velocity(viewer: ProjectViewer, projectId: string) {
    await requireProject(this.prisma, viewer, projectId);
    return this.readVelocity(projectId);
  }

  @Cacheable({ key: (projectId: string) => `api:velocity:v1:${projectId}`, ttl: 15_000 })
  private async readVelocity(projectId: string) {
    const sprints = await this.prisma.sprint.findMany({
      where: { projectId, state: 'closed' },
      orderBy: [{ endDate: 'desc' }, { id: 'desc' }],
      take: 6,
      select: {
        id: true,
        name: true,
        closedAt: true,
        endDate: true,
        workItems: {
          where: { deletedAt: null, status: 'done', type: { in: [...executionTypes] } },
          select: { points: true, completedAt: true },
        },
      },
    });
    return sprints.reverse().map(({ id, name, closedAt, endDate, workItems }) => ({
      sprintId: id,
      sprint: name,
      points: pointsOf(
        workItems.filter(
          ({ completedAt }) =>
            completedAt &&
            completedAt.getTime() < (closedAt ? closedAt.getTime() + 1 : dayStart(endDate) + DAY),
        ),
      ),
    }));
  }

  async capacity(viewer: ProjectViewer, projectId: string, sprintId: string) {
    await requireProject(this.prisma, viewer, projectId);
    const sprint = await this.prisma.sprint.findFirst({
      where: { id: sprintId, projectId },
      include: { capacities: true },
    });
    if (!sprint) throw new NotFoundException('Sprint not found.');
    const { startDate, endDate } = sprint;
    const [members, holidays, timeOff, assigned] = await Promise.all([
      this.prisma.projectMember.findMany({
        where: { projectId },
        select: { userId: true, estimates: true, user: { select: { name: true } } },
        orderBy: [{ user: { name: 'asc' } }, { userId: 'asc' }],
      }),
      this.prisma.holiday.findMany({
        where: { projectId, date: { gte: startDate, lte: endDate } },
      }),
      this.prisma.timeOff.findMany({
        where: {
          organizationId: viewer.organizationId,
          startDate: { lte: endDate },
          endDate: { gte: startDate },
          user: { projects: { some: { projectId } } },
        },
      }),
      this.prisma.workItem.groupBy({
        by: ['assigneeId'],
        where: { sprintId, projectId, deletedAt: null, type: { in: [...executionTypes] } },
        _sum: { points: true },
      }),
    ]);
    const holidayDates = new Set(holidays.map(({ date }) => dayStart(date)));
    const workingDays: number[] = [];
    let weekdayHolidays = 0;
    for (let day = dayStart(startDate); day <= dayStart(endDate); day += DAY) {
      const weekday = new Date(day).getUTCDay();
      if (weekday === 0 || weekday === 6) continue;
      if (holidayDates.has(day)) weekdayHolidays++;
      else workingDays.push(day);
    }
    const working = workingDays.length;
    const assignedPoints = new Map(
      assigned.map(({ assigneeId, _sum }) => [assigneeId, _sum.points ?? 0]),
    );
    const adjustments = new Map(
      sprint.capacities.map(({ userId, adjustmentDays }) => [userId, adjustmentDays.toNumber()]),
    );
    const entries = new Map<string, typeof timeOff>();
    for (const entry of timeOff) {
      const current = entries.get(entry.userId) ?? [];
      current.push(entry);
      entries.set(entry.userId, current);
    }
    const loads = members.map(({ userId, estimates, user }) => {
      const off = workingDays.reduce((sum, day) => {
        const amount = (entries.get(userId) ?? []).reduce(
          (daily, entry) =>
            daily +
            (day >= dayStart(entry.startDate) && day <= dayStart(entry.endDate)
              ? entry.type === 'half'
                ? 0.5
                : 1
              : 0),
          0,
        );
        return sum + Math.min(1, amount);
      }, 0);
      const adjustmentDays = adjustments.get(userId) ?? 0;
      const available = Math.min(working, Math.max(0, working - off + adjustmentDays));
      const assigned = assignedPoints.get(userId) ?? 0;
      assignedPoints.delete(userId);
      return {
        userId,
        name: user.name,
        off,
        available,
        adjustmentDays,
        capacity: estimates ? Math.floor(available) : null,
        assigned,
      };
    });
    const unassigned = [...assignedPoints.values()].reduce((sum, points) => sum + points, 0);
    return {
      sprintId,
      members: loads,
      unassigned,
      summary: {
        working,
        total: working * loads.length,
        holidays: weekdayHolidays,
        off: loads.reduce((sum, member) => sum + member.off, 0),
        available: loads.reduce((sum, member) => sum + member.available, 0),
        capacity: loads.reduce((sum, member) => sum + (member.capacity ?? 0), 0),
        committed: loads.reduce((sum, member) => sum + member.assigned, unassigned),
      },
    };
  }
}
