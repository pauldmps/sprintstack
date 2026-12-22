import { z } from 'zod';

export const sprintNameSchema = z.string().trim().min(1, 'Name is required.').max(60);

/** Dates travel as ISO date-times in JSON bodies. */
const dateSchema = z.iso.datetime({ offset: true }).transform((value) => new Date(value));

export const createSprintSchema = z
  .object({
    name: sprintNameSchema,
    startDate: dateSchema,
    endDate: dateSchema,
  })
  .refine(({ startDate, endDate }) => startDate <= endDate, {
    path: ['endDate'],
    message: 'End date must be on or after the start date.',
  });

export const changeSprintStateSchema = z.strictObject({
  state: z.enum(['active', 'closed']),
});
