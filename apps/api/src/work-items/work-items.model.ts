import type { Priority, WorkItemStatus, WorkItemType } from '../generated/prisma/enums';

export interface WorkItemModel {
  id: string;
  projectId: string;
  /** With the project key it makes the item key, e.g. PAY-1482. */
  number: number;
  type: WorkItemType;
  title: string;
  /** A Tiptap JSON document. */
  description: unknown;
  /** An array of { given, when, outcome }. */
  criteria: unknown;
  status: WorkItemStatus;
  atRisk: boolean;
  priority: Priority;
  points: number | null;
  tags: string[];
  startDate: Date | null;
  targetDate: Date | null;
  sprintId: string | null;
  rank: string;
  parentId: string | null;
  assigneeId: string | null;
  reporterId: string | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CommentModel {
  id: string;
  workItemId: string;
  /** A Tiptap JSON document. */
  body: unknown;
  /** Null once the author's account is deleted. */
  authorId: string | null;
  createdAt: Date;
  editedAt: Date | null;
  updatedAt: Date;
}

export interface AttachmentModel {
  id: string;
  workItemId: string;
  /** Null once the uploader's account is deleted. */
  uploadedById: string | null;
  fileName: string;
  storageKey: string;
  mimeType: string;
  url: string;
  sizeBytes: number;
  createdAt: Date;
}
