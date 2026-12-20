'use client';

import { ApiProvider } from '@sprintstack/api-client/provider';
import type { ReactNode } from 'react';

// A full load, not router.push: it drops the cache, so the next person to sign in on this tab
// can't see the last one's data.
const toSignIn = () => window.location.assign('/signin');

/**
 * One query cache per browser tab. /api/* is rewritten to the API (next.config.ts), so the
 * first-party session cookie goes with every request. Queries don't run during the server render,
 * which has no session: the browser fetches them after hydration.
 */
export const Providers = ({ children }: { children: ReactNode }) => (
  <ApiProvider baseUrl="/api" onUnauthenticated={toSignIn}>
    {children}
  </ApiProvider>
);
