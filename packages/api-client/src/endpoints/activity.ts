// Activity routes and types, apart from the hooks so Server Components can import them.
import type { ApiFetch } from '../api';
import type { User } from './users';

export type ActivityAction =
  | 'created'
  | 'updated'
  | 'status_changed'
  | 'assigned'
  | 'sprint_changed'
  | 'commented'
  | 'linked'
  | 'attached'
  | 'deleted';

/** One line of recent activity in a project. */
export interface Activity {
  id: string;
  projectId: string;
  action: ActivityAction;
  /** Details as JSON, e.g. { from, to } or { commentId, quote }. */
  data: unknown;
  /** Null once the actor's account is deleted. */
  actor: User | null;
  /** Null for project-level activity. */
  workItem: { id: string; number: number; key: string; title: string } | null;
  createdAt: string;
}

/** Newest first. `first` is at most 50; `after` is the last activity id of the previous page. */
export const listActivity = (
  api: ApiFetch,
  projectId: string,
  { first, after }: { first?: number; after?: string } = {},
  signal?: AbortSignal,
) => api<Activity[]>(`/projects/${projectId}/activity`, { query: { first, after }, signal });
