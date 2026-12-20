// User routes and types, apart from the hooks so Server Components can import them.
import { type ApiFetch, orNull } from '../api';

/** Someone in the viewer's organization: enough to show and mention them. */
export interface User {
  id: string;
  name: string;
  email: string;
  image?: string | null;
}

/** The signed-in person, with the account details only they see. */
export interface Me extends User {
  emailVerified: boolean;
  jobTitle?: string | null;
}

export type AvatarContentType = 'image/png' | 'image/jpeg' | 'image/webp';

/** A presigned S3 POST: send `fields` as form data before the `file` part, to `url`. */
export interface AvatarUpload {
  url: string;
  fields: { name: string; value: string }[];
  /** Save it as `image` with updateMe once the file is there. */
  key: string;
}

/** Leave a field out to keep it; a null image or jobTitle clears it. */
export interface UpdateMeInput {
  name?: string | null;
  jobTitle?: string | null;
  /** The key from createAvatarUpload. */
  image?: string | null;
}

/** The viewer's preferences for a project. */
export interface UserPreferences {
  id: string;
  userId: string;
  widgets: string[];
  theme: string;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateUserPreferencesInput {
  projectId: string;
  widgets?: string[] | null;
  theme?: string | null;
}

export const getMe = (api: ApiFetch, signal?: AbortSignal) => api<Me>('/me', { signal });

export const updateMe = (api: ApiFetch, input: UpdateMeInput) =>
  api<Me>('/me', { method: 'PATCH', body: input });

export const createAvatarUpload = (api: ApiFetch, contentType: AvatarContentType) =>
  api<AvatarUpload>('/me/avatar-upload', { method: 'POST', body: { contentType } });

/** People in the active organization whose name or email matches `search`. At most 50. */
export const searchUsers = (
  api: ApiFetch,
  { search, first }: { search?: string | null; first?: number },
  signal?: AbortSignal,
) => api<User[]>('/users', { query: { search, first }, signal });

/** A project's members, by name. `first` is at most 50 (20 when left out). */
export const listProjectUsers = (
  api: ApiFetch,
  projectId: string,
  { first, after }: { first?: number; after?: string } = {},
  signal?: AbortSignal,
) => api<User[]>(`/projects/${projectId}/users`, { query: { first, after }, signal });

/** The viewer's preferences for a project, or null when none are saved yet. */
export const getUserPreferences = (api: ApiFetch, projectId: string, signal?: AbortSignal) =>
  orNull(api<UserPreferences>(`/projects/${projectId}/preferences`, { signal }));

/** Only the fields sent change; creates the preferences if there are none yet. */
export const updateUserPreferences = (
  api: ApiFetch,
  { projectId, ...body }: UpdateUserPreferencesInput,
) => api<UserPreferences>(`/projects/${projectId}/preferences`, { method: 'PATCH', body });
