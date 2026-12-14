import assert from 'node:assert/strict';
import test from 'node:test';

import { stripHtml } from '../src/app/(app)/memo/_lib/memoText.ts';
import { getMemoWidgetSavePayload } from '../src/app/(app)/memo/_lib/memoWidgetDraft.ts';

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
