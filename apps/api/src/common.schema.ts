import { z } from 'zod';

/**
 * App tables key on Postgres UUIDs; anything else would fail inside Prisma as a 500, not a 400.
 * Parse every route param or body field that points at one of them with this (ZodParam, ZodBody).
 */
export const uuidSchema = z.uuid();

/** better-auth user ids are plain strings, not UUIDs. */
export const userIdSchema = z.string().min(1);

/**
 * A `first` query value: a page size, clamped to 1..max, `fallback` when it's left out. Query
 * values arrive as strings, so it's coerced.
 */
export const pageSizeSchema = (fallback: number, max = 50) =>
  z.coerce
    .number()
    .int()
    .optional()
    .transform((value) => Math.min(Math.max(value ?? fallback, 1), max));
