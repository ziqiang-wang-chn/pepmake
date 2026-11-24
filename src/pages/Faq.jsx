import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import CONTACT_CONFIG from '../config/contactConfig';
import '../styles/pages/faq.css';
import { useI18n } from '../i18n';

const faqList = [
    { id: 1, category: 'basics', qKey: 'faq.q1', aKey: 'faq.a1' },
    { id: 2, category: 'basics', qKey: 'faq.q2', aKey: 'faq.a2' },
    { id: 3, category: 'basics', qKey: 'faq.q3', aKey: 'faq.a3' },
    { id: 4, category: 'quality', qKey: 'faq.q4', aKey: 'faq.a4' },
    { id: 5, category: 'quality', qKey: 'faq.q5', aKey: 'faq.a5' },
    { id: 6, category: 'quality', qKey: 'faq.q6', aKey: 'faq.a6' },
    { id: 7, category: 'quality', qKey: 'faq.q7', aKey: 'faq.a7' },
    { id: 8, category: 'quality', qKey: 'faq.q8', aKey: 'faq.a8' },
    { id: 9, category: 'first-order', qKey: 'faq.q9', aKey: 'faq.a9' },
    { id: 10, category: 'shipping', qKey: 'faq.q10', aKey: 'faq.a10' },
    { id: 11, category: 'shipping', qKey: 'faq.q11', aKey: 'faq.a11' },
    { id: 12, category: 'shipping', qKey: 'faq.q12', aKey: 'faq.a12' },
    { id: 13, category: 'payment', qKey: 'faq.q13', aKey: 'faq.a13' },
    { id: 14, category: 'payment', qKey: 'faq.q14', aKey: 'faq.a14' },
    { id: 15, category: 'payment', qKey: 'faq.q15', aKey: 'faq.a15' },
    { id: 16, category: 'payment', qKey: 'faq.q16', aKey: 'faq.a16' },
    { id: 17, category: 'custom', qKey: 'faq.q17', aKey: 'faq.a17' },
    { id: 18, category: 'custom', qKey: 'faq.q18', aKey: 'faq.a18' },
    { id: 19, category: 'custom', qKey: 'faq.q19', aKey: 'faq.a19' },
    { id: 20, category: 'compliance', qKey: 'faq.q20', aKey: 'faq.a20' },
    { id: 21, category: 'compliance', qKey: 'faq.q21', aKey: 'faq.a21' },
    { id: 22, category: 'payment', qKey: 'faq.q22', aKey: 'faq.a22' },
    { id: 23, category: 'payment', qKey: 'faq.q23', aKey: 'faq.a23' },
    { id: 24, category: 'basics', qKey: 'faq.q24', aKey: 'faq.a24' },
    { id: 25, category: 'quality', qKey: 'faq.q25', aKey: 'faq.a25' },
    { id: 26, category: 'shipping', qKey: 'faq.q26', aKey: 'faq.a26' },
    { id: 27, category: 'custom', qKey: 'faq.q27', aKey: 'faq.a27' },
    { id: 28, category: 'quality', qKey: 'faq.q28', aKey: 'faq.a28' },
    { id: 29, category: 'shipping', qKey: 'faq.q29', aKey: 'faq.a29' },
    { id: 30, category: 'quality', qKey: 'faq.q30', aKey: 'faq.a30' },
    { id: 31, category: 'payment', qKey: 'faq.q31', aKey: 'faq.a31' },
    { id: 32, category: 'shipping', qKey: 'faq.q32', aKey: 'faq.a32' },
    { id: 33, category: 'payment', qKey: 'faq.q33', aKey: 'faq.a33' },
    { id: 34, category: 'payment', qKey: 'faq.q34', aKey: 'faq.a34' },
    { id: 35, category: 'payment', qKey: 'faq.q35', aKey: 'faq.a35' },
    { id: 36, category: 'quality', qKey: 'faq.q36', aKey: 'faq.a36' },
    { id: 37, category: 'quality', qKey: 'faq.q37', aKey: 'faq.a37' },
    { id: 38, category: 'quality', qKey: 'faq.q38', aKey: 'faq.a38' },
];

