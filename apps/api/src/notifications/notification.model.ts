import type { NotificationType } from '../generated/prisma/enums';

/** Who caused a notification: just enough to show them, not their account. */
export interface NotificationActorModel {
  id: string;
  name: string;
  image?: string | null;
}

/** The work item a notification is about. */
export interface NotificationWorkItemModel {
  id: string;
  /** e.g. "PAY-1482". */
  key: string;
  title: string;
}

/** The sprint a reminder is about. */
export interface NotificationSprintModel {
  id: string;
  name: string;
}

/** A line in the header's bell. Clients write the text from the type and what it points at. */
export interface NotificationModel {
  id: string;
  type: NotificationType;
  /** Null for sprint reminders, and once the actor's account is deleted. */
  actor?: NotificationActorModel | null;
  workItem?: NotificationWorkItemModel | null;
  sprint?: NotificationSprintModel | null;
  readAt?: Date | null;
  createdAt: Date;
}
