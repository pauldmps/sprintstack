import { skipToken, useQuery } from '@tanstack/react-query';
import { listActivity } from './endpoints/activity';
import { keys } from './keys';
import { useApi } from './provider';

/** A project's recent activity, newest first. `after` is the last activity id of the previous page. */
export const useGetAllActivities = (projectId?: string, first = 10, after?: string) => {
  const api = useApi();
  return useQuery({
    queryKey: keys.activity(projectId ?? '', first, after),
    queryFn: projectId
      ? ({ signal }) => listActivity(api, projectId, { first, after }, signal)
      : skipToken,
  });
};
