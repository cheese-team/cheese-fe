import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getUserSettings, updateStartPage } from '@/api/mypage.api';
import { mypageQueryKeys } from './mypageQueryKeys';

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
    onSuccess: async (settings) => {
      await queryClient.cancelQueries({ queryKey: mypageQueryKeys.settings() });
      queryClient.setQueryData(mypageQueryKeys.settings(), settings);
    },
  });
}
