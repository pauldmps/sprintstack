export interface UserPreference {
  id: string;
  userId: string;
  widgets: string[];
  theme: string;
  createdAt: Date;
  updatedAt: Date;
}
