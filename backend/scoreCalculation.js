function calculateAttemptScore(questions, answers, negativeMarking) {
    let correctCount = 0;
    let wrongCount = 0;

    questions.forEach((question, index) => {
        if (answers[index] === question.answer) {
            correctCount++;
        } else if (answers[index] !== null && answers[index] !== undefined && answers[index] !== '') {
            wrongCount++;
        }
    });

    const penaltyMarks = negativeMarking ? wrongCount * 0.25 : 0;
    const marks = correctCount - penaltyMarks;
    return {
        correctCount,
        wrongCount,
        penaltyMarks,
        netMarks: marks,
        percentage: Number(((marks / questions.length) * 100).toPrecision(12))
    };
}

module.exports = { calculateAttemptScore };
