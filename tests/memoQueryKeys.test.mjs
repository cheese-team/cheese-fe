import assert from 'node:assert/strict';
import test from 'node:test';
import { QueryClient, QueryObserver } from '@tanstack/react-query';

import { memoQueryKeys, refreshMemoLists } from '../src/queries/memo/memoQueryKeys.ts';

test('같은 사용자의 목록·휴지통·위젯은 따로 보관하고 변경 후 함께 무효화한다', async (t) => {
  const client = new QueryClient();
  t.after(() => client.clear());
  const sources = ['active', 'deleted', 'widget'];
  const otherUserKey = memoQueryKeys.list('B', 'active');
  client.setQueryData(otherUserKey, ['B']);

  for (const source of sources) {
    client.setQueryData(memoQueryKeys.list('A', source), [source]);
  }
  await client.invalidateQueries({ queryKey: memoQueryKeys.data('A') });

  for (const source of sources) {
    const key = memoQueryKeys.list('A', source);
    assert.deepEqual(client.getQueryData(key), [source]);
    assert.equal(client.getQueryState(key).isInvalidated, true);
  }
  assert.equal(client.getQueryState(otherUserKey).isInvalidated, false);
});

test('수정 후 닫힌 위젯의 이전 본문은 비우고 열려 있는 목록만 다시 조회한다', async (t) => {
  const client = new QueryClient();
  const calls = [];
  const observe = (source, enabled) => {
    const queryKey = memoQueryKeys.list('A', source);
    client.setQueryData(queryKey, ['old']);
    const observer = new QueryObserver(client, {
      queryKey,
      enabled,
      staleTime: Infinity,
      queryFn: async () => {
        calls.push(source);
        return ['new'];
      },
    });
    const unsubscribe = observer.subscribe(() => {});
    t.after(unsubscribe);
    return queryKey;
  };
  const active = observe('active', true);
  const widget = observe('widget', false);
  const trash = memoQueryKeys.list('A', 'deleted');
  const other = memoQueryKeys.list('B', 'active');
  client.setQueryData(trash, ['deleted']);
  client.setQueryData(other, ['B']);

  await refreshMemoLists(client, 'A');
  assert.deepEqual(calls, ['active']);
  assert.deepEqual(client.getQueryData(active), ['new']);
  assert.equal(client.getQueryData(widget), undefined);
  assert.equal(client.getQueryData(trash), undefined);
  assert.deepEqual(client.getQueryData(other), ['B']);
  t.after(() => client.clear());
});

test(
  '삭제 전에 시작한 휴지통 첫 조회가 늦게 끝나도 갱신 결과를 덮지 않는다',
  { timeout: 2000 },
  async (t) => {
    const client = new QueryClient();
    const queryKey = memoQueryKeys.list('A', 'deleted');
    const first = Promise.withResolvers();
    let calls = 0;
    const observer = new QueryObserver(client, {
      queryKey,
      queryFn: () => (++calls === 1 ? first.promise : Promise.resolve(['deleted'])),
    });
    const unsubscribe = observer.subscribe(() => {});
    t.after(() => {
      unsubscribe();
      client.clear();
    });
    await refreshMemoLists(client, 'A');
    assert.equal(calls, 2);
    assert.deepEqual(client.getQueryData(queryKey), ['deleted']);

    first.resolve([]);
    await new Promise((resolve) => setImmediate(resolve));
    assert.deepEqual(client.getQueryData(queryKey), ['deleted']);
  },
);

function setupDelayedRefreshes(t, initial) {
  const client = new QueryClient();
  const queryKey = memoQueryKeys.list('A', 'active');
  client.setQueryData(queryKey, initial);
  const requests = [];
  const observer = new QueryObserver(client, {
    queryKey,
    staleTime: Infinity,
    retry: false,
    queryFn: () => {
      const request = Promise.withResolvers();
      requests.push(request);
      return request.promise;
    },
  });
  const unsubscribe = observer.subscribe(() => {});
  t.after(() => {
    unsubscribe();
    client.clear();
  });

  const snapshots = [];
  const refresh = async (savedMemo) => {
    await refreshMemoLists(client, 'A', savedMemo);
    snapshots.push(client.getQueryData(queryKey));
  };
  return { client, queryKey, requests, snapshots, refresh };
}

test(
  '같은 계정의 갱신이 교체되면 앞선 호출도 마지막 조회 결과를 기다린다',
  { timeout: 2000 },
  async (t) => {
    const { client, requests, snapshots, refresh } = setupDelayedRefreshes(t, ['old']);
    const pending = [];
    for (let i = 0; i < 3; i++) {
      pending.push(refresh());
      await new Promise((resolve) => setImmediate(resolve));
    }
    await refreshMemoLists(client, 'B');
    assert.equal(requests.length, 3);
    assert.deepEqual(snapshots, []);
    requests[2].resolve(['new']);
    await Promise.all(pending);
    assert.deepEqual(snapshots, [['new'], ['new'], ['new']]);
  },
);

test(
  '위젯 저장 후 대체 조회가 실패하고 취소된 조회가 늦게 도착해도 저장한 본문을 유지한다',
  { timeout: 2000 },
  async (t) => {
    const before = { id: '1', content: 'old' };
    const saved = { ...before, content: 'saved' };
    const { client, queryKey, requests, snapshots, refresh } = setupDelayedRefreshes(t, [before]);
    const widgetSave = refresh(saved);
    await new Promise((resolve) => setImmediate(resolve));
    const pinChange = refresh();
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(requests.length, 2);
    assert.deepEqual(snapshots, []);

    requests[1].reject(new Error('offline'));
    await Promise.all([widgetSave, pinChange]);
    assert.equal(client.getQueryState(queryKey).status, 'error');
    assert.deepEqual(snapshots, [[saved], [saved]]);

    requests[0].resolve([before]);
    await new Promise((resolve) => setImmediate(resolve));
    assert.deepEqual(client.getQueryData(queryKey), [saved]);
  },
);

test('재조회 실패 시 저장한 메모만 갱신하고 삭제된 메모는 다시 편집하지 않는다', async (t) => {
  const client = new QueryClient();
  const before = { id: '1', content: 'old' };
  const saved = { ...before, content: 'new' };
  const other = { id: '2', content: 'other' };
  const observe = (source, data) => {
    const queryKey = memoQueryKeys.list('A', source);
    client.setQueryData(queryKey, data);
    const observer = new QueryObserver(client, {
      queryKey,
      staleTime: Infinity,
      retry: false,
      queryFn: async () => {
        throw new Error('offline');
      },
    });
    t.after(observer.subscribe(() => {}));
    return queryKey;
  };
  const active = observe('active', [before, other]);
  const widget = observe('widget', [other]);
  const anotherUser = memoQueryKeys.list('B', 'active');
  client.setQueryData(anotherUser, [before]);

  await refreshMemoLists(client, 'A', saved);
  assert.equal(client.getQueryState(active).status, 'error');
  assert.deepEqual(client.getQueryData(active), [saved, other]);
  assert.deepEqual(client.getQueryData(widget), [other]);
  assert.deepEqual(client.getQueryData(anotherUser), [before]);

  await refreshMemoLists(client, 'A', { ...saved, deleted: true });
  assert.deepEqual(client.getQueryData(active), [other]);
  t.after(() => client.clear());
});
