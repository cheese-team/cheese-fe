import assert from 'node:assert/strict';
import test from 'node:test';
import { QueryClient } from '@tanstack/react-query';

import { getCachedUserId, trackUserAccess } from '../src/queries/auth/currentUserCache.ts';
import {
  getSearchHistoryKey,
  readSearchHistory,
  writeSearchHistory,
} from '../src/lib/searchHistoryStorage.ts';

function mockStorage(t, localStorage) {
  globalThis.window = { localStorage };
  t.after(() => {
    delete globalThis.window;
  });
}

test('같은 브라우저의 계정과 메뉴별로 기록을 분리하고 기존 공용 기록을 이관하지 않는다', (t) => {
  const legacy = 'cheese:search-histories:memo';
  const items = new Map([[legacy, '["공용"]']]);
  mockStorage(t, {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
  });

  const memoA = getSearchHistoryKey('memo', 'A');
  const memoB = getSearchHistoryKey('memo', 'B');
  const problemA = getSearchHistoryKey('problem', 'A');

  assert.equal(readSearchHistory(memoA), null);
  writeSearchHistory(memoA, ['면접']);
  assert.equal(readSearchHistory(memoB), null);
  assert.equal(readSearchHistory(problemA), null);

  writeSearchHistory(memoB, ['일정']);
  writeSearchHistory(problemA, ['CSS']);
  assert.deepEqual(JSON.parse(readSearchHistory(getSearchHistoryKey('memo', 'A'))), ['면접']);
  assert.deepEqual(JSON.parse(readSearchHistory(memoB)), ['일정']);
  assert.deepEqual(JSON.parse(readSearchHistory(problemA)), ['CSS']);
  assert.equal(items.get(legacy), '["공용"]');
});

test('사용자를 확인할 수 없으면 저장소를 읽거나 쓰지 않는다', (t) => {
  const getItem = t.mock.fn();
  const setItem = t.mock.fn();
  mockStorage(t, { getItem, setItem });

  for (const userId of [undefined, '', '  ']) {
    const key = getSearchHistoryKey('memo', userId);
    assert.equal(readSearchHistory(key), null);
    assert.equal(writeSearchHistory(key, ['검색어']), false);
  }
  assert.equal(getItem.mock.callCount(), 0);
  assert.equal(setItem.mock.callCount(), 0);
});

test('사용자 재조회 실패 시 기존 기록을 유지하되 인증 거부 뒤에는 재인증을 기다린다', async (t) => {
  const client = new QueryClient();
  const queryKey = ['auth', 'me'];
  t.after(trackUserAccess(client, queryKey));
  const key = () => getSearchHistoryKey('memo', getCachedUserId(client, queryKey));
  const fail = (error) =>
    assert.rejects(
      client.fetchQuery({ queryKey, retry: false, queryFn: () => Promise.reject(error) }),
      error,
    );
  const httpError = (status) => Object.assign(new Error('재조회 실패'), { status });

  await fail(httpError(500));
  assert.equal(key(), null);
  client.setQueryData(queryKey, { account: { userId: 'A' } });
  const keyA = getSearchHistoryKey('memo', 'A');
  await fail(new TypeError('Failed to fetch'));
  assert.equal(key(), keyA);
  await fail(httpError(500));
  assert.equal(key(), keyA);

  for (const status of [401, 403]) {
    await fail(httpError(status));
    assert.equal(key(), null);
    await fail(httpError(500));
    assert.equal(key(), null);
    client.setQueryData(queryKey, { account: { userId: 'A' } });
    assert.equal(key(), keyA);
  }

  client.setQueryData(queryKey, { account: { userId: 'B' } });
  assert.equal(key(), getSearchHistoryKey('memo', 'B'));
  client.clear();
  assert.equal(key(), null);
});

test('저장소 접근이 제한돼도 검색 흐름에 예외를 전파하지 않는다', (t) => {
  const denied = () => {
    throw new Error('저장소 사용 불가');
  };
  mockStorage(t, { getItem: denied, setItem: denied });
  const key = getSearchHistoryKey('memo', 'A');

  assert.equal(readSearchHistory(key), null);
  assert.equal(writeSearchHistory(key, ['검색어']), false);
});
