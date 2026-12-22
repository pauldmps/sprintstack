import { z } from 'zod';
import { WorkItemStatus } from '@/generated/prisma/enums';

const person = z.object({ id: z.string(), name: z.string() });
const plan = z.object({
  id: z.uuid(),
  key: z.string(),
  title: z.string(),
  status: z.enum(['todo', 'in_progress', 'in_review', 'warning', 'done']),
  progress: z.int().min(0).max(100),
  start: z.iso.date(),
  end: z.iso.date(),
});

export const timelineResponse = z.array(
  plan.extend({
    owner: person.nullable(),
    features: z.array(plan),
  }),
);

export const dashboardResponse = z.object({
  sprint: z
    .looseObject({
      id: z.uuid(),
      name: z.string(),
      startDate: z.iso.datetime(),
      endDate: z.iso.datetime(),
      pointsTotal: z.number(),
      pointsDone: z.number(),
    })
    .nullable(),
  assigned: z.object({ total: z.int(), dueToday: z.int(), dueThisWeek: z.int() }),
  awaitingReview: z.int(),
  counts: z.array(z.object({ tone: z.enum(WorkItemStatus), count: z.int() })),
  nextItems: z.array(z.looseObject({ id: z.uuid(), title: z.string(), number: z.int() })),
  burndown: z.array(
    z.object({
      date: z.iso.date(),
      remaining: z.number().nullable(),
      ideal: z.number(),
    }),
  ),
});

export const velocityResponse = z.array(
  z.object({
    sprintId: z.uuid(),
    sprint: z.string(),
    points: z.number(),
  }),
);

export const capacityResponse = z.object({
  sprintId: z.uuid(),
  members: z.array(
    z.object({
      userId: z.string(),
      name: z.string(),
      off: z.number(),
      available: z.number(),
      adjustmentDays: z.number(),
      capacity: z.number().nullable(),
      assigned: z.number(),
    }),
  ),
  unassigned: z.number(),
  summary: z.object({
    working: z.int(),
    total: z.number(),
    holidays: z.int(),
    off: z.number(),
    available: z.number(),
    capacity: z.number(),
    committed: z.number(),
  }),
});
