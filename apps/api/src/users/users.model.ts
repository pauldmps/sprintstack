import type { UploadUrlModel } from '@/storage/storage.model';

/** Someone in the viewer's organization: enough to show and mention them, not their account. */
export interface User {
  id: string;
  name: string;
  email: string;
  image?: string | null;
}

/** The signed-in person, with the account details only they see. */
export interface MeModel extends User {
  emailVerified: boolean;
  jobTitle?: string | null;
}

/** Where to send a new profile photo, and the `key` to save with PATCH /me once it's there. */
export interface AvatarUploadModel extends UploadUrlModel {
  key: string;
}
