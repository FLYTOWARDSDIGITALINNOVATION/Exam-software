import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Clock, Loader2, Send, Trophy } from 'lucide-react';

const API_URL = process.env.REACT_APP_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:5000' : 'https://jclsiddhaacademy.in');

const readApiResponse = async (response, fallbackMessage) => {
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('json')) {
        if (response.status === 404) {
            throw new Error('The sample-test API is not available on the server yet. Please contact the academy team.');
        }
        throw new Error(`The sample-test API returned an unexpected response (HTTP ${response.status}).`);
    }

    const data = await response.json();
    if (!response.ok) throw new Error(data.message || fallbackMessage);
    return data;
};

const SampleTestPage = () => {
    const [accessToken] = useState(() => sessionStorage.getItem('sampleTestAccessToken'));
    const [test, setTest] = useState(null);
    const [answers, setAnswers] = useState([]);
    const [timeLeft, setTimeLeft] = useState(0);
    const [result, setResult] = useState(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        const loadTest = async () => {
            if (!accessToken) {
                setError('Submit an enquiry first to access the sample mock test.');
                setLoading(false);
                return;
            }
            try {
                const response = await fetch(`${API_URL}/api/sample-test`, {
                    headers: { Authorization: `Bearer ${accessToken}` }
                });
                const data = await readApiResponse(response, 'Unable to load the sample test');
                setTest(data);
                setAnswers(data.questions.map(() => null));
                setTimeLeft((Number(data.duration) || 60) * 60);
            } catch (loadError) {
                setError(loadError.message);
            } finally {
                setLoading(false);
            }
        };
        loadTest();
    }, [accessToken]);

    const handleSubmit = useCallback(async () => {
        if (!test || submitting || result) return;
        setSubmitting(true);
        try {
            const response = await fetch(`${API_URL}/api/sample-test/submit`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${accessToken}`
                },
                body: JSON.stringify({ testId: test._id, answers })
            });
            const data = await readApiResponse(response, 'Unable to submit the sample test');
            setResult(data);
        } catch (submitError) {
            setError(submitError.message);
        } finally {
            setSubmitting(false);
        }
    }, [accessToken, answers, result, submitting, test]);

    useEffect(() => {
        if (!test || result || error || submitting) return undefined;
        const timer = setInterval(() => {
            setTimeLeft((current) => Math.max(current - 1, 0));
        }, 1000);
        return () => clearInterval(timer);
    }, [error, result, submitting, test]);

    useEffect(() => {
        if (test && timeLeft === 0 && !result && !error && !submitting) {
            handleSubmit();
        }
    }, [error, handleSubmit, result, submitting, test, timeLeft]);

    const formattedTime = `${Math.floor(timeLeft / 60)}:${String(timeLeft % 60).padStart(2, '0')}`;

    return (
        <main className="min-h-screen bg-slate-50 px-4 py-8 md:px-8">
            <div className="mx-auto max-w-4xl">
                <Link to="/" className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-slate-900">
                    <ArrowLeft size={18} /> Back to academy
                </Link>

                {loading ? (
                    <div className="flex min-h-[50vh] items-center justify-center">
                        <Loader2 className="animate-spin text-blue-700" size={36} />
                    </div>
                ) : error ? (
                    <section className="rounded-3xl border border-red-100 bg-white p-8 text-center shadow-lg">
                        <h1 className="mb-3 text-2xl font-bold text-slate-900">Sample test unavailable</h1>
                        <p role="alert" className="text-slate-600">{error}</p>
                        <p className="mt-4 text-sm text-slate-500">The academy team may not have published a sample paper yet.</p>
                    </section>
                ) : result ? (
                    <section className="rounded-3xl border border-slate-100 bg-white p-8 text-center shadow-lg">
                        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 text-amber-600">
                            <Trophy size={32} />
                        </div>
                        <h1 className="mb-2 text-3xl font-bold text-slate-900">Sample test complete</h1>
                        <p className="text-slate-600">Your result for {test.title}</p>
                        <div className="my-7 grid grid-cols-2 gap-4">
                            <div className="rounded-2xl bg-slate-50 p-5">
                                <span className="block text-3xl font-black text-blue-800">{result.correctCount}/{result.totalQuestions}</span>
                                <span className="text-sm text-slate-500">Correct answers</span>
                            </div>
                            <div className="rounded-2xl bg-slate-50 p-5">
                                <span className="block text-3xl font-black text-blue-800">{Number(result.percentage).toFixed(1)}%</span>
                                <span className="text-sm text-slate-500">Score</span>
                            </div>
                        </div>
                        <Link to="/register/student" className="inline-flex rounded-xl bg-slate-900 px-6 py-3 font-bold text-white hover:bg-slate-700">
                            Join the academy
                        </Link>
                    </section>
                ) : (
                    <>
                        <header className="mb-6 rounded-3xl bg-slate-900 p-6 text-white md:p-8">
                            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                                <div>
                                    <p className="mb-2 text-xs font-bold uppercase tracking-widest text-blue-300">Public sample mock test</p>
                                    <h1 className="text-2xl font-bold md:text-3xl">{test.title}</h1>
                                    {test.description && <p className="mt-2 text-slate-300">{test.description}</p>}
                                    <p className="mt-3 text-sm text-slate-300">{test.questions.length} questions</p>
                                </div>
                                <div className="flex items-center gap-2 self-start rounded-xl bg-white/10 px-4 py-3 font-bold sm:self-auto">
                                    <Clock size={18} /> {formattedTime}
                                </div>
                            </div>
                        </header>

                        <div className="space-y-5">
                            {test.questions.map((question, questionIndex) => (
                                <section key={question._id || questionIndex} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm md:p-6">
                                    <h2 className="mb-4 font-bold text-slate-900">
                                        <span className="mr-2 text-blue-700">{questionIndex + 1}.</span>{question.question}
                                    </h2>
                                    {question.description && <p className="mb-4 text-sm text-slate-600">{question.description}</p>}
                                    {question.filename && (
                                        <img src={`${API_URL}/uploads/${question.filename}`} alt={`Question ${questionIndex + 1}`} className="mb-4 max-h-80 rounded-xl object-contain" />
                                    )}
                                    <div className="grid gap-3 md:grid-cols-2">
                                        {question.options.map((option, optionIndex) => (
                                            <label key={optionIndex} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${answers[questionIndex] === optionIndex ? 'border-blue-600 bg-blue-50' : 'border-slate-200 hover:bg-slate-50'}`}>
                                                <input
                                                    type="radio"
                                                    name={`question-${questionIndex}`}
                                                    checked={answers[questionIndex] === optionIndex}
                                                    onChange={() => setAnswers((current) => current.map((answer, index) => index === questionIndex ? optionIndex : answer))}
                                                    className="mt-1 accent-blue-700"
                                                />
                                                <span>{option}</span>
                                            </label>
                                        ))}
                                    </div>
                                </section>
                            ))}
                        </div>

                        <button
                            type="button"
                            onClick={handleSubmit}
                            disabled={submitting}
                            className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-700 px-6 py-4 font-bold text-white hover:bg-blue-800 disabled:opacity-60"
                        >
                            {submitting ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
                            {submitting ? 'Submitting...' : 'Submit sample test'}
                        </button>
                    </>
                )}
            </div>
        </main>
    );
};

export default SampleTestPage;
