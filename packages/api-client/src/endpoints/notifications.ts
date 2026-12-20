// Notification routes and types, apart from the hooks so Server Components can import them.
import type { ApiFetch } from '../api';

export type NotificationType =
  | 'assigned'
  | 'mentioned'
  | 'commented'
  | 'status_changed'
  | 'sprint_starting'
  | 'sprint_ending';

export type PushPlatform = 'ios' | 'android' | 'web';

/** A line in the header's bell. Clients write the text from the type and what it points at. */
export interface Notification {
  id: string;
  type: NotificationType;
  /** Null for sprint reminders, and once the actor's account is deleted. */
  actor?: { id: string; name: string; image?: string | null } | null;
  /** `key` is e.g. "PAY-1482". */
  workItem?: { id: string; key: string; title: string } | null;
  sprint?: { id: string; name: string } | null;
  readAt?: string | null;
  createdAt: string;
}

/** Newest first. `first` is at most 50; `after` is the last id already shown. */
export const listNotifications = (
  api: ApiFetch,
  { first, after }: { first?: number; after?: string } = {},
  signal?: AbortSignal,
) => api<Notification[]>('/notifications', { query: { first, after }, signal });

export const getUnreadNotificationCount = async (api: ApiFetch, signal?: AbortSignal) =>
  (await api<{ count: number }>('/notifications/unread-count', { signal })).count;

/** Marks these, or all without ids, read. Resolves with how many. */
export const markNotificationsRead = async (api: ApiFetch, ids?: string[] | null) =>
  (await api<{ count: number }>('/notifications/read', { method: 'POST', body: { ids } })).count;

/** Sends the user's pushes to this device, given its Firebase Installation ID. */
export const registerPushDevice = (api: ApiFetch, fid: string, platform: PushPlatform) =>
  api<void>(`/notifications/devices/${encodeURIComponent(fid)}`, {
    method: 'PUT',
    body: { platform },
  });

/** Stops pushes to this device. Call before signing out. */
export const unregisterPushDevice = (api: ApiFetch, fid: string) =>
  api<void>(`/notifications/devices/${encodeURIComponent(fid)}`, { method: 'DELETE' });
