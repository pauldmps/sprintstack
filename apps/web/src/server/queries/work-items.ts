import 'server-only';

import { listWorkItems } from '@sprintstack/api-client/endpoints/work-items';
import { cache } from 'react';
import { serverQuery } from '@/server/api';

/** A project's work items. Deduped per request. */
export const getWorkItemsByProjectId = cache((projectId: string) =>
  serverQuery((api) => listWorkItems(api, { projectId })),
);

/** A project's work items assigned to the given user. Deduped per request. */
export const getWorkItemsByAssignee = cache((projectId: string, userId: string) =>
  serverQuery((api) => listWorkItems(api, { projectId, assigneeId: userId })),
);
