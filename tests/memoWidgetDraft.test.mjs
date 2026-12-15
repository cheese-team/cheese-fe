import assert from 'node:assert/strict';
import test from 'node:test';

import { stripHtml } from '../src/lib/textPreview.ts';
import {
  finishMemoWidgetDraft,
  getMemoWidgetSavePayload,
} from '../src/app/(app)/memo/_lib/memoWidgetDraft.ts';

const original = {
  id: 'memo-1',
  createdAt: '2026-12-01T00:00:00Z',
  title: '면접 준비',
  content: '<p><strong>첫 줄</strong></p><p>둘째<br><a href="https://example.org">링크</a></p>',
  color: 'green',
  pinned: false,
};

const draft = {
  original,
  initialContent: stripHtml(original.content),
  title: original.title,
  content: stripHtml(original.content),
  pinned: original.pinned,
};

test('편집을 열고 닫거나 변경을 원복하면 저장하지 않는다', () => {
  assert.equal(getMemoWidgetSavePayload(draft), null);
  assert.equal(getMemoWidgetSavePayload({ ...draft, title: ' 면접 준비 ' }), null);
});

test('부분 저장 실패 후 원래 값으로 되돌리면 기존 서식을 유지한 채 다시 저장한다', () => {
  const restored = { ...draft, needsResave: true };
  const payload = getMemoWidgetSavePayload(restored);

  assert.ok(payload);
  assert.equal(payload.id, original.id);
  assert.equal(payload.title, original.title);
  assert.equal(payload.pinned, original.pinned);
  assert.equal(payload.content, original.content);
  assert.equal(
    getMemoWidgetSavePayload({ ...restored, content: '<수정>' }).content,
    '<p>&lt;수정&gt;</p>',
  );
});

test('제목이나 고정만 바꾸면 서식과 링크를 포함한 HTML 원문을 유지한다', () => {
  for (const change of [{ title: '새 제목' }, { pinned: true }]) {
    const payload = getMemoWidgetSavePayload({ ...draft, ...change });
    assert.deepEqual(payload, {
      ...original,
      ...change,
      imageSrc: undefined,
      deleted: false,
      selected: false,
    });
  }
});

test('본문을 직접 바꾸면 특수 문자를 이스케이프하고 빈 줄을 보존한다', () => {
  const payload = getMemoWidgetSavePayload({ ...draft, content: '<code> &\r\n\r\n끝' });
  assert.equal(payload.content, '<p>&lt;code&gt; &amp;</p><p><br /></p><p>끝</p>');
  assert.equal(getMemoWidgetSavePayload({ ...draft, content: '' }).content, '');
});

test('빈 신규 메모는 무시하고 본문만 작성한 경우 기본 제목으로 저장한다', () => {
  const empty = { title: '', content: ' ', initialContent: '', pinned: false };
  assert.equal(getMemoWidgetSavePayload(empty), null);
  const payload = getMemoWidgetSavePayload({ ...empty, content: '새 메모' });
  assert.equal(payload.id, undefined);
  assert.equal(payload.title, '제목');
  assert.equal(payload.content, '<p>새 메모</p>');
});

test('위젯 저장이 지연되거나 실패하면 기존 초안을 유지하고 재저장 성공 시에만 비운다', async (t) => {
  const changed = { ...draft, title: '새 제목', pinned: true };
  const saveMemo = t.mock.fn(async () => 'loading');
  const actions = { saveMemo, deleteMemo: t.mock.fn() };
  assert.equal(await finishMemoWidgetDraft(changed, 'save', actions), changed);

  saveMemo.mock.mockImplementation(async () => 'error');
  const retained = await finishMemoWidgetDraft(changed, 'save', actions);
  assert.deepEqual(retained, { ...changed, needsResave: true });
  assert.equal(saveMemo.mock.calls[1].arguments[1], original);

  saveMemo.mock.mockImplementation(async () => 'success');
  const reverted = { ...retained, title: original.title, pinned: original.pinned };
  assert.equal(await finishMemoWidgetDraft(reverted, 'save', actions), null);
  assert.equal(saveMemo.mock.calls[2].arguments[0].content, original.content);
  assert.equal(actions.deleteMemo.mock.callCount(), 0);
});

test('수정 중 원본이 사라지면 입력을 보존하고 사용자가 버릴 때 삭제를 재요청하지 않는다', async (t) => {
  const changed = { ...draft, content: '작성 중' };
  const actions = {
    saveMemo: async () => 'not-found',
    deleteMemo: t.mock.fn(async () => 'not-found'),
  };
  const retained = await finishMemoWidgetDraft(changed, 'save', actions);
  assert.deepEqual(retained, { ...changed, isMissing: true, needsResave: true });
  assert.equal(await finishMemoWidgetDraft(retained, 'delete', actions), null);
  assert.equal(actions.deleteMemo.mock.callCount(), 0);
  assert.equal(await finishMemoWidgetDraft(changed, 'delete', actions), null);
  assert.equal(actions.deleteMemo.mock.callCount(), 1);
});

test('위젯 삭제에 실패하면 입력값을 유지하고 새 초안 취소는 서버로 보내지 않는다', async (t) => {
  const changed = { ...draft, content: '작성 중' };
  const deleteMemo = t.mock.fn(async () => {
    throw new Error('삭제 실패');
  });
  const actions = { saveMemo: t.mock.fn(), deleteMemo };
  assert.equal(await finishMemoWidgetDraft(changed, 'delete', actions), changed);
  assert.deepEqual(deleteMemo.mock.calls[0].arguments, [original.id]);
  assert.equal(
    await finishMemoWidgetDraft({ ...changed, original: undefined }, 'delete', actions),
    null,
  );
  assert.equal(deleteMemo.mock.callCount(), 1);
  assert.equal(actions.saveMemo.mock.callCount(), 0);
});
