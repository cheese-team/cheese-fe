import { notifyAuthSessionChanged } from '@/lib/authSession';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { logout } from '@/api/auth.api';

export function useLogout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      notifyAuthSessionChanged();
      queryClient.clear();
    },
  });
}
