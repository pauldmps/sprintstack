import { BadRequestException, type ExecutionContext } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { JsonOnlyGuard } from './json-only.guard';

const contextFor = (method: string, contentType?: string) =>
  ({
    getType: () => 'http',
    switchToHttp: () => ({
      getRequest: () => ({
        method,
        headers: contentType ? { 'content-type': contentType } : {},
      }),
    }),
  }) as unknown as ExecutionContext;

describe('JsonOnlyGuard', () => {
  const guard = new JsonOnlyGuard();

  it('lets reads through without a content type', () => {
    expect(guard.canActivate(contextFor('GET'))).toBe(true);
  });

  it('lets JSON writes through, with or without a charset', () => {
    expect(guard.canActivate(contextFor('POST', 'application/json'))).toBe(true);
    expect(guard.canActivate(contextFor('PATCH', 'Application/JSON; charset=utf-8'))).toBe(true);
  });

  it.each([
    ['form-urlencoded', 'application/x-www-form-urlencoded'],
    ['multipart', 'multipart/form-data; boundary=x'],
    ['text/plain', 'text/plain'],
    ['no content type', undefined],
  ])('refuses a write sent as %s, which a cross-site form could make', (_, contentType) => {
    expect(() => guard.canActivate(contextFor('POST', contentType))).toThrow(BadRequestException);
  });
});
