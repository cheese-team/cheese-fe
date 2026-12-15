import assert from 'node:assert/strict';
import test from 'node:test';

import { getCalendarEventTitle } from '../src/lib/textPreview.ts';

test('일정에 직접 입력한 제목은 메모보다 우선하며 길이 제한을 적용하지 않는다', () => {
  const title = '다음 주 수요일까지 포트폴리오와 지원서 제출하기';
  assert.equal(getCalendarEventTitle(`  ${title}  `, '제출 자료 확인'), title);
  assert.equal(getCalendarEventTitle('제목', '임의의 메모'), '제목');
});

test('제목이 없으면 메모의 줄바꿈과 공백만 정리하고 평문 특수 문자를 유지한다', () => {
  const memo = ' \n  <면접>\t준비  &\r\n질문 정리  ';
  for (const title of ['', '  ', null, undefined]) {
    assert.equal(getCalendarEventTitle(title, memo), '<면접> 준비 & 질문 정리');
  }
});

test('제목이 없고 메모까지 비어 있으면 빈칸 대신 기본 문구가 표시된다', () => {
  for (const memo of ['', ' \n\t', null, undefined]) {
    assert.equal(getCalendarEventTitle(' ', memo), '제목 없는 일정');
  }
});

test('메모가 20자를 넘을 때만 이모지 뒤에 말줄임표를 붙인다', () => {
  const first20 = '가'.repeat(19) + '👩‍💻';
  assert.equal(getCalendarEventTitle('', first20), first20);
  assert.equal(getCalendarEventTitle('', first20 + '다음'), first20 + '…');
});
