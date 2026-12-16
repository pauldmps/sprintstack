import {
  BadRequestException,
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * CSRF protection for Nest routes, which authenticate with Better Auth's session cookie. A page on
 * another site can make the browser send that cookie with a plain HTML form, but only with simple
 * content types (form-urlencoded, multipart, text/plain). Requiring application/json on every
 * request that changes something means a cross-site one needs a CORS preflight, which this API
 * doesn't grant. Clients send the header even when there's no body.
 *
 * Better Auth's /api/auth routes are Express middleware outside Nest's guards and check the
 * Origin header themselves (trustedOrigins in auth.ts).
 */
@Injectable()
export class JsonOnlyGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    if (context.getType() !== 'http') return true;
    const req = context.switchToHttp().getRequest<Request>();
    if (SAFE_METHODS.has(req.method)) return true;

    // Read the header itself: req.is() answers null for a request without a body.
    const mediaType = (req.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase();
    if (mediaType !== 'application/json') {
      throw new BadRequestException('Send Content-Type: application/json.');
    }
    return true;
  }
}
