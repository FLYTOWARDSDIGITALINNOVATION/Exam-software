const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateAttemptScore } = require('./scoreCalculation');

test('negative marking preserves quarter-mark percentages without rounding', () => {
  const questions = [
    { answer: 0 },
    { answer: 1 },
    { answer: 1 },
    { answer: 0 }
  ];

  const result = calculateAttemptScore(questions, [0, 0, null, ''], true);

  assert.deepEqual(result, {
    correctCount: 1,
    wrongCount: 1,
    penaltyMarks: 0.25,
    netMarks: 0.75,
    percentage: 18.75
  });
});

test('scores unattempted questions as neither correct nor wrong', () => {
  const result = calculateAttemptScore([{ answer: 1 }, { answer: 0 }], [1, null], false);

  assert.deepEqual(result, {
    correctCount: 1,
    wrongCount: 0,
    penaltyMarks: 0,
    netMarks: 1,
    percentage: 50
  });
});
