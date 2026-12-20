// Project routes and types, apart from the hooks so Server Components can import them.
import type { ApiFetch } from '../api';

export type Methodology = 'scrum' | 'kanban';

/** A project the viewer is on: enough for the project switcher. */
export interface Project {
  id: string;
  /** Prefix of item keys, e.g. "PAY" in PAY-1482. */
  key: string;
  name: string;
  description?: string | null;
  methodology: Methodology;
  memberCount: number;
}

export interface CreateProjectInput {
  name: string;
  key: string;
  description?: string | null;
}

/** The viewer's projects in their active organization, by name. */
export const listProjects = (api: ApiFetch, signal?: AbortSignal) =>
  api<Project[]>('/projects', { signal });

/** Answers 409 when another project already uses the key. */
export const createProject = (api: ApiFetch, input: CreateProjectInput) =>
  api<Project>('/projects', { method: 'POST', body: input });
