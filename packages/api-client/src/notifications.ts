import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import {
  getUnreadNotificationCount,
  listNotifications,
  markNotificationsRead,
  type Notification,
  type PushPlatform,
  registerPushDevice,
} from './endpoints/notifications';
import { keys } from './keys';
import { useApi } from './provider';

export type BellNotification = Notification;
export type { PushPlatform };

/** The bell shows the newest notifications only. */
const BELL_SIZE = 20;

/**
 * Marks the cached notifications read straight away (the ids given, or every one), then refetches
 * the unread count. A failure refetches the list too, putting back what's still unread.
 */
const useMarkRead = () => {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids?: string[]) => markNotificationsRead(api, ids),
    onMutate: async (ids) => {
      await queryClient.cancelQueries({ queryKey: keys.notifications.list });
      const readAt = new Date().toISOString();
      queryClient.setQueryData<Notification[]>(keys.notifications.list, (list) =>
        list?.map((n) => (!n.readAt && (!ids || ids.includes(n.id)) ? { ...n, readAt } : n)),
      );
    },
    onError: () => queryClient.invalidateQueries({ queryKey: keys.notifications.list }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: keys.notifications.unreadCount }),
  });
};

/**
 * The signed-in user's bell: the newest notifications and the unread count. Call `refresh` when
 * something says the bell changed (an SSE event on web, a push or returning to the app on
 * mobile); `markRead` updates the cache straight away.
 */
export const useNotifications = () => {
  const api = useApi();
  const queryClient = useQueryClient();
  const { data: notifications } = useQuery({
    queryKey: keys.notifications.list,
    queryFn: ({ signal }) => listNotifications(api, { first: BELL_SIZE }, signal),
  });
  const { data: unread } = useQuery({
    queryKey: keys.notifications.unreadCount,
    queryFn: ({ signal }) => getUnreadNotificationCount(api, signal),
  });
  const { mutate } = useMarkRead();

  const refresh = useCallback(
    () => queryClient.invalidateQueries({ queryKey: keys.notifications.all }),
    [queryClient],
  );
  /** These notifications, or all of them without ids. */
  const markRead = useCallback((ids?: string[]) => mutate(ids), [mutate]);

  return useMemo(
    () => ({ notifications: notifications ?? [], unread: unread ?? 0, refresh, markRead }),
    [notifications, unread, refresh, markRead],
  );
};

/**
 * Sends the user's pushes to this device, given its Firebase Installation ID. Rejects if the API
 * refuses.
 */
export const useRegisterPushDevice = () => {
  const api = useApi();
  return useCallback(
    (fid: string, platform: PushPlatform) => registerPushDevice(api, fid, platform),
    [api],
  );
};
