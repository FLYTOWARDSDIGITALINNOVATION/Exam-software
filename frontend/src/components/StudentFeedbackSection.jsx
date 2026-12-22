import React from 'react';
import { motion } from 'framer-motion';
import { Quote, Award, Trophy, GraduationCap, CheckCircle2 } from 'lucide-react';

// Real feedback shared by students of the Rapid Revision & PYQ Series.
export const STUDENT_FEEDBACK = [
    {
        id: 1,
        name: 'Dr. Deepatharani',
        role: 'AIAPGET Aspirant',
        avatar: 'DD',
        color: 'bg-blue-100 text-blue-700',
        text: 'I would like to share my feedback on the Rapid Revision. The classes and especially the test questions were well framed and useful. They were exam-oriented and helped me. The revision test and model test were also very clear. Thank you for your guidance and support mam.',
        achievements: []
    },
    {
        id: 2,
        name: 'Dr. Bowmatharani',
        role: 'Rapid Revision & PYQ Series',
        avatar: 'BD',
        color: 'bg-orange-100 text-orange-700',
        text: 'The Rapid Revision & PYQ Series was genuinely very useful for my preparation. The full-book tests, model tests, and previous-year question discussions helped me revise systematically and understand important concepts better. The detailed discussions after each test were especially helpful and gave me more confidence for the exam. Overall, the series really boosted my preparation and kept me consistent throughout.',
        achievements: [
            { icon: Award, label: 'Score', value: '203' },
            { icon: Trophy, label: 'AIR', value: '116' },
            { icon: GraduationCap, label: 'Admission', value: 'GSMC, Palayamkottai – Varma Maruthuvam' }
        ]
    },
    {
        id: 3,
        name: 'Dr. A. Sindhu',
        role: 'Rapid Revision Student',
        avatar: 'AS',
        color: 'bg-purple-100 text-purple-700',
        photo: '/feedback-sindhu.jpg',
        text: 'Rapid revision questions and discussions were worthy. Clear explanations and doubt clarifications helped a lot. Thank you mam for your guidance!!',
        achievements: [
            { icon: Award, label: 'Score', value: '245' },
            { icon: Trophy, label: 'AIR', value: '45' },
            { icon: GraduationCap, label: 'Admission', value: 'NIS, Chennai – Noinadal' }
        ]
    },
    {
        id: 4,
        name: 'Dr. Yuvaraj',
        role: 'Test Series Student',
        avatar: 'DY',
        color: 'bg-teal-100 text-teal-700',
        text: 'The test session was very helpful and gave me a good idea about my preparation level. Thank you for your support and guidance.',
        achievements: [
            { icon: Trophy, label: 'Rank', value: '#32 / 260 marks' },
            { icon: Award, label: 'Score', value: '95.6' },
            { icon: GraduationCap, label: 'Admission', value: 'NIS, Chennai – Noinadal' }
        ]
    },
    {
        id: 5,
        name: 'Dr. T. Ragasudha',
        role: 'AIAPGET Aspirant',
        avatar: 'TR',
        color: 'bg-rose-100 text-rose-700',
        photo: '/feedback-ragasudha.jpg',
        text: 'I joined mam\'s classes for AIAPGET coaching at JCL Siddha Academy, and I have now secured a seat in the Kuzhanthai Maruthuvam department at Palayankottai Siddha Medical College. Mam clears every doubt patiently and makes us feel comfortable enough to ask questions without any hesitation. Even when I faced personal difficulties in my studies, she spoke to me encouragingly and motivated me. The slip tests, rapid revisions, modern tests, full tests and discussions were all extremely useful. Studying at JCL Siddha Academy has been a truly satisfying experience. Thank you so much!',
        achievements: [
            { icon: GraduationCap, label: 'Admission', value: 'GSMC, Palayamkottai – Kuzhanthai Maruthuvam' }
        ]
    },
    {
        id: 6,
        name: 'Dr. Sindhupriya A M',
        role: 'AIAPGET Aspirant',
        avatar: 'SA',
        color: 'bg-emerald-100 text-emerald-700',
        text: 'I am happy to share that I got selected for Varma Maruthuvam at Palayamkottai Government Siddha Medical College. Your Rapid Revision Batch was extremely helpful in my preparation. The subject-wise previous year question discussions, related questions, and category-wise important topics gave us great clarity. The best part was that your test questions closely followed the actual AIAPGET pattern. Practising your tests completely changed our approach to studying and helped us attend the actual exam with confidence. Thank you so much mam, your classes played an important role in our preparation.',
        achievements: [
            { icon: GraduationCap, label: 'Admission', value: 'GSMC, Palayamkottai – Varma Maruthuvam' }
        ]
    },
    {
        id: 7,
        name: 'Dr. Manoj Kumaran R',
        role: 'AIAPGET Aspirant',
        avatar: 'MK',
        color: 'bg-amber-100 text-amber-700',
        text: 'My preparation journey with JCL Academy has become more focused and effective. The concept-oriented teaching has helped me understand difficult topics with greater clarity. Regular mock tests have helped me assess my preparation, identify my weak areas, and work on improving them. The detailed previous year question paper discussions have also been extremely useful in strengthening my understanding and boosting my confidence. Thank you, JCL Academy, for making my preparation journey more structured and effective!',
        achievements: []
    },
    {
        id: 8,
        name: 'Dr. Divya',
        role: 'AIAPGET 2026 Aspirant',
        avatar: 'DV',
        color: 'bg-cyan-100 text-cyan-700',
        text: 'I got AIR 61 in AIAPGET 2026. I joined JCL Academy for rapid revision, and it was helpful along with the discussion classes, which really gave an upper hand in preparation. Modern subjects were included, which was helpful. Thank you very much mam for your support and guidance.',
        achievements: [
            { icon: Trophy, label: 'AIR', value: '61' },
            { icon: GraduationCap, label: 'Admission', value: 'NIS, Chennai – Marunthiyal' }
        ]
    },
    {
        id: 9,
        name: 'Dr. Karthika',
        role: 'MRB Aspirant',
        avatar: 'KR',
        color: 'bg-violet-100 text-violet-700',
        text: 'Joining this coaching centre for MRB preparation has been one of the most useful decisions for me. So far, all the slip tests have been conducted exceptionally well. Each and every test is thoughtfully prepared, highly informative, and genuinely useful for exam preparation. They are not conducted just for the sake of completing a test. Every portion is covered in such a detailed and effective manner that we need to study the topics thoroughly to attend the tests confidently and score well. I have studied at several coaching centres before, but compared to all of them, I find this centre the most convenient and effective for my preparation. The study materials, systematic slip tests, and the variety of questions provided here make it much easier for me to practise and improve my knowledge. I am truly happy that I joined this coaching centre. It has made my MRB preparation much more structured, productive, and confident.',
        achievements: []
    }
];

