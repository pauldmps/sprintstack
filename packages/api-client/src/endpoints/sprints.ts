// Sprint routes and types, apart from the hooks so Server Components can import them.
import { type ApiFetch, orNull } from '../api';

export type SprintState = 'planned' | 'active' | 'closed';

export interface Sprint {
  id: string;
  name: string;
  goal: string | null;
  /** ISO date-time. */
  startDate: string | null;
  /** ISO date-time. */
  endDate: string | null;
  state: SprintState;
  capacity: number | null;
}

export interface CreateSprintInput {
  projectId: string;
  name: string;
  /** ISO date-time with an offset. */
  startDate: string;
  /** ISO date-time with an offset. */
  endDate: string;
}

export const listSprints = (api: ApiFetch, projectId: string, signal?: AbortSignal) =>
  api<Sprint[]>(`/projects/${projectId}/sprints`, { signal });

/** The project's running sprint, or null when none is. */
export const getCurrentSprint = (api: ApiFetch, projectId: string, signal?: AbortSignal) =>
  orNull(api<Sprint>(`/projects/${projectId}/sprints/current`, { signal }));

export const getSprint = (api: ApiFetch, id: string, signal?: AbortSignal) =>
  api<Sprint>(`/sprints/${id}`, { signal });

export const createSprint = (api: ApiFetch, { projectId, ...body }: CreateSprintInput) =>
  api<Sprint>(`/projects/${projectId}/sprints`, { method: 'POST', body });