export default function Faq() {
    const { t } = useI18n();
    const [activeCategory, setActiveCategory] = useState('All');
    const [searchTerm, setSearchTerm] = useState('');
    const [openFaq, setOpenFaq] = useState(null);
    const toggleFaq = (idx) => setOpenFaq(openFaq === idx ? null : idx);

const categories = [
        { id: 'All', label: t('faq.tabAll') },
        { id: 'basics', label: t('faq.tabBasics') },
        { id: 'first-order', label: t('faq.tabFirstOrder') },
        { id: 'quality', label: t('faq.tabQuality') },
        { id: 'shipping', label: t('faq.tabShipping') },
        { id: 'payment', label: t('faq.tabPayment') },
        { id: 'custom', label: t('faq.tabCustom') },
        { id: 'compliance', label: t('faq.tabCompliance') }
    ];

    const filteredFaqs = faqList.filter(item => {
        const matchesCategory = activeCategory === 'All' || item.category === activeCategory;
        const query = searchTerm.toLowerCase().trim();
        const matchesSearch = !query || t(item.qKey).toLowerCase().includes(query) || t(item.aKey).toLowerCase().includes(query);
        return matchesCategory && matchesSearch;
    });

    const faqSchema = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": faqList.map(faq => ({
            "@type": "Question",
            "name": t(faq.qKey),
            "acceptedAnswer": {
                "@type": "Answer",
                "text": t(faq.aKey).replace(/<[^>]+>/g, '')
            }
        }))
    };

    return (
        <>
            <Helmet>
                <title>FAQ — Research Peptides, Shipping, Quality & Ordering | PEPMAKE</title>
                <meta name="description" content="Find answers to common questions about research peptides — purity testing, shipping, custom synthesis, payment methods, storage protocols, compliance, and more." />
                <script type="application/ld+json">{JSON.stringify(faqSchema)}</script>
            </Helmet>

            <section className="faq-section" style={{ padding: '80px 0 80px 0', backgroundColor: 'var(--bg-primary)' }}>
                <div className="section-container" style={{ maxWidth: '840px' }}>
                    <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '2.2rem', fontWeight: 700, color: 'var(--text-primary)', textAlign: 'center', margin: '0 0 8px 0' }}>
                        {t('faq.title')}
                    </h1>
                    <p style={{ textAlign: 'center', color: 'var(--text-muted)', marginBottom: '24px' }}>
                        {t('faq.subtitle')}
                    </p>

                    {/* Partner Program Banner — always visible, no click needed */}
                    <div style={{
                        padding: '22px 24px',
                        marginBottom: '28px',
                        borderRadius: 'var(--border-radius-md)',
                        background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.08), rgba(13, 148, 136, 0.12))',
                        border: '1px solid rgba(13, 148, 136, 0.25)',
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '14px'
                    }}>
                        <span style={{ fontSize: '1.8rem', flexShrink: 0 }}>🤝</span>
                        <div>
                            <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--accent-color)', margin: '0 0 6px 0' }}>
                                Earn While You Research — Join the PEPMAKE Partner Program
                            </h3>
                            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
                                Share your unique referral code with colleagues and earn <strong style={{ color: '#10b981' }}>up to 20% commission</strong> on every order they place.
                                Your customers get <strong style={{ color: '#10b981' }}>discounts on their purchases</strong>, and you earn store credit that can be redeemed for products or cashed out.
                                Create custom campaign codes, track clicks and earnings in real-time from your personal dashboard.
                                <strong>Eligibility:</strong> Partner status is unlocked after your first completed order.
                            </p>
                            <p style={{ fontSize: '0.82rem', color: 'var(--accent-color)', fontWeight: 600, marginTop: '10px' }}>
                                ✉️ After your first order is confirmed, a personalized partner application link will be sent to your email inbox.
                            </p>
                        </div>
                    </div>

                    <div className="unified-search-wrapper" style={{ marginBottom: '20px' }}>
                        <span className="unified-search-icon">🔍</span>
                        <input
                            type="text"
                            className="unified-search-input"
                            placeholder={t('faq.searchPlaceholder')}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        {searchTerm && (
                            <button type="button" className="unified-search-clear"
                                onClick={() => setSearchTerm('')} aria-label="Clear search">✕</button>
                        )}
                    </div>

                    <div className="faq-category-tabs" style={{
                        display: 'flex', gap: '8px', overflowX: 'auto',
                        paddingBottom: '4px', marginBottom: '24px', WebkitOverflowScrolling: 'touch'
                    }}>
                        {categories.map(cat => {
                            const isSelected = activeCategory === cat.id;
                            return (
                                <button key={cat.id} type="button"
                                    onClick={() => { setActiveCategory(cat.id); setOpenFaq(null); }}
                                    style={{
                                        padding: '8px 14px', borderRadius: '20px',
                                        border: isSelected ? '1px solid var(--accent-color)' : '1px solid var(--border-color)',
                                        backgroundColor: isSelected ? 'var(--accent-color)' : 'var(--bg-secondary)',
                                        color: isSelected ? '#fff' : 'var(--text-primary)',
                                        fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer',
                                        whiteSpace: 'nowrap', flexShrink: 0,
                                        boxShadow: isSelected ? '0 4px 12px rgba(13, 148, 136, 0.25)' : 'none',
                                        transition: 'all 0.2s ease'
                                    }}>
                                    {cat.label}
                                </button>
                            );
                        })}
                    </div>

                    {(searchTerm || activeCategory !== 'All') && (
                        <div style={{ marginBottom: '16px', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                            Showing {filteredFaqs.length} answer{filteredFaqs.length !== 1 ? 's' : ''}
                            {activeCategory !== 'All' ? ` in "${categories.find(c => c.id === activeCategory)?.label.replace(/^[^\s]+\s/, '')}"` : ''}
                            {searchTerm ? ` for "${searchTerm}"` : ''}
                        </div>
                    )}

                    {filteredFaqs.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '50px 20px', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)' }}>
                            <p style={{ fontSize: '1.05rem', color: 'var(--text-primary)', marginBottom: '12px' }}>
                                No FAQ found matching your filter criteria.
                            </p>
                            <button type="button" className="btn btn-secondary btn-sm"
                                onClick={() => { setSearchTerm(''); setActiveCategory('All'); }}>
                                Reset Filters
                            </button>
                        </div>
                    ) : (
                        <div className="faq-accordion" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                            {filteredFaqs.map((faq, idx) => {
                                const isOpen = openFaq === idx || searchTerm.length > 0;
                                return (
                                    <div key={idx} className="faq-item" style={{
                                        border: isOpen ? '1px solid var(--accent-color)' : '1px solid var(--border-color)',
                                        borderRadius: 'var(--border-radius-md)',
                                        backgroundColor: isOpen ? 'var(--bg-primary)' : 'var(--bg-secondary)',
                                        overflow: 'hidden',
                                        boxShadow: isOpen ? '0 6px 20px rgba(13, 148, 136, 0.12)' : '0 2px 6px rgba(0, 0, 0, 0.02)',
                                        transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)'
                                    }}>
                                        <button type="button" className="faq-question-btn"
                                            onClick={() => toggleFaq(idx)}
                                            style={{
                                                width: '100%', padding: '18px 22px',
                                                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                                background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer',
                                                fontWeight: 700, fontSize: '0.98rem',
                                                color: isOpen ? 'var(--accent-color)' : 'var(--text-primary)',
                                                transition: 'color 0.2s ease'
                                            }}>
                                            <span>{t(faq.qKey)}</span>
                                            <span style={{
                                                fontSize: '1.2rem', color: 'var(--accent-color)',
                                                marginLeft: '14px', flexShrink: 0,
                                                transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                                                transition: 'transform 0.25s ease', display: 'inline-block'
                                            }}>{isOpen ? '−' : '+'}</span>
                                        </button>
                                        {isOpen && (
                                            <div className="faq-answer-body" style={{
                                                padding: '0 22px 20px 22px',
                                                color: 'var(--text-secondary)',
                                                fontSize: '0.9rem', lineHeight: '1.65',
                                                borderTop: '1px solid var(--border-light)'
                                            }}>
                                                {t(faq.aKey)}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    <div style={{
                        marginTop: '60px', padding: '36px 28px',
                        borderRadius: 'var(--border-radius-md)',
                        backgroundColor: 'var(--bg-secondary)',
                        border: '2px solid var(--accent-color)',
                        textAlign: 'center',
                        boxShadow: '0 12px 32px rgba(13, 148, 136, 0.08)'
                    }}>
                        <span style={{ fontSize: '2.4rem', display: 'block', marginBottom: '10px' }}>💬</span>
                        <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
                            Didn't find what you were looking for?
                        </h3>
                        <p style={{ fontSize: '0.92rem', color: 'var(--text-muted)', maxWidth: '580px', margin: '0 auto 24px auto', lineHeight: 1.6 }}>
                            Our PhD-level technical support team is available 24/7 to answer your questions.
                        </p>
                        <div style={{ display: 'inline-flex', gap: '14px', flexWrap: 'wrap', justifyContent: 'center' }}>
                            <a href={CONTACT_CONFIG.whatsapp.getChatUrl('Hi PEPMAKE, I have a question regarding FAQ / synthesis...')}
                                target="_blank" rel="noopener noreferrer"
                                style={{
                                    display: 'inline-flex', alignItems: 'center', gap: '8px',
                                    padding: '12px 22px', backgroundColor: '#25D366', color: '#fff',
                                    borderRadius: 'var(--border-radius-sm)', fontWeight: 700, fontSize: '0.9rem',
                                    textDecoration: 'none', boxShadow: '0 4px 14px rgba(37, 211, 102, 0.3)'
                                }}>
                                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                                    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.503-5.733-1.464L0 24zm6.59-4.846c1.6.95 3.198 1.451 4.797 1.453 5.485.002 9.948-4.412 9.95-9.833.001-2.627-1.02-5.1-2.875-6.958C16.602 1.957 14.135.938 11.999.937A9.873 9.873 0 0 0 2.155 10.77c-.002 1.637.426 3.238 1.242 4.673l-.997 3.645 3.746-.981.18-.108c.001 0 0 0 0 0z"/>
                                </svg>
                                Ask on WhatsApp
                            </a>
                            <a href={`mailto:${CONTACT_CONFIG.email.support}`}
                                style={{
                                    display: 'inline-flex', alignItems: 'center', gap: '8px',
                                    padding: '12px 22px', backgroundColor: 'var(--accent-color)', color: '#fff',
                                    borderRadius: 'var(--border-radius-sm)', fontWeight: 700, fontSize: '0.9rem',
                                    textDecoration: 'none', boxShadow: '0 4px 14px rgba(13, 148, 136, 0.35)'
                                }}>
                                ✉️ Email Technical Support
                            </a>
                        </div>
                    </div>

                </div>
            </section>
        </>
    );
}
