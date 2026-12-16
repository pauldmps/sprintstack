import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';

/**
 * Rate limits Nest routes per client. Better Auth's /api/auth routes are Express middleware outside
 * Nest's guards, so they keep their own, stricter limiter (auth.ts). Over the limit is a 429.
 */
@Injectable()
export class ClientThrottlerGuard extends ThrottlerGuard {
  // The same client IP Better Auth uses: Cloudflare's cf-connecting-ip, which is only trustworthy
  // while the API is reachable solely through Cloudflare. Without it (Railway's health check, local
  // requests) the socket address is used, so those callers share one bucket.
  protected override async getTracker(req: Record<string, unknown>): Promise<string> {
    const { headers, ip } = req as unknown as Request;
    const clientIp = headers['cf-connecting-ip'];
    return typeof clientIp === 'string' && clientIp ? clientIp : (ip ?? 'unknown');
  }
}
