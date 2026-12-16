/** Per-project sprint configuration. */
export interface ProjectSettingsModel {
  id: string;
  projectId: string;
  /** Sprint length in days. */
  sprintDuration?: number | null;
  /** Day of week a sprint starts on. */
  sprintStartsOn?: number | null;
  startSprintAutomatically: boolean;
  carryOverIncompleteWork: boolean;
  createdAt: Date;
  updatedAt: Date;
}
