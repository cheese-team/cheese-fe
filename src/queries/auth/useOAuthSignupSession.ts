import { useQuery } from '@tanstack/react-query';

import { getOAuthSignupSession } from '@/api/auth.api';

import { authQueryKeys } from './authQueryKeys';

export function useOAuthSignupSession(enabled = true) {
  return useQuery({
    queryKey: authQueryKeys.oauthSignupSession(),
    queryFn: getOAuthSignupSession,
    enabled,
    retry: false,
    refetchOnWindowFocus: false,
  });
}
