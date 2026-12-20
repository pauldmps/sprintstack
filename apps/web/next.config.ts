import path from 'node:path';
import { withSentryConfig } from '@sentry/nextjs/config';
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

// Points next-intl at src/i18n/request.ts.
const withNextIntl = createNextIntlPlugin();

// Monorepo root: dependencies are hoisted to <root>/node_modules
const workspaceRoot = path.join(__dirname, '../..');

// The NestJS API, which serves Better Auth at /api/auth and its REST routes at the root.
const apiUrl = process.env.API_URL ?? 'http://localhost:3000';

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  outputFileTracingRoot: workspaceRoot,
  // Serve the API from this origin: auth cookies are first-party (and sent with API requests),
  // and passkeys use this domain.
  // Keep every response out of search indexes, including non-HTML files the robots meta tag
  // can't cover (images, the manifest, proxied API responses).
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive, nosnippet, noimageindex' },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      // Better Auth is mounted at /api/auth on the API too. First: the rule below would drop /api.
      { source: '/api/auth/:path*', destination: `${apiUrl}/api/auth/:path*` },
      // Every REST route, including the bell's server-sent events (/api/notifications/stream).
      // The API marks the stream no-transform, so it isn't compressed (which would buffer it).
      { source: '/api/:path*', destination: `${apiUrl}/:path*` },
    ];
  },
  turbopack: {
    root: workspaceRoot,
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

// Uploads source maps to Sentry at build time, so its stack traces show the original code. Needs
// SENTRY_AUTH_TOKEN in the build environment; without it the build still works, unmapped.
export default withSentryConfig(withNextIntl(nextConfig), {
  org: 'sprintstack',
  project: 'sprintstack-web',
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  widenClientFileUpload: true,
});
