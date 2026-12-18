import React, { useState, useRef } from 'react';
import { Star, Quote, BadgeCheck, ChevronLeft, ChevronRight } from 'lucide-react';

const REVIEWS = [
    {
        id: 1,
        name: 'Dr. Ananya Iyer',
        initials: 'AI',
        avatarBg: '#3b82f6',
        role: 'BHMS Graduate',
        rating: 5,
        text: 'The mock tests felt exactly like the real university exams. The instant answer review helped me understand my weak areas and improve before finals.'
    },
    {
        id: 2,
        name: 'Karthik Subramanian',
        initials: 'KS',
        avatarBg: '#6366f1',
        role: 'Final Year Student',
        rating: 5,
        text: 'Video lectures and question banks in one place made revision so much easier. I could study at my own pace without missing any topic.'
    },
    {
        id: 3,
        name: 'Priya Nair',
        initials: 'PN',
        avatarBg: '#a855f7',
        role: 'BAMS Student',
        rating: 4,
        text: 'The faculty-created question papers are very close to the actual exam pattern. Practicing here boosted my confidence a lot.'
    },
    {
        id: 4,
        name: 'Rohan Mehta',
        initials: 'RM',
        avatarBg: '#f43f5e',
        role: 'Second Year Student',
        rating: 5,
        text: 'Clean dashboard, clear progress tracking, and well-organized assessments. It keeps me consistent with my daily study routine.'
    },
    {
        id: 5,
        name: 'Dr. Sneha Reddy',
        initials: 'SR',
        avatarBg: '#f97316',
        role: 'Siddha Practitioner',
        rating: 5,
        text: 'As a working practitioner, the recorded classes let me revisit clinical topics whenever I need. The content quality is excellent.'
    }
];

const VISIBLE = 5; // cards shown at once

const averageRating = (
    REVIEWS.reduce((sum, r) => sum + r.rating, 0) / REVIEWS.length
).toFixed(1);

