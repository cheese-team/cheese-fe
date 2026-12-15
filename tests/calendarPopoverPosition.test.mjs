import assert from 'node:assert/strict';
import test from 'node:test';

import { getPickerPosition } from '../src/app/(app)/calendar/_ui/popover/calendar-picker.utils.ts';

const padding = 12;
const panel = { width: 260, height: 280 };

test('선택창은 버튼 아래에 열리고 아래 공간이 부족하면 위에 열린다', () => {
  const viewport = { clientWidth: 1440, clientHeight: 900 };
  const anchor = { left: 800, top: 200, bottom: 225 };
  assert.deepEqual(getPickerPosition(anchor, panel, viewport, padding), { left: 800, top: 233 });

  const lowerAnchor = { ...anchor, top: 700, bottom: 725 };
  assert.deepEqual(getPickerPosition(lowerAnchor, panel, viewport, padding), {
    left: 800,
    top: 412,
  });
});

test('세로 스크롤바를 제외한 화면 너비 안에 날짜와 시간 선택창이 들어온다', () => {
  const viewport = { clientWidth: 305, clientHeight: 568 };
  const anchor = { left: 160, top: 140, bottom: 165 };
  for (const width of [260, 236]) {
    const { left } = getPickerPosition(anchor, { ...panel, width }, viewport, padding);
    assert.equal(left + width + padding, viewport.clientWidth);
  }
});

test('화면 높이가 낮아 버튼 위아래에 공간이 부족하면 상단 여백을 유지한다', () => {
  const viewport = { clientWidth: 568, clientHeight: 320 };
  const anchor = { left: 5, top: 155, bottom: 180 };
  assert.deepEqual(getPickerPosition(anchor, panel, viewport, padding), { left: 12, top: 12 });
});

test('스크롤로 버튼이 화면 밖으로 이동해도 선택창은 보이는 영역에 남는다', () => {
  const viewport = { clientWidth: 390, clientHeight: 568 };
  const above = { left: 25, top: -80, bottom: -55 };
  const below = { left: 25, top: 630, bottom: 655 };
  assert.equal(getPickerPosition(above, panel, viewport, padding).top, padding);
  assert.equal(
    getPickerPosition(below, panel, viewport, padding).top,
    568 - panel.height - padding,
  );
});
