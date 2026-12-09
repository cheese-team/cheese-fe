import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getUserSettings, updateStartPage } from '@/api/mypage.api';
import { mypageQueryKeys } from './mypageQueryKeys';

import type { UserSettings } from '@/api/mypage.api';

export function useUserSettings() {
  return useQuery({
    queryKey: mypageQueryKeys.settings(),
    queryFn: ({ signal }) => getUserSettings(signal),
    staleTime: 60000,
  });
}

export function useUpdateStartPage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateStartPage,
    onSuccess: (settings) => {
      queryClient.setQueryData<UserSettings>(mypageQueryKeys.settings(), (previous) => ({
        ...previous,
        ...settings,
      }));
      return queryClient.invalidateQueries({
        queryKey: mypageQueryKeys.settings(),
        exact: true,
      });
    },
  });
}
