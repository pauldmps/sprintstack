import type { ActivityAction } from '../generated/prisma/enums';
import type { User } from '../users/users.model';

/** The work item a line points at, with its key already built, e.g. PAY-1482. */
export interface ActivityWorkItemModel {
  id: string;
  number: number;
  /** Project key and number, e.g. PAY-1482. */
  key: string;
  title: string;
}

/** One line of recent activity in a project. */
export interface ActivityModel {
  id: string;
  projectId: string;
  action: ActivityAction;
  /** Details as JSON, e.g. { from, to } or { commentId, quote }. */
  data: unknown;
  /** Null once the actor's account is deleted. */
  actor: User | null;
  /** Null for project-level activity. */
  workItem: ActivityWorkItemModel | null;
  createdAt: Date;
}
