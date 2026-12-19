import assert from 'node:assert/strict';
import test from 'node:test';

import {
  createMemoListItem,
  filterMemoList,
  sortMemoList,
} from '../src/app/(app)/memo/_lib/memoList.ts';
import { getMemoPreview } from '../src/lib/textPreview.ts';

function item(id, overrides = {}) {
  const memo = { id, title: '', content: '', createdAt: '2026-12-14', ...overrides };
  return createMemoListItem(memo, getMemoPreview(memo));
}

const ids = (items) => items.map(({ memo }) => memo.id);

test('검색 시 미리보기 뒤의 본문까지 찾고 HTML 태그와 제목·본문 경계는 검색하지 않는다', () => {
  const items = [
    item('a', {
      title: '제목',
      content: '<p>12345678901234567890<strong>React&amp;JS</strong> 면접</p>',
    }),
    item('b', { title: 'React', content: '<p>Native</p>' }),
  ];
  const search = (value) => ids(filterMemoList(items, 'all', value));

  assert.equal(items[0].preview.title, '12345678901234567890…');
  assert.deepEqual(search('  REACT '), ['a', 'b']);
  assert.deepEqual(search('react&JS'), ['a']);
  assert.deepEqual(search('JS 면접'), ['a']);
  assert.deepEqual(search('제목'), []);
  assert.deepEqual(search('strong'), []);
  assert.deepEqual(search('reactnative'), []);
});

test('고정 메모와 휴지통의 검색 범위를 분리한다', () => {
  const items = [
    item('regular'),
    item('pin', { pinned: true, title: '면접' }),
    item('trash', { deleted: true, pinned: true, content: '<p>면접</p>' }),
  ];

  assert.deepEqual(ids(filterMemoList(items, 'all', '  ')), ['regular', 'pin']);
  assert.deepEqual(ids(filterMemoList(items, 'pinned', '면접')), ['pin']);
  assert.deepEqual(ids(filterMemoList(items, 'deleted', '면접')), ['trash']);
});

test('두 정렬 방향에서 같은 날짜의 순서와 원본을 유지하고 기존 날짜 형식을 지원한다', () => {
  const items = [
    item('first'),
    item('old', { createdAt: '2025년 02월 01일' }),
    item('second'),
    item('unknown', { createdAt: '' }),
  ];

  assert.deepEqual(ids(sortMemoList(items, 'latest')), ['first', 'second', 'old', 'unknown']);
  assert.deepEqual(ids(sortMemoList(items, 'oldest')), ['unknown', 'old', 'first', 'second']);
  assert.deepEqual(ids(items), ['first', 'old', 'second', 'unknown']);
});

test('휴지통의 해석할 수 없는 날짜가 일반 메모 정렬을 방해하지 않는다', () => {
  const items = [
    item('old', { createdAt: '2025-12-01' }),
    item('trash', { deleted: true, createdAt: '20260101 10:30:00' }),
    item('new'),
  ];

  assert.deepEqual(ids(filterMemoList(sortMemoList(items, 'latest'), 'all', '')), ['new', 'old']);
});
