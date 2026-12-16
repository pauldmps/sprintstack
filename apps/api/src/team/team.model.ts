import type { ProjectRole, TimeOffType } from '../generated/prisma/enums';

/** Someone on a project's team, as the Team page lists them. */
export interface TeamMemberModel {
  userId: string;
  name: string;
  email: string;
  /** A signed link to their photo. */
  image?: string | null;
  role: ProjectRole;
  /** Job title on this project, falling back to their profile's job title. */
  title?: string | null;
  /** Takes story points. Design and QA don't, so they have days but no points. */
  estimates: boolean;
  joinedAt: Date;
}

/** A non-working day on the project's calendar, on top of weekends. */
export interface HolidayModel {
  id: string;
  /** ISO date, e.g. 2026-10-30. */
  date: string;
  name: string;
}

/** Someone's days off. Shared across every project in the organization. */
export interface TimeOffModel {
  id: string;
  userId: string;
  type: TimeOffType;
  /** First day off, as an ISO date. */
  startDate: string;
  /** Last day off, included, as an ISO date. Same as startDate for a half day. */
  endDate: string;
}

/** Days a member's availability was changed by hand for a sprint, on top of working days minus time off. */
export interface SprintCapacityModel {
  sprintId: string;
  userId: string;
  /** Halves allowed; negative takes days away. */
  adjustmentDays: number;
}
