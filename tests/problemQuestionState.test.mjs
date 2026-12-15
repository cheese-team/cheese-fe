import assert from 'node:assert/strict';
import test from 'node:test';

import { resolveProblemQuestionState } from '../src/app/(app)/problem/_utils/resolveProblemQuestionState.ts';

const success = (data) => ({ data, isPending: false, error: null });
const pending = { data: undefined, isPending: true, error: null };
const user = success({ account: { userId: 'user' } });
const detail = success({ questions: [{ id: 'first' }, { id: 'second' }] });
const question = success({ id: 'first' });

test('문항이 먼저 도착해도 사용자와 문제집 조회가 모두 끝나기 전에는 대기한다', () => {
  assert.equal(resolveProblemQuestionState(pending, detail, question).status, 'loading');
  assert.equal(resolveProblemQuestionState(user, pending, question).status, 'loading');
  assert.equal(resolveProblemQuestionState(user, detail, pending).status, 'loading');
});

test('캐시가 남아 있어도 사용자, 문제집 또는 문항 재조회가 실패하면 오류를 우선한다', () => {
  const failed = (query) => ({ ...query, error: new Error('조회 실패') });
  for (const state of [
    resolveProblemQuestionState(failed(user), detail, question),
    resolveProblemQuestionState(user, failed(detail), question),
    resolveProblemQuestionState(user, detail, failed(question)),
  ]) {
    assert.deepEqual(state, { status: 'error', errorMessage: '조회 실패' });
  }
});

test('문제집에 포함되지 않은 문항은 풀이 대상으로 지정하지 않는다', () => {
  const state = resolveProblemQuestionState(user, detail, success({ id: 'other' }));
  assert.equal(state.status, 'not-in-set');
});

test('화면에 표시할 수 있는 문항은 백그라운드 재조회 중에도 풀이를 유지한다', () => {
  const state = resolveProblemQuestionState(user, { ...detail, isFetching: true }, question);
  assert.equal(state.status, 'ready');
  assert.equal(state.questionIndex, 0);
  assert.equal(state.question.id, 'first');
  assert.equal(state.userId, 'user');
});
