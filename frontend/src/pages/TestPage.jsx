import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ChevronLeft, ChevronRight, CheckCircle2,
    Clock, AlertCircle, Loader2, Trophy
} from 'lucide-react';
import axios from 'axios';
import { useCallback } from 'react';

const formatScore = (score) => {
    const n = Number(score);
    if (!isFinite(n)) return '0';
    // Show up to 2 decimal places, strip trailing zeros
    return parseFloat(n.toFixed(2)).toString();
};

const TestPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [test, setTest] = useState(null);
    const [currentQuestion, setCurrentQuestion] = useState(0);
    const [selectedAnswers, setSelectedAnswers] = useState({});
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [result, setResult] = useState(null);
    const [timeLeft, setTimeLeft] = useState(0);
    const [examStatus, setExamStatus] = useState('loading'); // 'upcoming', 'active', 'finished'

    useEffect(() => {
        const fetchTest = async () => {
            try {
                const token = localStorage.getItem('token');
                const res = await axios.get(`${process.env.REACT_APP_API_URL || "https://jclsiddhaacademy.in"}/api/user/tests/${id}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                const testData = res.data;
                setTest(testData);

                // Initial status check
                const now = new Date();
                const startTime = testData.startTime ? new Date(testData.startTime) : null;
                const endTime = testData.endTime ? new Date(testData.endTime) : null;

                if (startTime && endTime) {
                    const diffToStart = startTime - now;
                    if (diffToStart > 0) {
                        setExamStatus('upcoming');
                        setLoading(false);
                        return;
                    }

                    const diffToEnd = endTime - now;
                    const remaining = Math.floor(diffToEnd / 1000);

                    if (remaining <= 0) {
                        setExamStatus('finished');
                        setLoading(false);
                        return;
                    }

                    setTimeLeft(remaining);
                    setExamStatus('active');
                } else if (endTime) {
                    // Start time not set (immediate) but has end time
                    const remaining = Math.floor((endTime - now) / 1000);
                    if (remaining <= 0) {
                        setExamStatus('finished');
                        setLoading(false);
                        return;
                    }
                    setTimeLeft(remaining);
                    setExamStatus('active');
                } else {
                    // No timing constraints
                    setTimeLeft(testData.duration ? testData.duration * 60 : 3600);
                    setExamStatus('active');
                }

                if (testData.hasAttempted && testData.requestStatus !== 'approved') {
                    setExamStatus('already_attempted');
                }

                // Initialize answers
                const initialAnswers = {};
                testData.questions.forEach((_, idx) => initialAnswers[idx] = null);
                setSelectedAnswers(initialAnswers);
            } catch (err) {
                console.error("Error fetching test:", err);
                alert("Failed to load test questions.");
                navigate('/dashboard');
            } finally {
                setLoading(false);
            }
        };
        fetchTest();

        // Record view
        const recordView = async () => {
            try {
                const token = localStorage.getItem('token');
                if (token) {
                    await axios.post(`${process.env.REACT_APP_API_URL || "https://jclsiddhaacademy.in"}/api/user/tests/${id}/view`, {}, {
                        headers: { Authorization: `Bearer ${token}` }
                    });
                }
            } catch (err) {
                console.warn("Failed to record view:", err);
            }
        };
        recordView();
    }, [id, navigate]);

    const handleSubmit = useCallback(async () => {
        if (submitting) return;
        setSubmitting(true);
        try {
            const token = localStorage.getItem('token');
            const answersArray = test.questions.map((_, idx) =>
                selectedAnswers[idx] !== undefined ? selectedAnswers[idx] : null
            );
            const res = await axios.post(`${process.env.REACT_APP_API_URL || "https://jclsiddhaacademy.in"}/api/user/tests/${id}/submit`, {
                answers: answersArray
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setResult(res.data);
        } catch (err) {
            console.error("Submission error:", err);
            alert("Error submitting test.");
        } finally {
            setSubmitting(false);
        }
    }, [id, submitting, selectedAnswers, test?.questions]);

    const handleRequestReattempt = async () => {
        try {
            const token = localStorage.getItem('token');
            await axios.post(`${process.env.REACT_APP_API_URL || "https://jclsiddhaacademy.in"}/api/user/tests/${id}/request-reattempt`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            alert("Request sent successfully!");
            navigate('/dashboard');
        } catch (err) {
            alert(err.response?.data?.message || "Failed to send request");
        }
    };

    useEffect(() => {
        if (!test || result) return;
        const timer = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    clearInterval(timer);
                    handleSubmit();
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(timer);
    }, [test, result, handleSubmit]);

    const handleOptionSelect = (optionIndex) => {
        if (result) return;
        setSelectedAnswers({ ...selectedAnswers, [currentQuestion]: optionIndex });
    };

    const formatTime = (seconds) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    };

    if (examStatus === 'already_attempted') return (
        <div className="min-h-screen bg-[#FDFCFB] flex flex-col items-center justify-center p-6 text-center">
            <div className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100 max-w-md w-full animate-in zoom-in duration-300">
                <div className="w-20 h-20 bg-orange-50 text-orange-600 rounded-full flex items-center justify-center mx-auto mb-6 text-3xl">
                    📝
                </div>
                <h2 className="text-3xl font-serif font-bold text-slate-800 mb-4">You've reached your attempt limit</h2>
                <p className="text-slate-600 mb-8 leading-relaxed">
                    You have already completed this test. Each assessment allows for a single attempt.
                    If you need to re-take it, please send a request to the faculty.
                </p>
                <div className="grid grid-cols-1 gap-4">
                    <button
                        onClick={handleRequestReattempt}
                        className="w-full bg-[#C2410C] text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-[#9a3412] transition-all shadow-lg shadow-orange-900/10"
                        disabled={test?.requestStatus === 'pending'}
                    >
                        {test?.requestStatus === 'pending' ? 'Request Pending...' : 'Request Re-attempt'}
                    </button>
                    <button
                        onClick={() => navigate('/dashboard')}
                        className="w-full bg-slate-100 text-slate-700 py-4 rounded-2xl font-bold hover:bg-slate-200 transition-all"
                    >
                        Back to Dashboard
                    </button>
                </div>
            </div>
        </div>
    );

    if (examStatus === 'upcoming') return (
        <div className="min-h-screen bg-[#FDFCFB] flex flex-col items-center justify-center p-6 text-center">
            <div className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100 max-w-md w-full animate-in fade-in zoom-in duration-300">
                <div className="w-20 h-20 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-6 text-blue-600">
                    <Clock size={40} />
                </div>
                <h1 className="text-2xl font-serif font-bold text-slate-900 mb-2">Exam Not Started</h1>
                <p className="text-slate-500 mb-6">This exam is scheduled for:</p>
                <div className="bg-slate-50 p-4 rounded-xl text-lg font-bold text-slate-700 mb-8 border border-slate-100">
                    {new Date(test.startTime).toLocaleString()}
                </div>
                <button
                    onClick={() => navigate('/dashboard')}
                    className="w-full py-3 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 transition-colors"
                >
                    Back to Dashboard
                </button>
            </div>
        </div>
    );

    if (examStatus === 'finished') return (
        <div className="min-h-screen bg-[#FDFCFB] flex flex-col items-center justify-center p-6 text-center">
            <div className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100 max-w-md w-full animate-in fade-in zoom-in duration-300">
                <div className="w-20 h-20 bg-red-50 rounded-2xl flex items-center justify-center mx-auto mb-6 text-red-600">
                    <AlertCircle size={40} />
                </div>
                <h1 className="text-2xl font-serif font-bold text-slate-900 mb-2">Exam Finished</h1>
                <p className="text-slate-500 mb-8">The time window for this examination has closed.</p>
                <button
                    onClick={() => navigate('/dashboard')}
                    className="w-full py-3 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 transition-colors"
                >
                    Back to Dashboard
                </button>
            </div>
        </div>
    );

    if (loading) return (
        <div className="min-h-screen bg-[#FDFCFB] flex items-center justify-center">
            <Loader2 className="animate-spin text-[#0F172A]" size={48} />
        </div>
    );

    if (result) {
        const answerKey = result.answers || test.questions.map(question => question.answer);
        const correctCount = result.correct ?? test.questions.reduce((count, _, index) => (
            count + (Number(selectedAnswers[index]) === Number(answerKey[index]) ? 1 : 0)
        ), 0);
        const wrongCount = result.wrong ?? test.questions.reduce((count, _, index) => {
            const answer = selectedAnswers[index];
            if (answer === null || answer === undefined || answer === '') return count;
            return count + (Number(answer) !== Number(answerKey[index]) ? 1 : 0);
        }, 0);
        const negativeMarkingEnabled = result.negativeMarking !== undefined
            ? result.negativeMarking === true || result.negativeMarking === 'true'
            : test.negativeMarking === true || test.negativeMarking === 'true';
        const penaltyMarks = result.penaltyMarks !== undefined && result.penaltyMarks !== null
            ? Number(result.penaltyMarks)
            : (negativeMarkingEnabled ? wrongCount * 0.25 : 0);
        const netMarks = result.netMarks !== undefined && result.netMarks !== null
            ? Number(result.netMarks)
            : correctCount - penaltyMarks;

        return (
            <div className="min-h-screen bg-[#FDFCFB] p-6 md:p-12 flex flex-col items-center justify-center font-sans">
                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="max-w-2xl w-full bg-white rounded-[3rem] shadow-2xl border border-slate-100 p-12 text-center"
                >
                    <div className="inline-flex p-6 rounded-3xl bg-[#0F172A]/5 text-[#0F172A] mb-8">
                        <Trophy size={64} />
                    </div>
                    <h2 className="text-4xl font-serif font-bold text-slate-900 mb-2">Test Completed!</h2>
                    <p className="text-slate-500 mb-10 text-lg">You've successfully completed the assessment.</p>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                        <div className="p-8 rounded-3xl bg-slate-50 border border-slate-100">
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Score %</p>
                            <h3 className="text-3xl md:text-4xl font-black text-[#0F172A]">{formatScore(result.score)}%</h3>
                        </div>
                        <div className="p-8 rounded-3xl bg-slate-50 border border-slate-100">
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Correct</p>
                            <h3 className="text-3xl md:text-4xl font-black text-slate-900">{correctCount} <span className="text-xl text-slate-400">/ {result.total}</span></h3>
                        </div>
                        <div className="p-8 rounded-3xl bg-slate-50 border border-slate-100">
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Wrong</p>
                            <h3 className="text-3xl md:text-4xl font-black text-red-700">{wrongCount}</h3>
                        </div>
                        <div className="p-8 rounded-3xl bg-red-50 border border-red-100">
                            <p className="text-xs font-bold text-red-500 uppercase tracking-widest mb-2">Penalty</p>
                            <h3 className="text-3xl md:text-4xl font-black text-red-700">−{formatScore(penaltyMarks)} marks</h3>
                            <p className="text-xs text-red-600 mt-2">
                                {negativeMarkingEnabled ? '0.25 marks per wrong answer' : 'Negative marking is off'}
                            </p>
                        </div>
                    </div>

                    <p className="text-sm font-semibold text-slate-600 mb-8">
                        Net marks: <span className="text-[#0F172A] font-black text-lg">{formatScore(netMarks)}</span> / {result.total}
                        {negativeMarkingEnabled && (
                            <span className="text-xs text-slate-400 ml-2">
                                ({correctCount} correct − {formatScore(penaltyMarks)} penalty)
                            </span>
                        )}
                    </p>

                    <button
                        onClick={() => navigate('/dashboard')}
                        className="w-full bg-[#0F172A] hover:bg-[#1e293b] text-white font-bold py-5 rounded-2xl shadow-xl transition-all text-xl"
                    >
                        Back to Dashboard
                    </button>
                    {/* Review Section */}
                    {result.answers && (
                        <div className="mt-16 w-full text-left">
                            <h3 className="text-2xl font-serif font-bold text-slate-900 mb-8 border-b border-slate-100 pb-4">
                                Answer Key & Review
                            </h3>
                            <div className="space-y-8">
                                {test.questions.map((q, qIdx) => {
                                    const userAnswer = selectedAnswers[qIdx];
                                    // Assuming result.answers contains the correct answer indices
                                    const correctAnswer = result.answers[qIdx];
                                    const isCorrect = userAnswer === correctAnswer;

                                    return (
                                        <div key={qIdx} className={`p-6 rounded-3xl border-2 ${isCorrect ? 'border-blue-100 bg-blue-50/30' : 'border-red-100 bg-red-50/30'}`}>
                                            <h4 className="font-bold text-lg text-slate-800 mb-4 flex gap-3">
                                                <span className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${isCorrect ? 'bg-[#0F172A] text-white' : 'bg-red-500 text-white'}`}>
                                                    {qIdx + 1}
                                                </span>
                                                <span className="whitespace-pre-line">{q.question}</span>
                                            </h4>
                                            <div className="grid grid-cols-1 gap-3 pl-11">
                                                {q.options.map((opt, oIdx) => {
                                                    let optionClass = "border-slate-100 bg-white text-slate-500";
                                                    let icon = null;

                                                    if (oIdx === correctAnswer) {
                                                        optionClass = "border-blue-500 bg-blue-100 text-blue-900 font-bold";
                                                        icon = <CheckCircle2 size={18} className="text-[#0F172A]" />;
                                                    } else if (oIdx === userAnswer && !isCorrect) {
                                                        optionClass = "border-red-500 bg-red-100 text-red-800 font-bold";
                                                        icon = <AlertCircle size={18} className="text-red-600" />;
                                                    }

                                                    return (
                                                        <div key={oIdx} className={`px-4 py-3 rounded-xl border flex items-center justify-between ${optionClass}`}>
                                                            <span className="whitespace-pre-line">{opt}</span>
                                                            {icon}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </motion.div>
            </div>
        );
    }

    const question = test.questions[currentQuestion];

    return (
        <div className="min-h-screen bg-[#FDFCFB] font-sans text-slate-900 flex flex-col">
            {/* Header */}
            <header className="bg-white border-b border-slate-100 px-8 py-6 flex justify-between items-center sticky top-0 z-10">
                <div className="flex items-center gap-6">
                    <button onClick={() => navigate('/dashboard')} className="p-2 hover:bg-slate-50 rounded-xl transition-colors">
                        <ChevronLeft size={24} className="text-slate-400" />
                    </button>
                    <div>
                        <h1 className="text-xl font-serif font-bold text-slate-800">{test.title}</h1>
                    </div>
                </div>

                <div className="flex items-center gap-4 px-6 py-3 bg-red-50 rounded-2xl border border-red-100">
                    <Clock size={20} className="text-red-500" />
                    <span className="font-mono text-xl font-bold text-red-600">{formatTime(timeLeft)}</span>
                </div>
            </header>

            {/* Progress Bar */}
            <div className="w-full h-2 bg-slate-100">
                <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${((currentQuestion + 1) / test.questions.length) * 100}%` }}
                    className="h-full bg-[#0F172A]"
                />
            </div>

            <main className="flex-1 w-full mx-auto p-0 md:p-0 flex h-full overflow-hidden">
                <div className="flex-1 flex flex-col md:flex-row pb-32 overflow-hidden h-full">
                    {/* PDF/Image Viewer Split */}
                    {(question.filename || (test.filename && !test.filename.endsWith('.json'))) && (
                        <div className="w-1/2 h-full border-r border-slate-200 bg-slate-100 overflow-hidden relative">
                            {(question.filename?.endsWith('.pdf') || test.filename?.endsWith('.pdf')) ? (
                                <iframe
                                    src={`${process.env.REACT_APP_API_URL || "https://jclsiddhaacademy.in"}/uploads/${question.filename || test.filename}`}
                                    className="w-full h-[calc(100vh-160px)]"
                                    title="Question Paper"
                                />
                            ) : (
                                <div className="w-full h-[calc(100vh-160px)] overflow-auto p-4 flex justify-center">
                                    <img
                                        src={`${process.env.REACT_APP_API_URL || "https://jclsiddhaacademy.in"}/uploads/${question.filename || test.filename}`}
                                        className="max-w-full h-auto shadow-lg rounded"
                                        alt="Question Paper"
                                    />
                                </div>
                            )}
                        </div>
                    )}

                    <div className={`${(question.filename || (test.filename && !test.filename.endsWith('.json'))) ? 'w-1/2' : 'max-w-5xl mx-auto'} p-6 md:p-12 overflow-y-auto h-[calc(100vh-160px)]`}>
                        <div className="flex items-center gap-4 mb-8">
                            <span className="px-4 py-1.5 rounded-full bg-slate-900 text-white text-sm font-bold">
                                Question {currentQuestion + 1} of {test.questionsCount}
                            </span>
                            <div className="flex-1 h-px bg-slate-100" />
                        </div>

                        <AnimatePresence mode="wait">
                            <motion.div
                                key={currentQuestion}
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                className="space-y-8"
                            >
                                {/* If manual question, hide generic text or show "Refer to file" */}
                                <h2 className="text-2xl md:text-3xl font-serif font-bold text-slate-900 leading-tight whitespace-pre-line">
                                    {question.question.startsWith('Question') ? `Select answer for Question ${currentQuestion + 1}` : question.question}
                                </h2>

                                <div className="grid grid-cols-1 gap-4">
                                    {question.options.map((option, idx) => (
                                        <button
                                            key={idx}
                                            onClick={() => handleOptionSelect(idx)}
                                            className={`group flex items-center justify-between p-4 md:p-6 rounded-[1.5rem] border-2 transition-all text-left ${selectedAnswers[currentQuestion] === idx
                                                ? 'border-[#0F172A] bg-[#0F172A]/5'
                                                : 'border-slate-100 bg-white hover:border-blue-200 hover:bg-slate-50'
                                                }`}
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg font-bold transition-all ${selectedAnswers[currentQuestion] === idx
                                                    ? 'bg-[#0F172A] text-white'
                                                    : 'bg-slate-100 text-slate-400 group-hover:bg-blue-100 group-hover:text-blue-900'
                                                    }`}>
                                                    {String.fromCharCode(65 + idx)}
                                                </div>
                                                <span className="text-lg font-medium text-slate-700 whitespace-pre-line">{option}</span>
                                            </div>
                                            {selectedAnswers[currentQuestion] === idx && (
                                                <CheckCircle2 size={24} className="text-[#0F172A]" />
                                            )}
                                        </button>
                                    ))}
                                </div>
                            </motion.div>
                        </AnimatePresence>
                    </div>
                </div>

                {/* Question Palette Sidebar */}
                <aside className="hidden lg:flex w-80 bg-slate-50 border-l border-slate-200 flex-col h-[calc(100vh-160px)] shrink-0 overflow-y-auto pb-32">
                    <div className="p-6 space-y-6">
                        {/* Status Summary */}
                        <div className="grid grid-cols-2 gap-3">
                            <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col items-center">
                                <span className="w-8 h-8 bg-green-500 rounded-lg mb-2 flex items-center justify-center text-white text-xs font-bold shadow-lg shadow-green-500/20">
                                    {Object.values(selectedAnswers).filter(v => v !== null).length}
                                </span>
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Answered</span>
                            </div>
                            <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col items-center">
                                <span className="w-8 h-8 bg-slate-200 rounded-lg mb-2 flex items-center justify-center text-slate-600 text-xs font-bold">
                                    {Object.values(selectedAnswers).filter(v => v === null).length}
                                </span>
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Not Visited</span>
                            </div>
                        </div>

                        {/* Question Grid */}
                        <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm">
                            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 text-center">Question Palette</h3>
                            <div className="grid grid-cols-4 gap-2">
                                {test.questions.map((_, idx) => (
                                    <button
                                        key={idx}
                                        onClick={() => setCurrentQuestion(idx)}
                                        className={`h-10 rounded-xl text-xs font-bold transition-all border-2 flex items-center justify-center ${
                                            currentQuestion === idx 
                                                ? 'border-[#0F172A] scale-105 shadow-md z-10' 
                                                : 'border-transparent'
                                        } ${
                                            selectedAnswers[idx] !== null
                                                ? 'bg-green-500 text-white shadow-lg shadow-green-500/20'
                                                : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                                        }`}
                                    >
                                        {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100">
                            <h4 className="text-[10px] font-bold text-blue-900 uppercase mb-1">Tip</h4>
                            <p className="text-[10px] text-blue-700 leading-relaxed">
                                Click on any question number to jump directly to that question.
                            </p>
                        </div>
                    </div>
                </aside>
            </main>

            {/* Footer Navigation */}
            <footer className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-xl border-t border-slate-100 p-6 md:p-8 z-20">
                <div className="max-w-5xl mx-auto flex justify-between items-center">
                    <button
                        disabled={currentQuestion === 0}
                        onClick={() => setCurrentQuestion(prev => prev - 1)}
                        className="flex items-center gap-2 px-8 py-4 rounded-2xl font-bold text-slate-400 hover:text-slate-900 hover:bg-slate-50 transition-all disabled:opacity-0"
                    >
                        <ChevronLeft size={20} /> Previous
                    </button>

                    <div className="flex items-center gap-6">
                        {currentQuestion === test.questionsCount - 1 ? (
                            <button
                                onClick={handleSubmit}
                                disabled={submitting}
                                className="bg-[#C2410C] hover:bg-[#9a3412] text-white px-12 py-4 rounded-2xl font-bold text-lg shadow-xl shadow-orange-900/20 transition-all flex items-center gap-3"
                            >
                                {submitting ? <Loader2 className="animate-spin" size={20} /> : <CheckCircle2 size={20} />}
                                Submit Assessment
                            </button>
                        ) : (
                            <button
                                onClick={() => setCurrentQuestion(prev => prev + 1)}
                                className="bg-[#0F172A] hover:bg-black text-white px-12 py-4 rounded-2xl font-bold text-lg shadow-xl shadow-slate-900/20 transition-all flex items-center gap-3"
                            >
                                Next Question <ChevronRight size={20} />
                            </button>
                        )}
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default TestPage;
