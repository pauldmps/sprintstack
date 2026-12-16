import type { SprintState } from '../generated/prisma/enums';

export interface SprintModel {
  id: string;
  name: string;
  goal: string | null;
  startDate: Date | null;
  endDate: Date | null;
  state: SprintState;
  capacity: number | null;
}
