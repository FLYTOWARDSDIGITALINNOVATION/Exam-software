const assert = require('node:assert/strict');
const test = require('node:test');
const { unzipSync } = require('fflate');
const { buildTestExportWorkbook } = require('./testExport');

const readSheet = (files, name) => {
    const xml = Buffer.from(files[`xl/worksheets/${name}.xml`]).toString('utf8');
    const cells = new Map();
    const cellPattern = /<c r="([A-Z]+\d+)"(?: t="inlineStr")?>(?:<is><t xml:space="preserve">(.*?)<\/t><\/is>|<v>(.*?)<\/v>)<\/c>/g;
    let match;
    while ((match = cellPattern.exec(xml)) !== null) {
        const value = match[2] !== undefined
            ? match[2]
                .replace(/&quot;/g, '"')
                .replace(/&apos;/g, "'")
                .replace(/&gt;/g, '>')
                .replace(/&lt;/g, '<')
                .replace(/&amp;/g, '&')
            : Number(match[3]);
        cells.set(match[1], value);
    }
    return { xml, cells };
};

test('exports tests, questions, marks, and per-question responses as an Excel workbook', () => {
    const workbookBuffer = buildTestExportWorkbook([
        {
            _id: 'test-1',
            title: 'Practice Test',
            category: ['MRB'],
            batches: ['Morning'],
            status: 'published',
            duration: 30,
            negativeMarking: true,
            questions: [
                { question: 'One < two & "three"?', options: ['One', 'Two'], answer: 1 },
                { question: 'Capital of France?', options: ['Paris', 'Rome'], answer: 0 },
                { question: 'Color of sky?', options: ['Green', 'Blue'], answer: 1 }
            ]
        }
    ], [
        {
            _id: 'attempt-1',
            userId: { fullName: 'Student One', email: 'student@example.com', regNo: 'R-1', category: 'MRB' },
            testId: { _id: 'test-1', title: 'Practice Test', negativeMarking: true, questions: [
                { question: 'One < two & "three"?', options: ['One', 'Two'], answer: 1 },
                { question: 'Capital of France?', options: ['Paris', 'Rome'], answer: 0 },
                { question: 'Color of sky?', options: ['Green', 'Blue'], answer: 1 }
            ] },
            answers: [1, 1, null],
            correctAnswers: [1, 0, 1],
            totalQuestions: 3,
            score: 25,
            netMarks: 0.75,
            penaltyMarks: 0.25,
            date: '2026-01-01T00:00:00.000Z'
        }
    ]);

    const files = unzipSync(workbookBuffer);
    const workbookXml = Buffer.from(files['xl/workbook.xml']).toString('utf8');
    assert.deepEqual(
        ['Tests', 'Questions', 'Marks', 'Responses'].map((name) => workbookXml.includes(`name="${name}"`)),
        [true, true, true, true]
    );
    assert.equal(readSheet(files, 'sheet1').cells.get('J2'), 3);
    assert.equal(readSheet(files, 'sheet1').cells.get('K2'), 1);
    assert.equal(readSheet(files, 'sheet1').cells.get('L2'), 'Student One');
    assert.equal(readSheet(files, 'sheet1').cells.get('M2'), 25);
    assert.equal(readSheet(files, 'sheet1').cells.get('N2'), 0.75);
    assert.equal(readSheet(files, 'sheet2').cells.get('H2'), 'B) Two');
    assert.match(readSheet(files, 'sheet2').xml, /One &lt; two &amp; &quot;three&quot;\?/);

    const marks = readSheet(files, 'sheet3').cells;
    assert.equal(marks.get('M2'), 1);
    assert.equal(marks.get('N2'), 1);
    assert.equal(marks.get('O2'), 1);
    assert.equal(marks.get('Q2'), 0.25);

    const responses = readSheet(files, 'sheet4').cells;
    assert.equal(responses.get('J3'), 'Wrong');
    assert.equal(responses.get('J4'), 'Unanswered');
    assert.doesNotMatch(readSheet(files, 'sheet4').xml, /<f[ >]/);
});

test('reports distinct student attendance while retaining each student name and mark', () => {
    const files = unzipSync(buildTestExportWorkbook([
        { _id: 'test-1', title: 'Practice Test', questions: [] }
    ], [
        {
            _id: 'attempt-1',
            userId: { _id: 'student-1', fullName: 'Student One' },
            testId: { _id: 'test-1', title: 'Practice Test' },
            score: 75,
            netMarks: 3,
            totalQuestions: 4
        },
        {
            _id: 'attempt-2',
            userId: { _id: 'student-1', fullName: 'Student One' },
            testId: { _id: 'test-1', title: 'Practice Test' },
            score: 80,
            netMarks: 3.2,
            totalQuestions: 4
        },
        {
            _id: 'attempt-3',
            userId: { _id: 'student-2', fullName: 'Student Two' },
            testId: { _id: 'test-1', title: 'Practice Test' },
            score: 50,
            netMarks: 2,
            totalQuestions: 4
        }
    ]));

    const tests = readSheet(files, 'sheet1').cells;
    assert.equal(tests.get('K2'), 2);
    assert.equal(tests.get('L2'), 'Student One');
    assert.equal(tests.get('M2'), 75);
    assert.equal(tests.get('N2'), 3);
    assert.equal(tests.get('K3'), 2);
    assert.equal(tests.get('L3'), 'Student One');
    assert.equal(tests.get('M3'), 80);
    assert.equal(tests.get('N3'), 3.2);
    assert.equal(tests.get('L4'), 'Student Two');
    assert.equal(tests.get('M4'), 50);
    assert.equal(tests.get('N4'), 2);

    const marks = readSheet(files, 'sheet3').cells;
    assert.equal(marks.get('B2'), 'Student One');
    assert.equal(marks.get('J2'), 75);
    assert.equal(marks.get('B3'), 'Student One');
    assert.equal(marks.get('J3'), 80);
    assert.equal(marks.get('B4'), 'Student Two');
    assert.equal(marks.get('J4'), 50);
});

test('preserves scores for older attempts without saved answer details', () => {
    const workbookBuffer = buildTestExportWorkbook([], [{
        _id: 'legacy-attempt',
        userId: { fullName: 'Legacy Student' },
        testId: { _id: 'test-1', title: 'Old Test', questions: [{ question: 'Q1?', options: ['A', 'B'], answer: 0 }] },
        totalQuestions: 1,
        score: 80
    }]);
    const files = unzipSync(workbookBuffer);
    const marks = readSheet(files, 'sheet3').cells;
    const response = readSheet(files, 'sheet4').cells;

    assert.equal(marks.get('J2'), 80);
    assert.equal(marks.get('K2'), 0.8);
    assert.equal(marks.get('M2'), '');
    assert.equal(marks.get('O2'), '');
    assert.equal(response.get('J2'), 'Not Recorded');
});
