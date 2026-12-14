'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { hashKey, useQueryClient } from '@tanstack/react-query';

import type { CurrentUser } from '@/api/auth.api';
import {
  getSearchHistoryKey,
  readSearchHistory,
  writeSearchHistory,
} from '@/lib/searchHistoryStorage';
import { authQueryKeys } from '@/queries/auth/authQueryKeys';

const SEARCH_HISTORY_EVENT_NAME = 'cheese-search-history-change';
const CURRENT_USER_QUERY_HASH = hashKey(authQueryKeys.me());

function getServerSnapshot() {
  return null;
}

function parseHistories(snapshot: string | null, fallbackHistories: readonly string[]) {
  if (snapshot === null) return [...fallbackHistories];

  try {
    const parsed = JSON.parse(snapshot);

    if (!Array.isArray(parsed)) {
      return [...fallbackHistories];
    }

    const histories = parsed.filter((item): item is string => typeof item === 'string');

    if (histories.length === 0) {
      return [...fallbackHistories];
    }

    return histories;
  } catch {
    return [...fallbackHistories];
  }
}

export function useSearchHistories(
  scope: string,
  defaultHistories: readonly string[] = [],
  maxCount = 5,
) {
  const queryClient = useQueryClient();

  // 검색 화면을 열 때 인증 요청을 추가하지 않고 로그아웃 시 캐시 제거도 감지한다.
  const subscribeToUser = useCallback(
    (onChange: () => void) =>
      queryClient.getQueryCache().subscribe(({ query }) => {
        if (query.queryHash === CURRENT_USER_QUERY_HASH) onChange();
      }),
    [queryClient],
  );
  const getCurrentKey = useCallback(() => {
    const user = queryClient.getQueryState<CurrentUser>(authQueryKeys.me());
    return user?.status === 'success'
      ? getSearchHistoryKey(scope, user.data?.account.userId)
      : null;
  }, [queryClient, scope]);

  const storageKey = useSyncExternalStore(subscribeToUser, getCurrentKey, getServerSnapshot);
  const getSnapshot = useCallback(() => readSearchHistory(storageKey), [storageKey]);

  const subscribe = useCallback((onStoreChange: () => void) => {
    if (typeof window === 'undefined') {
      return () => {};
    }

    window.addEventListener('storage', onStoreChange);
    window.addEventListener(SEARCH_HISTORY_EVENT_NAME, onStoreChange);

    return () => {
      window.removeEventListener('storage', onStoreChange);
      window.removeEventListener(SEARCH_HISTORY_EVENT_NAME, onStoreChange);
    };
  }, []);

  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const histories = useMemo(() => {
    return parseHistories(snapshot, defaultHistories).slice(0, maxCount);
  }, [defaultHistories, maxCount, snapshot]);

  const saveHistories = useCallback(
    (nextHistories: string[]) => {
      if (!storageKey || storageKey !== getCurrentKey()) return;

      if (writeSearchHistory(storageKey, nextHistories.slice(0, maxCount))) {
        window.dispatchEvent(new Event(SEARCH_HISTORY_EVENT_NAME));
      }
    },
    [getCurrentKey, maxCount, storageKey],
  );

  const addHistory = useCallback(
    (keyword: string) => {
      const normalizedKeyword = keyword.trim();

      if (!normalizedKeyword) return;

      const nextHistories = [
        normalizedKeyword,
        ...histories.filter((history) => history !== normalizedKeyword),
      ];

      saveHistories(nextHistories);
    },
    [histories, saveHistories],
  );

  const removeHistory = useCallback(
    (keyword: string) => {
      const nextHistories = histories.filter((history) => history !== keyword);

      if (nextHistories.length === 0) {
        saveHistories([]);
        return;
      }

      saveHistories(nextHistories);
    },
    [histories, saveHistories],
  );

  const clearHistories = useCallback(() => {
    saveHistories([]);
  }, [saveHistories]);

  return {
    histories,
    addHistory,
    removeHistory,
    clearHistories,
  };
}
