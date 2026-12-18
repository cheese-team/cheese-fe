import assert from 'node:assert/strict';
import test from 'node:test';

import {
  changeTimedEventRange,
  combineDateAndTime,
  formatCalendarDateTime,
  getCalendarHourSlots,
  getDefaultTimedRange,
  getInitialDayOffset,
  getTimedEventRange,
} from '../src/app/(app)/calendar/_lib/date.ts';

const evening = { start: '2026-12-31T22:00:00', end: '2026-12-31T23:30:00' };

test('자정을 넘기는 종료 시각은 연도가 바뀌어도 다음 날 같은 시각을 유지한다', () => {
  const offset = getInitialDayOffset(evening);
  assert.equal(offset, 0);
  const overnight = changeTimedEventRange(evening, { endTime: '00:30' }, offset);
  assert.deepEqual(overnight, { start: evening.start, end: '2027-01-01T00:30:00' });
  assert.deepEqual(changeTimedEventRange(overnight, { endTime: '23:30' }, offset), evening);
  assert.equal(
    changeTimedEventRange(overnight, { startTime: '00:15' }, offset).end,
    '2026-12-31T00:30:00',
  );
  assert.deepEqual(changeTimedEventRange(overnight, { date: '2028-02-28' }, offset), {
    start: '2028-02-28T22:00:00',
    end: '2028-02-29T00:30:00',
  });
});

test('처음부터 다음 날까지인 일정은 종료 시각을 앞당겼다가 복구해도 종료일을 유지한다', () => {
  const original = { start: '2026-12-01T10:00:00', end: '2026-12-02T11:00:00' };
  const offset = getInitialDayOffset(original);
  assert.equal(offset, 1);
  const edited = changeTimedEventRange(original, { endTime: '09:00' }, offset);
  assert.equal(edited.end, '2026-12-02T09:00:00');
  assert.deepEqual(changeTimedEventRange(edited, { endTime: '11:00' }, offset), original);
  assert.equal(
    changeTimedEventRange(edited, { date: '2026-12-31' }, offset).end,
    '2027-01-01T09:00:00',
  );
});

test('월간 일정 추가와 종일 해제는 같은 날 기본 시간으로 시작한다', () => {
  assert.deepEqual(getDefaultTimedRange('2026-12-31'), evening);
  assert.equal(getDefaultTimedRange('2026-02-29'), null);
});

test('기존 여러 날에 걸친 일정을 이동하거나 종료 시각을 바꿔도 날짜 간격은 유지한다', () => {
  const longEvent = { ...evening, end: '2027-01-02T09:30:00' };
  const offset = getInitialDayOffset(longEvent);
  assert.deepEqual(changeTimedEventRange(longEvent, { date: '2027-02-27' }, offset), {
    start: '2027-02-27T22:00:00',
    end: '2027-03-01T09:30:00',
  });
  assert.equal(
    changeTimedEventRange(longEvent, { endTime: '09:45' }, offset).end,
    '2027-01-02T09:45:00',
  );
});

test('저장, 충돌 검사, 화면에 쓰는 슬롯은 같은 시간 범위에서 종료 시각을 제외한다', () => {
  const getHours = (endValue) => {
    const range = getTimedEventRange(evening.start, endValue);
    return Array.from(getCalendarHourSlots(range.start, range.end), (slot) =>
      formatCalendarDateTime(slot.start),
    );
  };
  const beforeMidnight = [evening.start, '2026-12-31T23:00:00'];
  assert.deepEqual(getHours('2026-12-31T00:00:00'), beforeMidnight);
  assert.deepEqual(getHours('2027-01-01T00:00'), beforeMidnight);
  assert.deepEqual(getHours('2026-12-31T00:30:00'), [...beforeMidnight, '2027-01-01T00:00:00']);
  assert.deepEqual(getHours('2027-01-01T00:00:00'), beforeMidnight);
  for (const end of [evening.start, '']) {
    assert.equal(
      formatCalendarDateTime(getTimedEventRange(evening.start, end).end),
      '2026-12-31T23:00:00',
    );
  }
});

test('잘못된 날짜와 시각, 명시된 이전 날짜는 임의의 일정으로 바꾸지 않는다', () => {
  assert.equal(combineDateAndTime('2026-02-29', '12:00'), '');
  for (const time of ['24:00', '12:60', '09', 'invalid']) {
    assert.equal(changeTimedEventRange(evening, { endTime: time }, 0), null);
  }
  assert.equal(getTimedEventRange(evening.start, '2026-12-30T09:00:00'), null);
  assert.equal(getTimedEventRange(evening.start, '2026-12-31T13:61:00'), null);
});
