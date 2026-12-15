import assert from 'node:assert/strict';
import test from 'node:test';

import { deleteCalendarEventOnce } from '../src/app/(app)/calendar/_lib/deleteCalendarEventOnce.ts';

test('같은 일정의 다른 칸에서 삭제해도 목록 재조회가 끝나기 전에는 요청을 반복하지 않는다', async (t) => {
  const pending = new Set();
  const request = Promise.withResolvers();
  const refetch = Promise.withResolvers();
  const remove = t.mock.fn(async () => {
    await request.promise;
    await refetch.promise;
  });

  const first = deleteCalendarEventOnce(pending, 'a', remove);
  assert.equal(await deleteCalendarEventOnce(pending, 'a', remove), 'loading');

  request.resolve();
  await request.promise;
  assert.equal(await deleteCalendarEventOnce(pending, 'a', remove), 'loading');
  assert.equal(remove.mock.callCount(), 1);

  refetch.resolve();
  assert.equal(await first, 'success');
  assert.equal(pending.size, 0);
});

test('다른 일정은 동시에 삭제할 수 있고 먼저 끝난 일정만 잠금이 풀린다', async () => {
  const pending = new Set();
  const request = Promise.withResolvers();
  const first = deleteCalendarEventOnce(pending, 'a', () => request.promise);

  assert.equal(await deleteCalendarEventOnce(pending, 'b', async () => {}), 'success');
  assert.deepEqual(pending, new Set(['a']));

  request.resolve();
  await first;
  assert.equal(pending.size, 0);
});

test('삭제 실패 시 오류를 전달하고 같은 일정의 재시도를 허용한다', async () => {
  const pending = new Set();
  const error = new Error('삭제 실패');
  await assert.rejects(
    deleteCalendarEventOnce(pending, 'a', () => Promise.reject(error)),
    error,
  );
  assert.equal(await deleteCalendarEventOnce(pending, 'a', async () => {}), 'success');
});