// Repeat the cards so the marquee loops seamlessly, even on wide screens.
const MARQUEE_COPIES = 3;

// Shared card used by the landing page, student home and admin dashboard.
export const FeedbackCard = ({ item }) => (
    <div className="h-full bg-white p-7 rounded-[2rem] border border-slate-100 shadow-[0_10px_30px_rgba(15,23,42,0.06)] hover:shadow-2xl hover:border-slate-200 hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between">
        <div>
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-1.5 text-emerald-600 font-bold text-[10px] uppercase tracking-wider">
                    <CheckCircle2 size={14} />
                    Verified Feedback
                </div>
                <Quote size={22} className="text-slate-200" />
            </div>
            <p className="text-sm text-slate-600 leading-relaxed mb-5">
                "{item.text}"
            </p>

            {item.achievements?.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-5">
                    {item.achievements.map((achievement) => (
                        <div
                            key={`${item.id}-${achievement.label}`}
                            className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-100 rounded-xl px-2.5 py-1.5"
                        >
                            <achievement.icon size={12} className="text-blue-600 shrink-0" />
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                {achievement.label}
                            </span>
                            <span className="text-[11px] font-bold text-slate-800">
                                {achievement.value}
                            </span>
                        </div>
                    ))}
                </div>
            )}
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center gap-3">
            {item.photo ? (
                <img
                    src={item.photo}
                    alt={item.name}
                    className="w-10 h-10 rounded-full object-cover object-top shrink-0 border border-slate-200 shadow-sm"
                />
            ) : (
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${item.color}`}>
                    {item.avatar}
                </div>
            )}
            <div className="min-w-0 flex-1">
                <p className="font-bold text-slate-900 text-sm truncate">{item.name}</p>
                <p className="text-[11px] font-semibold text-blue-600 uppercase tracking-widest truncate">
                    {item.role}
                </p>
            </div>
        </div>
    </div>
);

// Fixed card slot size (same on the student, admin and landing pages).
export const FEEDBACK_CARD_SLOT_CLASS = 'shrink-0 w-[330px] sm:w-[370px] md:w-[410px] mr-5 sm:mr-6';

const StudentFeedbackSection = ({ className = '', compact = false }) => {
    const marqueeItems = Array.from({ length: MARQUEE_COPIES }).flatMap((_, copyIndex) =>
        STUDENT_FEEDBACK.map((item) => ({ ...item, copyIndex, key: `${copyIndex}-${item.id}` }))
    );

    return (
        <section className={`relative ${compact ? 'py-10' : 'py-20'} overflow-hidden ${className}`}>
            <div className="absolute top-0 left-0 w-96 h-96 bg-blue-50 rounded-full blur-3xl opacity-50 -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
            <div className="absolute bottom-0 right-0 w-96 h-96 bg-indigo-50 rounded-full blur-3xl opacity-50 translate-x-1/2 translate-y-1/2 pointer-events-none" />

            <div className="relative z-10">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className={`text-center ${compact ? 'mb-8 px-6' : 'mb-12 px-6'}`}
                >
                    <span className="text-blue-600 font-bold text-xs tracking-[0.2em] uppercase mb-4 block">
                        Student Feedback
                    </span>
                    <h2 className="text-3xl md:text-4xl font-serif font-bold text-[#0F172A] mb-4">
                        Student Success Stories
                    </h2>
                    <p className="text-slate-500 text-lg max-w-2xl mx-auto">
                        Real experiences from students who prepared with our Rapid Revision & PYQ Series.
                    </p>
                </motion.div>

                <style>{`
                    @keyframes studentFeedbackScroll {
                        0% { transform: translateX(0); }
                        100% { transform: translateX(-33.3333%); }
                    }
                    .student-feedback-track {
                        display: flex;
                        align-items: stretch;
                        width: max-content;
                        animation: studentFeedbackScroll 38s linear infinite;
                    }
                    .student-feedback-track:hover {
                        animation-play-state: paused;
                    }
                `}</style>

                <div
                    className="relative w-full overflow-hidden"
                    style={{
                        WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 6%, black 94%, transparent 100%)',
                        maskImage: 'linear-gradient(to right, transparent 0%, black 6%, black 94%, transparent 100%)',
                    }}
                >
                    <div className="student-feedback-track py-2">
                        {marqueeItems.map((item) => (
                            <div
                                key={item.key}
                                aria-hidden={item.copyIndex > 0 ? 'true' : undefined}
                                className={FEEDBACK_CARD_SLOT_CLASS}
                            >
                                <FeedbackCard item={item} />
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
};

export default StudentFeedbackSection;
