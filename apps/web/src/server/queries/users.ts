import 'server-only';

import { getMe as fetchMe, listProjectUsers } from '@sprintstack/api-client/endpoints/users';
import { cache } from 'react';
import { serverQuery } from '@/server/api';

/** The signed-in person. Deduped per request. */
export const getMe = cache(() => serverQuery((api) => fetchMe(api)));

/** A project's members, by name. Deduped per request. */
export const getUsersByProjectId = cache((projectId: string, first = 8) =>
  serverQuery((api) => listProjectUsers(api, projectId, { first })),
);
