import { skipToken, useQuery } from '@tanstack/react-query';
import { getProjectSettings } from './endpoints/project-settings';
import { keys } from './keys';
import { useApi } from './provider';

/** The project's settings (null when it has none yet). Waits (no request) until there's a project. */
export const useGetProjectSettings = (projectId?: string) => {
  const api = useApi();
  return useQuery({
    queryKey: keys.projectSettings(projectId ?? ''),
    queryFn: projectId ? ({ signal }) => getProjectSettings(api, projectId, signal) : skipToken,
  });
};
