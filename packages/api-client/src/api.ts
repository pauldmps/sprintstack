// The REST transport, shared by the hooks and Server Components. Nothing here imports React.
import { ApiError } from './errors';

type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /** Sent as JSON. */
  body?: unknown;
  /** Added to the URL; null and undefined values are left out. */
  query?: Record<string, QueryValue>;
  signal?: AbortSignal;
}

/** Calls an API route, e.g. `api<Project[]>('/projects')`, and resolves with its parsed JSON. */
export type ApiFetch = <T>(path: string, options?: RequestOptions) => Promise<T>;

export interface ApiFetchOptions {
  /** The API's origin and prefix: `/api` on web (rewritten to the API), the API's URL on native. */
  baseUrl: string;
  /** A fetch that adds credentials. Web sends its first-party cookies by itself; native adds them. */
  fetch?: typeof fetch;
  /** Sent with every request, e.g. the visitor's cookie from a Server Component. */
  headers?: Record<string, string>;
  /** Passed to fetch; Server Components use `no-store`, as every answer is per-person. */
  cache?: RequestCache;
}

const toUrl = (baseUrl: string, path: string, query?: RequestOptions['query']) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value != null) params.set(key, String(value));
  }
  const search = params.size ? `?${params}` : '';
  return `${baseUrl.replace(/\/$/, '')}${path}${search}`;
};

/** The API's message (Nest sends `{ statusCode, message, error }`), or the status text. */
const errorOf = async (response: Response) => {
  const body = (await response.json().catch(() => null)) as { message?: unknown } | null;
  const message = Array.isArray(body?.message) ? body.message.join(' ') : body?.message;
  return new ApiError(
    response.status,
    typeof message === 'string' ? message : response.statusText || `HTTP ${response.status}`,
  );
};

export const createApiFetch = ({
  baseUrl,
  fetch: send = fetch,
  headers,
  cache,
}: ApiFetchOptions): ApiFetch => {
  const api = async <T>(
    path: string,
    { method = 'GET', body, query, signal }: RequestOptions = {},
  ) => {
    const response = await send(toUrl(baseUrl, path, query), {
      method,
      signal,
      cache,
      headers: {
        Accept: 'application/json',
        // The API's CSRF guard wants JSON on every write, even one without a body.
        ...(method === 'GET' ? {} : { 'Content-Type': 'application/json' }),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) throw await errorOf(response);
    // 204s, and Nest's empty 200 for a void route.
    const text = await response.text();
    return (text ? JSON.parse(text) : undefined) as T;
  };
  return api;
};

/** A lookup's answer, or null when the API says there's nothing there (404). */
export const orNull = <T>(lookup: Promise<T>): Promise<T | null> =>
  lookup.catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  });
