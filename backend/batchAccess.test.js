const test = require('node:test');
const assert = require('node:assert/strict');

const { getStudentBatches, isTestVisibleToStudent } = require('./batchAccess');

test('student can access tests assigned to either of their batches', () => {
  assert.deepEqual(getStudentBatches({ batches: ['Morning', 'Weekend'], batch: 'Morning' }), ['Morning', 'Weekend']);
  assert.equal(isTestVisibleToStudent(['Weekend'], ['Morning', 'Weekend']), true);
  assert.equal(isTestVisibleToStudent(['Evening'], ['Morning', 'Weekend']), false);
});

test('legacy single-batch students and all-batch tests remain compatible', () => {
  assert.deepEqual(getStudentBatches({ batch: 'Legacy batch' }), ['Legacy batch']);
  assert.equal(isTestVisibleToStudent(['Legacy batch'], getStudentBatches({ batch: 'Legacy batch' })), true);
  assert.equal(isTestVisibleToStudent(['All'], []), true);
  assert.deepEqual(getStudentBatches({ batch: 'All' }), []);
});
