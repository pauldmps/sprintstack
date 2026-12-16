import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { pageSizeSchema } from './common.schema';
import { markReadSchema } from './notifications/notifications.schema';
import { createWorkItemSchema } from './work-items/work-items.schema';
import { ZodValidationPipe } from './zod-validation.pipe';

describe('ZodValidationPipe', () => {
  it('answers 400 for input the schema refuses', () => {
    const pipe = new ZodValidationPipe(createWorkItemSchema);
    expect(() => pipe.transform({ title: '' })).toThrow(BadRequestException);
  });

  it('parses JSON bodies: ISO dates become Dates and documents stay objects', () => {
    const pipe = new ZodValidationPipe(createWorkItemSchema);
    const input = pipe.transform({
      projectId: '6f1c1b8e-2a4b-4c1e-9f0a-1b2c3d4e5f60',
      type: 'story',
      title: 'Pay by card',
      description: { type: 'doc', content: [] },
      startDate: '2026-12-01T00:00:00.000Z',
    });
    expect(input.startDate).toEqual(new Date('2026-12-01T00:00:00.000Z'));
    expect(input.description).toEqual({ type: 'doc', content: [] });
  });

  it('coerces and clamps a page size from the query string', () => {
    const pipe = new ZodValidationPipe(pageSizeSchema(20));
    expect(pipe.transform(undefined)).toBe(20);
    expect(pipe.transform('5')).toBe(5);
    expect(pipe.transform('500')).toBe(50);
    expect(() => pipe.transform('ten')).toThrow(BadRequestException);
  });

  it('treats a missing mark-read body as "mark everything"', () => {
    const pipe = new ZodValidationPipe(markReadSchema);
    expect(pipe.transform(undefined)).toBeUndefined();
    expect(pipe.transform({})).toBeUndefined();
  });
});
