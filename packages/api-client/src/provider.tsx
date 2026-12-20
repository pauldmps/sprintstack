import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createContext, type ReactNode, useContext, useState } from 'react';
import { type ApiFetch, type ApiFetchOptions, createApiFetch } from './api';
import { ApiError, isUnauthenticated } from './errors';

const ApiContext = createContext<ApiFetch | null>(null);

/** The fetcher the hooks call the API with. */
export const useApi = () => {
  const api = useContext(ApiContext);
  if (!api) throw new Error('useApi must be used within an ApiProvider');
  return api;
};

/** A 4xx won't change on a retry (and a 401 signs out); network errors and 5xx get two more tries. */
const retry = (failures: number, error: unknown) =>
  !(error instanceof ApiError && error.status < 500) && failures < 2;

export const createQueryClient = (onUnauthenticated?: () => void) => {
  const onError = (error: unknown) => {
    if (isUnauthenticated(error)) onUnauthenticated?.();
  };
  return new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      // A minute before a screen that mounts again refetches what it shows. Mutations keep the
      // cache current in between (src/work-item-lists.ts and each hook's onSuccess).
      queries: { staleTime: 60_000, retry },
      mutations: { retry: false },
    },
  });
};

export interface ApiProviderProps extends ApiFetchOptions {
  /** Called when the API rejects the session, e.g. to sign out and show the sign-in screen. */
  onUnauthenticated?: () => void;
  children: ReactNode;
}

/**
 * The API client and query cache for web and mobile. Mount it once per app (per browser tab on
 * web): the cache lives as long as it does.
 */
export const ApiProvider = ({ children, onUnauthenticated, ...options }: ApiProviderProps) => {
  // Created once: a new client would drop the cache, a new fetcher would refetch nothing.
  const [queryClient] = useState(() => createQueryClient(onUnauthenticated));
  const [api] = useState(() => createApiFetch(options));
  return (
    <QueryClientProvider client={queryClient}>
      <ApiContext.Provider value={api}>{children}</ApiContext.Provider>
    </QueryClientProvider>
  );
};
