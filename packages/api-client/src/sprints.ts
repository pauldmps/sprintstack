import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type CreateSprintInput,
  createSprint,
  getCurrentSprint,
  getSprint,
  listSprints,
} from './endpoints/sprints';
import { keys } from './keys';
import { useApi } from './provider';

/** Waits (no request) until there's a project. */
export const useGetAllSprints = (projectId?: string) => {
  const api = useApi();
  return useQuery({
    queryKey: keys.sprints(projectId ?? ''),
    queryFn: projectId ? ({ signal }) => listSprints(api, projectId, signal) : skipToken,
  });
};

export const useGetSprintById = (id: string) => {
  const api = useApi();
  return useQuery({
    queryKey: keys.sprint(id),
    queryFn: ({ signal }) => getSprint(api, id, signal),
  });
};

/** The project's active sprint (null when none). Waits (no request) until there's a project. */
export const useGetCurrentSprint = (projectId?: string) => {
  const api = useApi();
  return useQuery({
    queryKey: keys.currentSprint(projectId ?? ''),
    queryFn: projectId ? ({ signal }) => getCurrentSprint(api, projectId, signal) : skipToken,
  });
};

/** Refetches the project's sprints, the current one included. */
export const useCreateSprint = () => {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateSprintInput) => createSprint(api, input),
    onSuccess: (_sprint, { projectId }) =>
      queryClient.invalidateQueries({ queryKey: keys.sprints(projectId) }),
  });
};
