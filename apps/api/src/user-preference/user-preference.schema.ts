import { z } from 'zod';

// Keep in step with WIDGET_KEYS in packages/shared/src/dashboard-widgets.ts.
const widgetKeySchema = z.enum(['next-items', 'activity', 'burndown', 'status']);

/** The viewer's preferences for a project. The user and project come from the session and route. */
export const userPreferenceSchema = z.object({
  widgets: z.array(widgetKeySchema).max(20).nullish(),
  theme: z.string().trim().min(1).max(20).nullish(),
});

export type UserPreferenceFields = z.output<typeof userPreferenceSchema>;
