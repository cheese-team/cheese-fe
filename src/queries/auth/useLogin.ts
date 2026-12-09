import { notifyAuthSessionChanged } from '@/lib/authSession';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { login, loginDemo } from '@/api/auth.api';

export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: Parameters<typeof login>[0] | Parameters<typeof loginDemo>[0]) => {
      if ('profileType' in data) return loginDemo(data);
      return login(data);
    },
    onSuccess: () => {
      notifyAuthSessionChanged();
      queryClient.clear();
    },
  });
}
