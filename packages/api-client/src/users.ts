import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import {
  type AvatarContentType,
  createAvatarUpload,
  getMe,
  getUserPreferences,
  listProjectUsers,
  searchUsers,
  type UpdateMeInput,
  type UpdateUserPreferencesInput,
  updateMe,
  updateUserPreferences,
} from './endpoints/users';
import { keys } from './keys';
import { useApi } from './provider';

/**
 * Searches people in the viewer's active organization by name or email. Repeated searches come
 * from the cache for a minute.
 */
export const useSearchUsers = (first = 8) => {
  const api = useApi();
  const queryClient = useQueryClient();
  return useCallback(
    (search: string) =>
      queryClient.fetchQuery({
        queryKey: keys.userSearch(search, first),
        queryFn: ({ signal }) => searchUsers(api, { search, first }, signal),
        staleTime: 60_000,
      }),
    [api, queryClient, first],
  );
};

/**
 * The rich text editor's `searchMentions`: people in the active organization, with their email
 * underneath. Returns the editor's MentionItem shape without depending on @sprintstack/ui.
 *
 *   <RichTextEditor searchMentions={useSearchMentions()} />
 */
export const useSearchMentions = () => {
  const search = useSearchUsers();
  return useCallback(
    async (query: string) =>
      (await search(query)).map(({ id, name, email }) => ({
        id,
        label: name,
        description: email,
      })),
    [search],
  );
};

/** A project's members, by name. `first` is at most 50; 0 takes the API's default (20). */
export const useGetUsersByProjectId = (projectId?: string, first = 0) => {
  const api = useApi();
  const page = first > 0 ? first : undefined;
  return useQuery({
    queryKey: keys.projectUsers(projectId ?? '', page),
    queryFn: projectId
      ? ({ signal }) => listProjectUsers(api, projectId, { first: page }, signal)
      : skipToken,
  });
};

export const useGetMe = () => {
  const api = useApi();
  return useQuery({ queryKey: keys.me, queryFn: ({ signal }) => getMe(api, signal) });
};

/** Everything showing the signed-in person picks up the change without a refetch. */
export const useUpdateMe = () => {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateMeInput) => updateMe(api, input),
    onSuccess: (me) => queryClient.setQueryData(keys.me, me),
  });
};

/** Starts a profile photo upload. Save its `key` as `image` with useUpdateMe once it's there. */
export const useCreateAvatarUpload = () => {
  const api = useApi();
  return useMutation({
    mutationFn: (contentType: AvatarContentType) => createAvatarUpload(api, contentType),
  });
};

/**
 * The viewer's preferences for a project (null when none are saved yet). Waits (no request) until
 * there's a project.
 */
export const useGetUserPreferences = (projectId: string | undefined) => {
  const api = useApi();
  return useQuery({
    queryKey: keys.userPreferences(projectId ?? ''),
    queryFn: projectId ? ({ signal }) => getUserPreferences(api, projectId, signal) : skipToken,
  });
};

export const useUpdateUserPreferences = () => {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateUserPreferencesInput) => updateUserPreferences(api, input),
    onSuccess: (preferences, { projectId }) =>
      queryClient.setQueryData(keys.userPreferences(projectId), preferences),
  });
};
