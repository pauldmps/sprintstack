import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type CreateWorkItemInput,
  createWorkItem,
  listWorkItems,
  type UpdateWorkItemInput,
  updateWorkItem,
  type WorkItemFilter,
} from './endpoints/work-items';
import { keys } from './keys';
import { useApi } from './provider';
import { findWorkItem, restoreWorkItems, snapshotWorkItems, syncWorkItem } from './work-item-lists';

/** A list of work items. Waits (no request) while `filter` is null. */
const useWorkItems = (filter: WorkItemFilter | null) => {
  const api = useApi();
  return useQuery({
    queryKey: keys.workItemList(filter),
    queryFn: filter ? ({ signal }) => listWorkItems(api, filter, signal) : skipToken,
  });
};

export const useGetWorkItemsByProjectId = (projectId?: string) =>
  useWorkItems(projectId ? { projectId } : null);

export const useGetWorkItemsBySprintId = (sprintId?: string) =>
  useWorkItems(sprintId ? { sprintId } : null);

/** The project's work items in no sprint. */
export const useGetWorkItemsInBacklog = (projectId?: string) =>
  useWorkItems(projectId ? { projectId, backlog: true } : null);

export const useGetWorkItemsByAssignee = (userId?: string, projectId?: string) =>
  useWorkItems(userId && projectId ? { projectId, assigneeId: userId } : null);

/** Adds the new item to the end of each cached list it belongs in. */
export const useCreateWorkItem = () => {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateWorkItemInput) => createWorkItem(api, input),
    onSuccess: (item) => syncWorkItem(queryClient, item),
  });
};

/**
 * Applies the changed fields straight away, so a dragged item lands in its new sprint before the
 * server answers. The server's version replaces it, or every list is rolled back if it fails.
 */
export const useUpdateWorkItem = () => {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateWorkItemInput) => updateWorkItem(api, input),
    onMutate: async ({ id, ...changes }) => {
      // A list fetch landing now would overwrite the optimistic change with the old version.
      await queryClient.cancelQueries({ queryKey: keys.workItems });
      const snapshot = snapshotWorkItems(queryClient);
      const current = findWorkItem(queryClient, id);
      if (current) {
        const sent = Object.entries(changes).filter(([, value]) => value !== undefined);
        syncWorkItem(queryClient, { ...current, ...Object.fromEntries(sent) });
      }
      return { snapshot };
    },
    onError: (_error, _input, context) => {
      if (context) restoreWorkItems(queryClient, context.snapshot);
    },
    onSuccess: (item) => syncWorkItem(queryClient, item),
  });
};
