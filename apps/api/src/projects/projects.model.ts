import type { Methodology } from '../generated/prisma/enums';

/** A project the viewer is on: enough for the project switcher. */
export interface ProjectModel {
  id: string;
  /** Prefix of item keys, e.g. "PAY" in PAY-1482. */
  key: string;
  name: string;
  description?: string | null;
  methodology: Methodology;
  memberCount: number;
}
