import assert from 'node:assert/strict';
import test from 'node:test';

import {
  canRequestProblemResult,
  canViewProblemResult,
  getNextProblemQuestion,
  isProblemQuestionComplete,
  resolveResultQuestions,
} from '../src/app/(app)/problem/_utils/problemNavigation.ts';
import {
  mapProblemSetDetail,
  mapProblemSetResult,
} from '../src/app/(app)/problem/_utils/mapProblemApi.ts';

const questions = (...statuses) => statuses.map((status, index) => ({ id: String(index), status }));

test('자가채점 전이나 미풀이 문항이 남아 있으면 결과를 열지 않는다', () => {
  for (const status of ['notStarted', 'awaitingSelfGrade', undefined]) {
    assert.equal(isProblemQuestionComplete({ status }), false);
    assert.equal(canRequestProblemResult(questions('correct', status)), status === undefined);
    assert.equal(canViewProblemResult(questions('correct', status)), false);
  }
  assert.equal(canViewProblemResult([]), false);
  assert.equal(canRequestProblemResult([]), false);
  assert.equal(canViewProblemResult(questions('correct'), 1), false);
});

test('상세에서 빠진 상태는 결과의 문항 ID로 확인하고 완료 시 첫 문항으로 돌아가지 않는다', () => {
  const detail = mapProblemSetDetail({
    category: 'frontend',
    subCategory: 'react',
    questions: [
      { id: 'A', order: 1 },
      { id: 'B', order: 2, status: 'correct' },
    ],
  });
  assert.equal(detail.questions[0].status, undefined);
  assert.equal(canRequestProblemResult(detail.questions), true);
  assert.equal(canViewProblemResult(detail.questions), false);
  const result = mapProblemSetResult({
    awaitingSelfGradeCount: 0,
    questions: [
      { questionId: 'B', order: 1, status: 'correct' },
      { questionId: 'A', order: 2, status: 'wrong' },
    ],
  });
  const resolved = resolveResultQuestions(detail.questions, result.questions);
  assert.equal(resolved[0].status, 'incorrect');
  assert.equal(canViewProblemResult(resolved, result.awaitingSelfGradeCount), true);
  assert.equal(getNextProblemQuestion(resolved, 1), undefined);
});

test('결과에서 누락되거나 자가채점을 기다리는 문항이 있으면 결과와 복습을 허용하지 않는다', () => {
  const detail = questions(undefined, 'correct');
  for (const result of [
    questions('awaitingSelfGrade', 'correct'),
    [{ id: '1', status: 'correct' }],
  ]) {
    const resolved = resolveResultQuestions(detail, result);
    assert.equal(canViewProblemResult(resolved), false);
    assert.equal(getNextProblemQuestion(resolved, 1).id, '0');
  }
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
