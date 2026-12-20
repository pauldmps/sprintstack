import type { WorkItemFilter } from './endpoints/work-items';

/**
 * Every query key, from general to specific, so a prefix reaches a whole family: invalidating
 * `keys.notifications.all` refetches the bell's list and count. Project-scoped data sits under
 * `project`, apart from the `projects` list, so creating a project doesn't refetch them all.
 */
export const keys = {
  me: ['me'] as const,
  userSearch: (search: string, first: number) => ['users', 'search', { search, first }] as const,

  projects: ['projects'] as const,
  projectUsers: (projectId: string, first?: number) =>
    ['project', projectId, 'users', { first }] as const,
  projectSettings: (projectId: string) => ['project', projectId, 'settings'] as const,
  userPreferences: (projectId: string) => ['project', projectId, 'preferences'] as const,
  activity: (projectId: string, first: number, after?: string) =>
    ['project', projectId, 'activity', { first, after }] as const,
  sprints: (projectId: string) => ['project', projectId, 'sprints'] as const,
  currentSprint: (projectId: string) => ['project', projectId, 'sprints', 'current'] as const,
  sprint: (id: string) => ['sprint', id] as const,

  workItems: ['work-items'] as const,
  /** Every cached list; the last part of each key is its filter (null while it waits for one). */
  workItemLists: ['work-items', 'list'] as const,
  workItemList: (filter: WorkItemFilter | null) => ['work-items', 'list', filter] as const,
  workItem: (id: string) => ['work-items', 'item', id] as const,

  notifications: {
    all: ['notifications'] as const,
    list: ['notifications', 'list'] as const,
    unreadCount: ['notifications', 'unread-count'] as const,
  },
};
