import type { ApiProviderProps } from '@sprintstack/api-client/provider';
import { authClient } from './auth-client';
import { hostUrl } from './host-url';
import { signOut } from './restore-key';

/**
 * Talks to the API directly. Native fetch has no cookie jar for it, so each request carries the
 * session cookie that expoClient keeps in SecureStore.
 */
export const apiOptions: Omit<ApiProviderProps, 'children'> = {
  baseUrl: hostUrl(process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000'),
  fetch: async (input, init) => {
    const headers = new Headers(init?.headers);
    const cookie = await authClient.getCookie();
    if (cookie) headers.set('Cookie', cookie);
    // 'include' could send other cookies alongside the one set by hand.
    return fetch(input, { ...init, headers, credentials: 'omit' });
  },
  // Clears the stored session, so useSession() reports signed out.
  onUnauthenticated: () => signOut(),
};
