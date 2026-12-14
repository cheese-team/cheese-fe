import assert from 'node:assert/strict';
import test from 'node:test';

import { saveCalendarEventOnce } from '../src/app/(app)/calendar/_lib/saveCalendarEventOnce.ts';

test('저장과 목록 재조회가 끝날 때까지 같은 팝오버의 연속 클릭을 무시한다', async () => {
  const saving = { current: false };
  const changes = [];
  const request = Promise.withResolvers();
  const refetch = Promise.withResolvers();
  let calls = 0;
  const commit = async () => {
    calls++;
    await request.promise;
    await refetch.promise;
  };
  const save = () => saveCalendarEventOnce(saving, commit, (busy) => changes.push(busy));

  const first = save();
  await save();
  request.resolve();
  await request.promise;
  await save();
  assert.equal(calls, 1);
  assert.deepEqual(changes, [true]);

  refetch.resolve();
  await first;
  assert.equal(saving.current, false);
  assert.deepEqual(changes, [true, false]);
});

test('저장 실패 후에는 같은 팝오버에서 다시 저장할 수 있다', async () => {
  const saving = { current: false };
  const changes = [];
  const onChange = (busy) => changes.push(busy);
  const error = new Error('저장 실패');

  await assert.rejects(
    saveCalendarEventOnce(saving, () => Promise.reject(error), onChange),
    error,
  );
  assert.equal(saving.current, false);

  await saveCalendarEventOnce(saving, async () => {}, onChange);
  assert.deepEqual(changes, [true, false, true, false]);
});

test('다른 팝오버의 저장 요청은 서로 차단하지 않는다', async () => {
  const first = { current: false };
  const second = { current: false };
  const request = Promise.withResolvers();
  const changes = [];
  const pending = saveCalendarEventOnce(
    first,
    () => request.promise,
    () => {},
  );

  await saveCalendarEventOnce(
    second,
    async () => {},
    (busy) => changes.push(busy),
  );
  assert.deepEqual(changes, [true, false]);
  assert.equal(first.current, true);

  request.resolve();
  await pending;
});
