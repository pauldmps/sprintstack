import type { QueryClient, QueryKey } from '@tanstack/react-query';
import type { WorkItem, WorkItemFilter } from './endpoints/work-items';
import { keys } from './keys';

type Snapshot = [QueryKey, WorkItem[] | undefined][];

/** Whether an item belongs in the list with this filter. */
const belongsIn = (filter: WorkItemFilter, item: WorkItem) => {
  if (filter.sprintId) return item.sprintId === filter.sprintId;
  if (filter.projectId !== item.projectId) return false;
  if (filter.backlog) return item.sprintId === null;
  return !filter.assigneeId || filter.assigneeId === item.assigneeId;
};

/**
 * Puts an item where it now belongs in every cached list. Lists it stays in get the new version
 * in place, keeping their order; lists it joins get it at the end (the server ranks new and moved
 * items last); lists it left drop it. Also refreshes its own query, if one is cached.
 */
export const syncWorkItem = (queryClient: QueryClient, item: WorkItem) => {
  for (const query of queryClient.getQueryCache().findAll({ queryKey: keys.workItemLists })) {
    const list = query.state.data as WorkItem[] | undefined;
    const filter = query.queryKey[2] as WorkItemFilter | null;
    if (!list || !filter) continue;
    const index = list.findIndex((i) => i.id === item.id);
    const belongs = belongsIn(filter, item);
    let next: WorkItem[] | undefined;
    if (belongs && index >= 0) next = list.map((i) => (i.id === item.id ? item : i));
    else if (belongs) next = [...list, item];
    else if (index >= 0) next = list.filter((i) => i.id !== item.id);
    if (next) queryClient.setQueryData(query.queryKey, next);
  }
  queryClient.setQueryData(keys.workItem(item.id), (current?: WorkItem) => current && item);
};

/** The cached version of an item, from its own query or any list holding it. */
export const findWorkItem = (queryClient: QueryClient, id: string) => {
  const own = queryClient.getQueryData<WorkItem>(keys.workItem(id));
  if (own) return own;
  for (const [, list] of queryClient.getQueriesData<WorkItem[]>({ queryKey: keys.workItemLists })) {
    const found = list?.find((item) => item.id === id);
    if (found) return found;
  }
  return undefined;
};

/** Every cached list and item as they are, to roll an optimistic change back. */
export const snapshotWorkItems = (queryClient: QueryClient): Snapshot =>
  queryClient.getQueriesData<WorkItem[]>({ queryKey: keys.workItems }) as Snapshot;

export const restoreWorkItems = (queryClient: QueryClient, snapshot: Snapshot) => {
  for (const [key, data] of snapshot) queryClient.setQueryData(key, data);
};
