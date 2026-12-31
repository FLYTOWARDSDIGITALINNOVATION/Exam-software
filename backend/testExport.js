const { strToU8, zipSync } = require('fflate');

const toString = (value) => value === null || value === undefined ? '' : String(value);
const toList = (value) => Array.isArray(value) ? value : value ? [value] : [];
const getReferenceId = (value) => {
    if (!value || typeof value !== 'object') return value;
    if (value._id !== undefined) return value._id;
    return typeof value.toHexString === 'function' ? value : null;
};

const getOptionLabel = (index, options) => {
    if (!Number.isInteger(index) || index < 0) return '';
    const label = String.fromCharCode(65 + index);
    const option = options[index];
    return option === undefined ? label : `${label}) ${option}`;
};

const escapeXml = (value) => String(value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const columnName = (index) => {
    let name = '';
    while (index > 0) {
        index--;
        name = String.fromCharCode(65 + index % 26) + name;
        index = Math.floor(index / 26);
    }
    return name;
};

const worksheetXml = (rows) => {
    const sheetRows = rows.map((row, rowIndex) => {
        const cells = row.map((value, columnIndex) => {
            const reference = `${columnName(columnIndex + 1)}${rowIndex + 1}`;
            if (typeof value === 'number' && Number.isFinite(value)) {
                return `<c r="${reference}"><v>${value}</v></c>`;
            }
            return `<c r="${reference}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(toString(value))}</t></is></c>`;
        }).join('');
        return `<row r="${rowIndex + 1}">${cells}</row>`;
    }).join('');
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${sheetRows}</sheetData></worksheet>`;
};

function buildTestExportWorkbook(questionBanks, attempts) {
    const attendeesByTest = new Map();
    attempts.forEach((attempt) => {
        const testId = getReferenceId(attempt.testId);
        if (testId === null || testId === undefined || testId === '') return;

        const studentId = getReferenceId(attempt.userId);
        const attendanceKey = toString(studentId) || `attempt:${toString(attempt._id)}`;
        const testKey = toString(testId);
        if (!attendeesByTest.has(testKey)) attendeesByTest.set(testKey, new Set());
        attendeesByTest.get(testKey).add(attendanceKey);
    });

    const questions = questionBanks.flatMap((test) => (
        (Array.isArray(test.questions) ? test.questions : []).map((question, index) => [
            toString(test._id),
            toString(test.title),
            index + 1,
            toString(question.question),
            toString(question.description),
            (Array.isArray(question.options) ? question.options : [])
                .map((option, optionIndex) => `${String.fromCharCode(65 + optionIndex)}) ${option}`)
                .join(' | '),
            Number.isInteger(question.answer) ? question.answer + 1 : '',
            getOptionLabel(question.answer, Array.isArray(question.options) ? question.options : [])
        ])
    ));

    const marks = [];
    const responses = [];
    const studentResultsByTest = new Map();
    attempts.forEach((attempt) => {
        const user = attempt.userId && typeof attempt.userId === 'object' ? attempt.userId : {};
        const test = attempt.testId && typeof attempt.testId === 'object' ? attempt.testId : {};
        const testQuestions = Array.isArray(test.questions) ? test.questions : [];
        const answers = Array.isArray(attempt.answers) ? attempt.answers : [];
        const savedCorrectAnswers = Array.isArray(attempt.correctAnswers) ? attempt.correctAnswers : [];
        const correctAnswers = savedCorrectAnswers.length
            ? savedCorrectAnswers
            : testQuestions.map((question) => question.answer);
        const totalQuestions = attempt.totalQuestions || testQuestions.length || answers.length;
        const hasAnswerData = answers.length > 0;
        const hasAnswerKey = correctAnswers.some((answer) => answer !== null && answer !== undefined && answer !== '');
        let correctCount = 0;
        let wrongCount = 0;
        let unansweredCount = 0;
        let unknownCount = 0;

        for (let index = 0; index < totalQuestions; index++) {
            const answer = answers[index];
            const correctAnswer = correctAnswers[index];
            const unanswered = answer === null || answer === undefined || answer === '';
            let result = 'Not Recorded';
            if (hasAnswerData) {
                if (unanswered) {
                    unansweredCount++;
                    result = 'Unanswered';
                } else if (correctAnswer === null || correctAnswer === undefined || correctAnswer === '') {
                    unknownCount++;
                    result = 'Unknown';
                } else if (Number(answer) === Number(correctAnswer)) {
                    correctCount++;
                    result = 'Correct';
                } else {
                    wrongCount++;
                    result = 'Wrong';
                }
            }

            const question = testQuestions[index] || {};
            responses.push([
                toString(attempt._id),
                toString(user.fullName),
                toString(user.email),
                toString(test._id || attempt.testId),
                toString(test.title),
                index + 1,
                toString(question.question),
                getOptionLabel(answer, Array.isArray(question.options) ? question.options : []),
                getOptionLabel(correctAnswer, Array.isArray(question.options) ? question.options : []),
                result
            ]);
        }

        const negativeMarking = attempt.negativeMarking ?? test.negativeMarking ?? false;
        const penaltyMarks = attempt.penaltyMarks ?? (
            hasAnswerData && hasAnswerKey && negativeMarking ? wrongCount * 0.25 : ''
        );
        const netMarks = attempt.netMarks ?? (
            hasAnswerData && hasAnswerKey
                ? correctCount - (Number(penaltyMarks) || 0)
                : totalQuestions > 0 ? (Number(attempt.score || 0) * totalQuestions) / 100 : 0
        );

        const testId = getReferenceId(attempt.testId);
        const testKey = toString(testId);
        if (!studentResultsByTest.has(testKey)) studentResultsByTest.set(testKey, []);
        studentResultsByTest.get(testKey).push({
            name: toString(user.fullName),
            score: attempt.score ?? '',
            netMarks
        });

        marks.push([
            toString(attempt._id),
            toString(user.fullName),
            toString(user.email),
            toString(user.regNo),
            toString(user.category),
            toList(user.batches?.length ? user.batches : user.batch).join(', '),
            toString(test._id || attempt.testId),
            toString(test.title),
            attempt.date ? new Date(attempt.date).toISOString() : '',
            attempt.score ?? '',
            netMarks,
            totalQuestions,
            hasAnswerData ? correctCount : '',
            hasAnswerData ? wrongCount : '',
            hasAnswerData ? unansweredCount : '',
            hasAnswerData ? unknownCount : '',
            penaltyMarks,
            negativeMarking ? 'Yes' : 'No'
        ]);
    });

    const tests = questionBanks.flatMap((test) => {
        const testId = toString(test._id);
        const testDetails = [
            testId,
            toString(test.title),
            toString(test.description),
            toList(test.category).join(', '),
            toList(test.batches).join(', '),
            toString(test.difficulty),
            toString(test.status),
            test.duration ?? '',
            test.negativeMarking === true ? 'Yes' : 'No',
            Array.isArray(test.questions) ? test.questions.length : 0,
            attendeesByTest.get(testId)?.size ?? 0
        ];
        const studentResults = studentResultsByTest.get(testId) || [{ name: '', score: '', netMarks: '' }];
        return studentResults.map((student) => [
            ...testDetails,
            student.name,
            student.score,
            student.netMarks
        ]);
    });

    const sheets = [
        {
            name: 'Tests',
            headers: [
                'Test ID', 'Title', 'Description', 'Categories', 'Batches', 'Difficulty',
                'Status', 'Duration (minutes)', 'Negative Marking', 'Question Count',
                'Students Attended', 'Student Name', 'Student Score (%)', 'Student Net Marks'
            ],
            rows: tests
        },
        {
            name: 'Questions',
            headers: [
                'Test ID', 'Test Title', 'Question #', 'Question', 'Description', 'Options',
                'Correct Option #', 'Correct Answer'
            ],
            rows: questions
        },
        {
            name: 'Marks',
            headers: [
                'Attempt ID', 'Student Name', 'Email', 'Registration No.', 'Category', 'Batches',
                'Test ID', 'Test Title', 'Attempt Date', 'Score (%)', 'Net Marks',
                'Total Questions', 'Correct', 'Wrong', 'Unanswered', 'Unknown', 'Penalty Marks',
                'Negative Marking'
            ],
            rows: marks
        },
        {
            name: 'Responses',
            headers: [
                'Attempt ID', 'Student Name', 'Email', 'Test ID', 'Test Title',
                'Question #', 'Question', 'Student Answer', 'Correct Answer', 'Result'
            ],
            rows: responses
        }
    ];
    const relationships = sheets.map((sheet, index) => (
        `<Relationship Id="rId${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${index + 1}.xml"/>`
    )).join('');
    const sheetEntries = sheets.map((sheet, index) => (
        [`xl/worksheets/sheet${index + 1}.xml`, worksheetXml([sheet.headers, ...sheet.rows])]
    ));
    const contentOverrides = sheets.map((sheet, index) => (
        `<Override PartName="/xl/worksheets/sheet${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    )).join('');
    const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((sheet, index) => `<sheet name="${sheet.name}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`).join('')}</sheets></workbook>`;
    const files = {
        '[Content_Types].xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${contentOverrides}</Types>`,
        '_rels/.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
        'xl/workbook.xml': workbookXml,
        'xl/_rels/workbook.xml.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${relationships}</Relationships>`,
        ...Object.fromEntries(sheetEntries)
    };

    const zipFiles = Object.fromEntries(
        Object.entries(files).map(([name, contents]) => [name, strToU8(contents)])
    );
    return Buffer.from(zipSync(zipFiles));
}

module.exports = { buildTestExportWorkbook };
