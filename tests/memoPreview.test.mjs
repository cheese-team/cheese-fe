import assert from 'node:assert/strict';
import test from 'node:test';

import { getMemoPreview } from '../src/lib/textPreview.ts';
import { getMemoWidgetSavePayload } from '../src/app/(app)/memo/_lib/memoWidgetDraft.ts';

test('직접 입력한 제목은 길어도 원래 제목을 우선한다', () => {
  const title = '면접 일정과 포트폴리오 제출 전 확인해야 할 사항';
  assert.deepEqual(getMemoPreview({ title, content: '<p>안내</p>' }), { title, content: '안내' });
});

test('빈 제목과 기존 기본 제목은 서식과 공백을 정리한 본문으로 표시한다', () => {
  const content = '<p><br></p><p><strong>면접</strong>&nbsp; 준비</p><p>질문 &amp; 답변</p>';
  for (const title of ['', '  ', '제목', ' 제목 ']) {
    assert.deepEqual(getMemoPreview({ title, content }), {
      title: '면접 준비 질문 & 답변',
      content: '면접 준비 질문 & 답변',
    });
  }
});

test('제목을 비운 위젯 메모는 저장값을 바꾸지 않고 본문 수정에 따라 표시 제목이 바뀐다', () => {
  const saved = getMemoWidgetSavePayload({
    title: '',
    initialContent: '',
    content: '자료 <정리> & 공유',
    pinned: false,
  });
  assert.equal(getMemoPreview(saved).title, '자료 <정리> & 공유');
  assert.equal(getMemoPreview({ ...saved, content: '<p>새 본문</p>' }).title, '새 본문');
  assert.equal(saved.title, '제목');
  assert.equal(saved.content, '<p>자료 &lt;정리&gt; &amp; 공유</p>');
});

test('본문에 텍스트가 없으면 기존 기본 제목을 유지한다', () => {
  for (const content of ['', '<p>&nbsp;<br></p>', '<img src="example.png">']) {
    assert.equal(getMemoPreview({ title: '제목', content }).title, '제목');
  }
});

test('본문이 20자를 넘을 때만 이모지를 나누지 않고 말줄임표를 붙이며 전체 본문은 유지한다', () => {
  const first20 = '가'.repeat(19) + '👩‍💻';
  assert.equal(getMemoPreview({ title: '', content: first20 }).title, first20);
  const content = first20 + ' 검색할 뒷부분';
  assert.deepEqual(getMemoPreview({ title: '', content }), { title: first20 + '…', content });
});

test('Intl.Segmenter가 없어도 메모와 일정의 20번째 글자를 쪼개지 않는다', async (t) => {
  const original = Intl.Segmenter;
  t.after(() => {
    Intl.Segmenter = original;
  });
  Intl.Segmenter = undefined;
  const preview = await import('../src/lib/textPreview.ts?no-segmenter');

  for (const last of ['👩‍💻', '🇰🇷', '👍🏽', 'e\u0301', '한']) {
    const first20 = '가'.repeat(19) + last;
    for (const suffix of ['', '다음']) {
      const content = first20 + suffix;
      const expected = suffix ? first20 + '…' : first20;
      assert.equal(preview.getMemoPreview({ title: '', content }).title, expected);
      assert.equal(preview.getCalendarEventTitle('', content), expected);
    }
  }
});
