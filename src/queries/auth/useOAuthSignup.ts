import { notifyAuthSessionChanged } from '@/lib/authSession';
import { hashKey, useMutation, useQueryClient } from '@tanstack/react-query';

import { signupWithOAuth } from '@/api/auth.api';
import { authQueryKeys } from './authQueryKeys';

export function useOAuthSignup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: signupWithOAuth,
    onSuccess: () => {
      notifyAuthSessionChanged();
      // 완료 화면이 사용하는 일회성 가입 세션은 이동 전까지 보존한다.
      queryClient.removeQueries({
        predicate: (query) => query.queryHash !== hashKey(authQueryKeys.oauthSignupSession()),
      });
    },
  });
}
