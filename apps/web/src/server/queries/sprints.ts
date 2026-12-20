import 'server-only';

import { getCurrentSprint as fetchCurrentSprint } from '@sprintstack/api-client/endpoints/sprints';
import { cache } from 'react';
import { serverQuery } from '@/server/api';

/** The project's active sprint, or null when none is running. Deduped per request. */
export const getCurrentSprint = cache((projectId: string) =>
  serverQuery((api) => fetchCurrentSprint(api, projectId)),
);
