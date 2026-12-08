import { useQuery } from '@tanstack/react-query';
import { getDemoStatus } from '@/api/auth.api';
import { authQueryKeys } from './authQueryKeys';

export function useDemoStatus() {
  return useQuery({
    queryKey: authQueryKeys.demoStatus(),
    staleTime: 5 * 60 * 1000,
    retry: 1,
    queryFn: ({ signal }) => getDemoStatus(signal),
  });
}
