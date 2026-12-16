import { ForbiddenException } from '@nestjs/common';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import type { Auth } from './auth';

/**
 * The session's active organization. App data always lives in one; someone who signed up from an
 * invite has none until they accept it, so routes that need one answer 403 until then.
 */
export const activeOrganizationOf = (session: UserSession<Auth>) => {
  const { activeOrganizationId } = session.session;
  if (!activeOrganizationId) throw new ForbiddenException('Choose an organization first.');
  return activeOrganizationId;
};
