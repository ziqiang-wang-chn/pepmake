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
                <meta property="og:title" content="FAQ | PEPMAKE" />
                <meta name="twitter:title" content="FAQ | PEPMAKE" />
                <meta name="description" content="Find answers to common questions about research peptides — purity testing, shipping, custom synthesis, payment methods, storage protocols, compliance, and more." />
                <script type="application/ld+json">{JSON.stringify(faqSchema)}</script>
            </Helmet>

            <section className="page-hero">
                <div className="section-container">
                    <span className="page-eyebrow">Answers</span>
                    <h1 className="page-title">{t('faq.title')}</h1>
                    <p className="page-subtitle">{t('faq.subtitle')}</p>
                </div>
            </section>

            <section className="section-y">
                <div className="section-container faq-container">

                    {/* Partner Program Banner — always visible, no click needed */}
                    <div className="card is-static faq-partner">
                        <span className="badge">Partner program</span>
                        <h2 className="faq-partner-title">
                            Earn While You Research — Join the PEPMAKE Partner Program
                        </h2>
                        <p className="faq-partner-text">
                            Share your unique referral code with colleagues and earn <strong>up to 20% commission</strong> on every order they place.
                            Your customers get <strong>discounts on their purchases</strong>, and you earn store credit that can be redeemed for products or cashed out.
                            Create custom campaign codes, track clicks and earnings in real-time from your personal dashboard.
                            <strong> Eligibility:</strong> Partner status is unlocked after your first completed order.
                        </p>
                        <p className="faq-partner-note">
                            After your first order is confirmed, a personalized partner application link will be sent to your email inbox.
                        </p>
                    </div>

                    <div className="unified-search-wrapper faq-search">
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

                    <div className="faq-tabs">
                        {categories.map(cat => {
                            const isSelected = activeCategory === cat.id;
                            return (
                                <button key={cat.id} type="button"
                                    className={isSelected ? 'pill is-active' : 'pill'}
                                    aria-pressed={isSelected}
                                    onClick={() => { setActiveCategory(cat.id); setOpenFaq(null); }}>
                                    {cat.label}
                                </button>
                            );
                        })}
                    </div>

                    {(searchTerm || activeCategory !== 'All') && (
                        <p className="faq-count">
                            Showing {filteredFaqs.length} answer{filteredFaqs.length !== 1 ? 's' : ''}
                            {activeCategory !== 'All' ? ' in "' + (categories.find(c => c.id === activeCategory)?.label || '').replace(/^[^\s]+\s/, '') + '"' : ''}
                            {searchTerm ? ' for "' + searchTerm + '"' : ''}
                        </p>
                    )}

                    {filteredFaqs.length === 0 ? (
                        <div className="card is-static faq-empty">
                            <p>No FAQ found matching your filter criteria.</p>
                            <button type="button" className="btn btn-secondary"
                                onClick={() => { setSearchTerm(''); setActiveCategory('All'); }}>
                                Reset Filters
                            </button>
                        </div>
                    ) : (
                        <div className="faq-accordion">
                            {filteredFaqs.map((faq, idx) => {
                                const isOpen = openFaq === idx || searchTerm.length > 0;
                                return (
                                    <div key={idx} className={isOpen ? 'card faq-item is-open' : 'card faq-item'}>
                                        <button type="button" className="faq-question-btn"
                                            onClick={() => toggleFaq(idx)}
                                            aria-expanded={isOpen}>
                                            <span>{t(faq.qKey)}</span>
                                            <span className="faq-toggle" aria-hidden="true">{isOpen ? '−' : '+'}</span>
                                        </button>
                                        {isOpen && (
                                            <div className="prose faq-answer-body">
                                                {t(faq.aKey)}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    <div className="card is-static faq-cta">
                        <h2 className="faq-cta-title">
                            Didn't find what you were looking for?
                        </h2>
                        <p className="faq-cta-text">
                            Our PhD-level technical support team is available 24/7 to answer your questions.
                        </p>
                        <div className="faq-cta-actions">
                            <a href={CONTACT_CONFIG.whatsapp.getChatUrl('Hi PEPMAKE, I have a question regarding FAQ / synthesis...')}
                                target="_blank" rel="noopener noreferrer"
                                className="btn btn-primary faq-cta-btn">
                                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                                    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.503-5.733-1.464L0 24zm6.59-4.846c1.6.95 3.198 1.451 4.797 1.453 5.485.002 9.948-4.412 9.95-9.833.001-2.627-1.02-5.1-2.875-6.958C16.602 1.957 14.135.938 11.999.937A9.873 9.873 0 0 0 2.155 10.77c-.002 1.637.426 3.238 1.242 4.673l-.997 3.645 3.746-.981.18-.108c.001 0 0 0 0 0z"/>
                                </svg>
                                Ask on WhatsApp
                            </a>
                            <a href={'mailto:' + CONTACT_CONFIG.email.support}
                                className="btn btn-secondary faq-cta-btn">
                                Email Technical Support
                            </a>
                        </div>
                    </div>

                </div>
            </section>
        </>
    );
}