const ReviewCard = ({ review }) => (
    <div style={{
        background: '#fff',
        borderRadius: '1rem',
        border: '1px solid #f1f5f9',
        boxShadow: '0 2px 10px rgba(0,0,0,0.07)',
        padding: '1.25rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem',
        minWidth: 0,
        flex: '0 0 calc(20% - 16px)',
        transition: 'box-shadow 0.2s ease, transform 0.2s ease',
    }}
        onMouseEnter={e => {
            e.currentTarget.style.boxShadow = '0 6px 24px rgba(0,0,0,0.12)';
            e.currentTarget.style.transform = 'translateY(-3px)';
        }}
        onMouseLeave={e => {
            e.currentTarget.style.boxShadow = '0 2px 10px rgba(0,0,0,0.07)';
            e.currentTarget.style.transform = 'translateY(0)';
        }}
    >
        {/* Stars + Quote */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', gap: '2px' }}>
                {[...Array(5)].map((_, i) => (
                    <Star key={i} size={14}
                        style={{ color: i < review.rating ? '#fbbf24' : '#e2e8f0', fill: i < review.rating ? '#fbbf24' : '#e2e8f0' }}
                    />
                ))}
            </div>
            <Quote size={18} style={{ color: '#e2e8f0', fill: '#f8fafc' }} />
        </div>

        {/* Review text */}
        <p style={{
            fontSize: '0.78rem',
            color: '#475569',
            lineHeight: '1.6',
            display: '-webkit-box',
            WebkitLineClamp: 4,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            flex: 1,
            margin: 0,
        }}>
            {review.text}
        </p>

        {/* Avatar + name + verified */}
        <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            paddingTop: '0.6rem',
            borderTop: '1px solid #f1f5f9',
        }}>
            <div style={{
                width: '34px', height: '34px',
                borderRadius: '50%',
                background: review.avatarBg,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
            }}>
                <span style={{ color: '#fff', fontSize: '10px', fontWeight: 700, letterSpacing: '0.03em' }}>
                    {review.initials}
                </span>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontWeight: 700, fontSize: '0.75rem', color: '#0f172a', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {review.name}
                </p>
                <p style={{ fontSize: '9px', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.08em', margin: 0 }}>
                    {review.role}
                </p>
            </div>
            <span style={{ display: 'flex', alignItems: 'center', gap: '2px', fontSize: '10px', fontWeight: 600, color: '#10b981', flexShrink: 0 }}>
                <BadgeCheck size={12} style={{ color: '#10b981' }} /> Verified
            </span>
        </div>
    </div>
);

const DashboardReviews = () => {
    const [index, setIndex] = useState(0);
    const trackRef = useRef(null);
    const maxIndex = REVIEWS.length - VISIBLE;

    const goTo = (newIndex) => {
        const clamped = Math.max(0, Math.min(newIndex, maxIndex));
        setIndex(clamped);
    };

    const prev = () => goTo(index - 1);
    const next = () => goTo(index + 1);

    const translateX = `calc(-${index} * (20% + 1px))`;

    const NavBtn = ({ onClick, disabled, children }) => (
        <button
            onClick={onClick}
            disabled={disabled}
            style={{
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                border: '1px solid #e2e8f0',
                background: disabled ? '#f8fafc' : '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: disabled ? 'not-allowed' : 'pointer',
                color: disabled ? '#cbd5e1' : '#475569',
                boxShadow: disabled ? 'none' : '0 1px 4px rgba(0,0,0,0.08)',
                transition: 'all 0.2s ease',
                flexShrink: 0,
            }}
            onMouseEnter={e => { if (!disabled) { e.currentTarget.style.background = '#f1f5f9'; e.currentTarget.style.color = '#0f172a'; } }}
            onMouseLeave={e => { if (!disabled) { e.currentTarget.style.background = '#fff'; e.currentTarget.style.color = '#475569'; } }}
        >
            {children}
        </button>
    );

    return (
        <section style={{ marginBottom: '3rem' }}>
            <style>{`
                .review-track {
                    display: flex;
                    gap: 1rem;
                    transition: transform 0.45s cubic-bezier(0.4, 0, 0.2, 1);
                }
            `}</style>

            {/* Header */}
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: '1rem', marginBottom: '1.25rem' }}>
                <div>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1e293b', margin: 0 }}>Reviews &amp; Feedback</h3>
                    <p style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '4px', margin: '4px 0 0' }}>
                        What our students and practitioners say about learning with us.
                    </p>
                </div>

                {/* Rating badge + nav arrows */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{
                        display: 'flex', alignItems: 'center', gap: '0.6rem',
                        background: '#fff', border: '1px solid #f1f5f9', borderRadius: '1rem',
                        padding: '0.5rem 1rem', boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
                    }}>
                        <span style={{ fontSize: '1.3rem', fontWeight: 700, color: '#0f172a' }}>{averageRating}</span>
                        <div>
                            <div style={{ display: 'flex', gap: '2px', marginBottom: '2px' }}>
                                {[...Array(5)].map((_, i) => (
                                    <Star key={i} size={12}
                                        style={{ color: i < Math.round(Number(averageRating)) ? '#fbbf24' : '#e2e8f0', fill: i < Math.round(Number(averageRating)) ? '#fbbf24' : '#e2e8f0' }} />
                                ))}
                            </div>
                            <p style={{ fontSize: '10px', color: '#94a3b8', margin: 0 }}>{REVIEWS.length} student reviews</p>
                        </div>
                    </div>

                    {/* Nav Buttons */}
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <NavBtn onClick={prev} disabled={index === 0}>
                            <ChevronLeft size={16} />
                        </NavBtn>
                        <NavBtn onClick={next} disabled={index >= maxIndex}>
                            <ChevronRight size={16} />
                        </NavBtn>
                    </div>
                </div>
            </div>

            {/* Carousel viewport */}
            <div style={{ overflow: 'hidden', paddingBottom: '6px' }}>
                <div
                    ref={trackRef}
                    className="review-track"
                    style={{ transform: `translateX(-${index * (100 / VISIBLE + (16 / (VISIBLE * 48)))}%)` }}
                >
                    {REVIEWS.map((review) => (
                        <ReviewCard key={review.id} review={review} />
                    ))}
                </div>
            </div>

            {/* Dot indicators */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: '6px', marginTop: '1rem' }}>
                {Array.from({ length: maxIndex + 1 }).map((_, i) => (
                    <button
                        key={i}
                        onClick={() => goTo(i)}
                        style={{
                            width: i === index ? '20px' : '7px',
                            height: '7px',
                            borderRadius: '4px',
                            border: 'none',
                            background: i === index ? '#6366f1' : '#e2e8f0',
                            cursor: 'pointer',
                            padding: 0,
                            transition: 'all 0.3s ease',
                        }}
                    />
                ))}
            </div>
        </section>
    );
};

export default DashboardReviews;
