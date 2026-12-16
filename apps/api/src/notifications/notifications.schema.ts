import { z } from 'zod';
import { uuidSchema } from '../common.schema';
import { PushPlatform } from '../generated/prisma/enums';

export const notificationIdsSchema = z.array(uuidSchema).max(100).nullish();

/** A Firebase Installation ID. */
export const fidSchema = z.string().trim().min(1).max(200);

/** The ids to mark read, or all without ids. The body is optional: none marks everything read. */
export const markReadSchema = z
  .object({ ids: notificationIdsSchema })
  .nullish()
  .transform((body) => body?.ids);

export const pushDeviceSchema = z.object({ platform: z.enum(PushPlatform) });
