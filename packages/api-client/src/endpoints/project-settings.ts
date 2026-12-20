// Project settings routes and types, apart from the hooks so Server Components can import them.
import { type ApiFetch, orNull } from '../api';

/** Per-project sprint configuration. */
export interface ProjectSettings {
  id: string;
  projectId: string;
  /** Sprint length in days. */
  sprintDuration?: number | null;
  /** Day of week a sprint starts on. */
  sprintStartsOn?: number | null;
  startSprintAutomatically: boolean;
  carryOverIncompleteWork: boolean;
  createdAt: string;
  updatedAt: string;
}

/** The project's settings, or null when it has none yet. */
export const getProjectSettings = (api: ApiFetch, projectId: string, signal?: AbortSignal) =>
  orNull(api<ProjectSettings>(`/projects/${projectId}/settings`, { signal }));
