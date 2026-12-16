import { NotFoundException } from '@nestjs/common';

/**
 * Answers 404 for a lookup that found nothing. Nest sends an empty 200 for a null return, which
 * clients can't tell from success.
 */
export const orNotFound = async <T>(lookup: Promise<T | null | undefined>, message: string) => {
  const value = await lookup;
  if (value == null) throw new NotFoundException(message);
  return value;
};
