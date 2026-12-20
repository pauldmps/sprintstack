// Work item routes and types, apart from the hooks so Server Components can import them.
import type { ApiFetch } from '../api';

export type WorkItemType = 'epic' | 'feature' | 'story' | 'bug' | 'task';
export type WorkItemStatus = 'todo' | 'in_progress' | 'in_review' | 'blocked' | 'done';
export type Priority = 'highest' | 'high' | 'medium' | 'low' | 'lowest';

/** One acceptance criterion: Given · When · Then. */
export interface Criterion {
  given: string;
  when: string;
  outcome: string;
}

/** A Tiptap JSON document. */
export type RichTextDoc = { type: 'doc' } & Record<string, unknown>;

export interface WorkItem {
  id: string;
  projectId: string;
  /** With the project key it makes the item key, e.g. PAY-1482. */
  number: number;
  type: WorkItemType;
  title: string;
  description: RichTextDoc | null;
  criteria: Criterion[] | null;
  status: WorkItemStatus;
  atRisk: boolean;
  priority: Priority;
  points: number | null;
  tags: string[];
  /** ISO date-time. */
  startDate: string | null;
  /** ISO date-time. */
  targetDate: string | null;
  sprintId: string | null;
  rank: string;
  parentId: string | null;
  assigneeId: string | null;
  reporterId: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Dates are ISO date-times with an offset, e.g. 2026-12-16T00:00:00Z. */
export interface CreateWorkItemInput {
  projectId: string;
  type: WorkItemType;
  title: string;
  description?: RichTextDoc | null;
  criteria?: Criterion[] | null;
  status?: WorkItemStatus | null;
  atRisk?: boolean | null;
  priority?: Priority | null;
  points?: number | null;
  tags?: string[] | null;
  startDate?: string | null;
  targetDate?: string | null;
  sprintId?: string | null;
  parentId?: string | null;
  assigneeId?: string | null;
}

/** Only the fields sent change; null clears a field that can be empty. */
export interface UpdateWorkItemInput {
  id: string;
  type?: WorkItemType;
  title?: string;
  description?: RichTextDoc;
  criteria?: Criterion[];
  status?: WorkItemStatus;
  atRisk?: boolean;
  priority?: Priority;
  points?: number | null;
  tags?: string[];
  startDate?: string | null;
  targetDate?: string | null;
  sprintId?: string | null;
  parentId?: string | null;
  assigneeId?: string | null;
}

/**
 * Which work items a list holds. Each list's query key ends with its filter, so a changed item
 * can be placed in (or taken out of) every cached list (src/work-item-lists.ts).
 */
export type WorkItemFilter =
  | { projectId: string; assigneeId?: string; backlog?: undefined; sprintId?: undefined }
  | { projectId: string; backlog: true; assigneeId?: undefined; sprintId?: undefined }
  | { sprintId: string; projectId?: undefined; assigneeId?: undefined; backlog?: undefined };

export const listWorkItems = (api: ApiFetch, filter: WorkItemFilter, signal?: AbortSignal) => {
  if (filter.sprintId) return api<WorkItem[]>(`/sprints/${filter.sprintId}/work-items`, { signal });
  if (filter.backlog) return api<WorkItem[]>(`/projects/${filter.projectId}/backlog`, { signal });
  return api<WorkItem[]>(`/projects/${filter.projectId}/work-items`, {
    query: { assigneeId: filter.assigneeId },
    signal,
  });
};

export const getWorkItem = (api: ApiFetch, id: string, signal?: AbortSignal) =>
  api<WorkItem>(`/work-items/${id}`, { signal });

/** The viewer is the reporter; it goes last in its group. */
export const createWorkItem = (api: ApiFetch, input: CreateWorkItemInput) =>
  api<WorkItem>('/work-items', { method: 'POST', body: input });

export const updateWorkItem = (api: ApiFetch, { id, ...changes }: UpdateWorkItemInput) =>
  api<WorkItem>(`/work-items/${id}`, { method: 'PATCH', body: changes });
