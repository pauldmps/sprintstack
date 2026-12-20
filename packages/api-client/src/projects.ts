import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type CreateProjectInput,
  createProject,
  listProjects,
  type Project,
} from './endpoints/projects';
import { keys } from './keys';
import { useApi } from './provider';

/** The viewer's projects in their active organization, by name, for the project switcher. */
export const useProjects = () => {
  const api = useApi();
  return useQuery({
    queryKey: keys.projects,
    queryFn: ({ signal }) => listProjects(api, signal),
  });
};

/**
 * Adds the new project to the switcher straight away, so it can be selected before the list is
 * refetched. Fails with a 409 ApiError when the key is taken.
 */
export const useCreateProject = () => {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateProjectInput) => createProject(api, input),
    onSuccess: (project) => {
      queryClient.setQueryData<Project[]>(keys.projects, (projects) =>
        projects ? [...projects, project].sort((a, b) => a.name.localeCompare(b.name)) : [project],
      );
      return queryClient.invalidateQueries({ queryKey: keys.projects, exact: true });
    },
  });
};
