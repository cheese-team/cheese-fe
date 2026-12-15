import assert from 'node:assert/strict';
import test from 'node:test';

import {
  canViewProblemResult,
  getNextProblemQuestion,
  isProblemQuestionComplete,
} from '../src/app/(app)/problem/_utils/problemNavigation.ts';

const questions = (...statuses) => statuses.map((status, index) => ({ id: String(index), status }));

test('자가채점 전이나 미풀이 문항이 남아 있으면 결과를 열지 않는다', () => {
  for (const status of ['notStarted', 'awaitingSelfGrade', undefined]) {
    assert.equal(isProblemQuestionComplete({ status }), false);
    assert.equal(canViewProblemResult(questions('correct', status)), false);
  }
  assert.equal(canViewProblemResult([]), false);
  assert.equal(canViewProblemResult(questions('correct'), 1), false);
});

test('건너뛴 문항과 채점한 문항만 남으면 결과 확인과 복습이 가능하다', () => {
  const items = questions('correct', 'skipped', 'incorrect');
  assert.equal(canViewProblemResult(items), true);
  assert.equal(getNextProblemQuestion(items, 0), items[1]);
  assert.equal(getNextProblemQuestion(items, 2), undefined);
});

test('목차로 건너온 마지막 문항에서는 결과 대신 남은 문제로 이어간다', () => {
  for (const status of ['notStarted', 'awaitingSelfGrade']) {
    const items = questions(status, 'incorrect', 'correct');
    assert.equal(getNextProblemQuestion(items, 1), items[2]);
    assert.equal(getNextProblemQuestion(items, 2), items[0]);
    assert.equal(getNextProblemQuestion(questions(status), 0), undefined);
  }
});
