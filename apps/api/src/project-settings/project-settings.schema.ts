import { z } from 'zod';
import { createProjectSchema } from '../projects/projects.schema';

// Keep in step with the project settings forms in packages/shared.
export const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
const roles = z.enum(['admin', 'product-owner', 'scrum-master', 'developer']);
const events = z.enum(['created', 'updated', 'assigned', 'mentioned', 'sprint']);

export const updateProjectSettingsSchema = z
  .strictObject({
    details: createProjectSchema.optional(),
    sprints: z
      .object({
        length: z.int().min(1).max(28),
        startDay: z.enum(WEEKDAYS),
        autoStart: z.boolean(),
        carryOver: z.boolean(),
      })
      .optional(),
    notifications: z
      .object({
        channel: z.enum(['email', 'in-app']),
        rules: z.record(events, z.object({ enabled: z.boolean(), roles: z.array(roles).max(4) })),
      })
      .optional(),
  })
  .refine((value) => Object.keys(value).length > 0, 'Send at least one settings section.');

export type UpdateProjectSettings = z.output<typeof updateProjectSettingsSchema>;
