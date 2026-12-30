const getStudentBatches = (user) => {
  if (Array.isArray(user?.batches) && user.batches.length) return user.batches;
  return user?.batch && user.batch !== 'All' ? [user.batch] : [];
};

const isTestVisibleToStudent = (testBatches, studentBatches) => {
  const assignedBatches = Array.isArray(testBatches) ? testBatches : (testBatches ? [testBatches] : []);
  return assignedBatches.length === 0
    || assignedBatches.includes('All')
    || studentBatches.some(batch => assignedBatches.includes(batch));
};

module.exports = { getStudentBatches, isTestVisibleToStudent };
