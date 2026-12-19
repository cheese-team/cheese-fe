import assert from 'node:assert/strict';
import test from 'node:test';

import { saveCalendarEventOnce } from '../src/app/(app)/calendar/_lib/saveCalendarEventOnce.ts';
import {
  getCalendarDialogShortcut,
  keepTabInsideDialog,
  restoreCalendarFocus,
} from '../src/app/(app)/calendar/_ui/popover/calendar-dialog.utils.ts';

test('포커스는 실제 일정 버튼이 있고 창이 닫힌 뒤에만 복귀한다', (t) => {
  const body = {};
  const sidebar = { isConnected: true, focus: t.mock.fn() };
  const trigger = { isConnected: true, focus: t.mock.fn() };
  const panel = { isConnected: true };
  const frames = [];
  globalThis.document = { body, activeElement: sidebar };
  globalThis.requestAnimationFrame = (callback) => frames.push(callback);
  t.after(() => {
    delete globalThis.document;
    delete globalThis.requestAnimationFrame;
  });

  // 빈 날짜를 클릭했을 때 남아 있는 사이드바 링크는 열기 버튼이 아니다.
  restoreCalendarFocus(undefined, panel);
  assert.equal(frames.length, 0);
  assert.equal(sidebar.focus.mock.callCount(), 0);

  document.activeElement = body;
  restoreCalendarFocus(trigger, panel);
  frames.shift()();
  assert.equal(trigger.focus.mock.callCount(), 0);

  restoreCalendarFocus(trigger, panel);
  panel.isConnected = false;
  frames.shift()();
  assert.equal(trigger.focus.mock.callCount(), 1);

  restoreCalendarFocus(trigger, panel);
  document.activeElement = sidebar;
  frames.shift()();
  assert.equal(trigger.focus.mock.callCount(), 1);
});

test('저장 중에는 Tab 및 Shift+Tab으로 비활성화된 폼이나 배경으로 이동하지 않는다', () => {
  for (const shiftKey of [true, false]) {
    const event = new Event('keydown', { cancelable: true });
    Object.assign(event, { key: 'Tab', shiftKey });
    keepTabInsideDialog(event, true);
    assert.equal(event.defaultPrevented, true);
    assert.equal(event.cancelBubble, true);
  }
});

test('한 줄 입력의 Enter로 저장하고 메모·버튼의 일반 Enter는 그대로 둔다', () => {
  const enter = { key: 'Enter' };
  assert.equal(getCalendarDialogShortcut(enter, true), 'save');
  assert.equal(getCalendarDialogShortcut(enter, false), null);
  assert.equal(getCalendarDialogShortcut({ ...enter, shiftKey: true }, false), null);
  assert.equal(getCalendarDialogShortcut({ ...enter, metaKey: true }, false), 'save');
  assert.equal(getCalendarDialogShortcut({ ...enter, ctrlKey: true }, false), 'save');
  assert.equal(getCalendarDialogShortcut({ key: 'Escape' }, false), 'close');
});

test('한글 조합 확정·취소와 키 반복을 일정 저장 또는 취소로 처리하지 않는다', () => {
  for (const key of ['Enter', 'Escape']) {
    assert.equal(getCalendarDialogShortcut({ key, isComposing: true }, true), null);
    assert.equal(getCalendarDialogShortcut({ key, keyCode: 229 }, true), null);
    assert.equal(getCalendarDialogShortcut({ key, repeat: true }, true), null);
  }
});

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
