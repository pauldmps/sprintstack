import { z } from 'zod';

// Keep in step with packages/shared/src/schemas/profile.ts.
export const avatarContentTypeSchema = z.enum(['image/png', 'image/jpeg', 'image/webp']);
export const nameSchema = z.string().trim().min(1).max(80).nullish();
export const jobTitleSchema = z.string().trim().max(80).nullish();
export const userSearchSchema = z.string().trim().max(100).nullish();

export const avatarUploadSchema = z.object({ contentType: avatarContentTypeSchema });

/** Leave a field out to keep it; a null image or jobTitle clears it. */
export const updateMeSchema = z.object({
  name: nameSchema,
  jobTitle: jobTitleSchema,
  /** The key from POST /me/avatar-upload. */
  image: z.string().nullish(),
});
