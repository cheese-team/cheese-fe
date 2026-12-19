'use client';

import { useEffect, useRef, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

import { AUTH_SESSION_EVENT, getAuthSessionRevision } from '@/lib/authSession';
import { authQueryKeys } from '@/queries/auth/authQueryKeys';
import { trackUserAccess } from '@/queries/auth/currentUserCache';

import type { ReactNode } from 'react';

type QueryProviderProps = {
  children: ReactNode;
  initialSessionRevision: string;
};

export default function QueryProvider({ children, initialSessionRevision }: QueryProviderProps) {
  const revisionRef = useRef(initialSessionRevision);
  const reloadingRef = useRef(false);
  const [queryClient] = useState(() => {
    const client = new QueryClient({
      defaultOptions: {
        queries: {
          staleTime: 1000 * 60,
          gcTime: 1000 * 60 * 10,
          retry: 1,
          refetchOnWindowFocus: false,
        },
        mutations: {
          retry: 0,
        },
      },
    });
    trackUserAccess(client, authQueryKeys.me());
    return client;
  });

  useEffect(() => {
    const onLocalChange = () => {
      revisionRef.current = getAuthSessionRevision();
    };
    const checkSession = () => {
      if (reloadingRef.current || revisionRef.current === getAuthSessionRevision()) return;
      reloadingRef.current = true;
      queryClient.clear();
      // 서버 인증과 이전 계정의 폼/모달 상태도 함께 초기화한다.
      window.location.reload();
    };
    // 쿠키만 확인하므로 주기적인 API 요청은 발생하지 않는다.
    const interval = window.setInterval(checkSession, 1000);
    const channel =
      typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(AUTH_SESSION_EVENT);
    if (channel) channel.onmessage = checkSession;
    window.addEventListener(AUTH_SESSION_EVENT, onLocalChange);
    window.addEventListener('focus', checkSession);
    window.addEventListener('pageshow', checkSession);
    document.addEventListener('visibilitychange', checkSession);
    checkSession();
    return () => {
      window.clearInterval(interval);
      channel?.close();
      window.removeEventListener(AUTH_SESSION_EVENT, onLocalChange);
      window.removeEventListener('focus', checkSession);
      window.removeEventListener('pageshow', checkSession);
      document.removeEventListener('visibilitychange', checkSession);
    };
  }, [queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      {children}

      {process.env.NODE_ENV === 'development' && <ReactQueryDevtools initialIsOpen={false} />}
    </QueryClientProvider>
  );
}
