import { type ArgumentsHost, Catch, HttpException } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import * as Sentry from '@sentry/nestjs';
import type { Request } from 'express';

/**
 * Reports unexpected errors from Nest routes to Sentry (src/instrument.ts), then answers as Nest
 * would have. Expected ones aren't reported: HTTP exceptions under 500, such as validation errors
 * and ClientThrottlerGuard's 429s. Better Auth's /api/auth routes are Express middleware outside
 * Nest's filters.
 */
@Catch()
export class ErrorReportingFilter extends BaseExceptionFilter {
  override catch(exception: unknown, host: ArgumentsHost) {
    const expected = exception instanceof HttpException && exception.getStatus() < 500;

    if (!expected) {
      // Where it happened, but not who: no user ID, bodies or query strings.
      const req = host.switchToHttp().getRequest<Request>();
      Sentry.captureException(exception, {
        tags: { method: req.method, route: req.route?.path ?? req.path },
      });
    }

    super.catch(exception, host);
  }
}
