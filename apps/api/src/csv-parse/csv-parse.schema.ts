import { z } from 'zod';

/** The file's text, up to 100,000 characters. */
export const csvContentSchema = z
  .string()
  .min(1, 'The file is empty.')
  .max(100_000, 'The file is over 100,000 characters.');

/** The client reads the file and sends its text, so no multipart upload is needed. */
export const csvImportSchema = z.object({ content: csvContentSchema });
