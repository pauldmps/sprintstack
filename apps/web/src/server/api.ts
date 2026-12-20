import 'server-only';

import { type ApiFetch, createApiFetch } from '@sprintstack/api-client/api';
import { isUnauthenticated } from '@sprintstack/api-client/errors';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { cache } from 'react';

const apiUrl = process.env.API_URL ?? 'http://localhost:3000';

/**
 * One fetcher per request, carrying the visitor's session cookie straight to the API (not through
 * the /api rewrite). cf-connecting-ip goes along so the API rate-limits per visitor rather than
 * lumping every server render under this server's address.
 */
const getApi = cache(async () => {
  // Wait for a real request: partial prefetching renders with the request's headers available,
  // but the calls are per-person, so they belong to the request.
  await connection();
  const request = await headers();
  const forwarded: Record<string, string> = { cookie: request.get('cookie') ?? '' };
  const ip = request.get('cf-connecting-ip');
  if (ip) forwarded['cf-connecting-ip'] = ip;
  return createApiFetch({ baseUrl: apiUrl, headers: forwarded, cache: 'no-store' });
});

/**
 * Calls the API from a route with an endpoint from @sprintstack/api-client/endpoints:
 *
 *   serverQuery((api) => listProjects(api))
 *
 * A rejected session goes to sign-in; any other error throws, for the nearest error boundary. It
 * only runs at request time, so with cacheComponents start it without awaiting and read the
 * result with use() inside <Suspense>.
 */
export const serverQuery = async <T>(call: (api: ApiFetch) => Promise<T>): Promise<T> => {
  const api = await getApi();
  try {
    return await call(api);
  } catch (error) {
    if (isUnauthenticated(error)) redirect('/signin');
    throw error;
  }
};
