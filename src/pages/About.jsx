import React from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useI18n } from '../i18n';
import { SUPPORT_EMAIL } from '../config/contactConfig';
import '../styles/pages/about.css';

export default function About() {
    const { t } = useI18n();
    return (
        <>
            <Helmet>
                <title>{t('about.title')}</title>
                <meta name="description" content={t('about.desc')} />
                <meta name="keywords" content="research peptide trading company, peptide supplier, Tide Lab, quality guarantee, peptide logistics" />
                <script type="application/ld+json">
                    {JSON.stringify({
                        "@context": "https://schema.org",
                        "@type": "Organization",
                        "@id": "https://pepmake.com/#organization",
                        "name": "PEPMAKE",
                        "url": "https://pepmake.com",
                        "logo": "https://pepmake.com/favicon.svg",
                        "description": "Research peptide trading company sourcing from partner institutions including Tide Lab, with quality guarantees and worldwide logistics.",
                        "contactPoint": {
                            "@type": "ContactPoint",
                            "email": SUPPORT_EMAIL,
                            "contactType": "customer service",
                            "availableLanguage": ["English", "Spanish"]
                        }
                    })}
                </script>
            </Helmet>

            <section className="page-hero">
                <div className="section-container">
                    <span className="badge">ABOUT PEPMAKE</span>
                    <h1 className="page-title">{t('about.h1')}</h1>
                    <p className="page-subtitle">
                        A trusted research peptide trading partner. Working with an agent means one accountable contact across multiple audited factories — verified sourcing, quality guarantees, flexible bulk terms, and global logistics handled end-to-end, so you focus on research, not supply chains.
                    </p>
                </div>
            </section>

            {/* WHO WE ARE — centered */}
            <section className="about-mission-section" style={{ padding: '76px 0 60px 0', backgroundColor: 'var(--bg-primary)' }}>
                <div className="section-container" style={{ maxWidth: '780px', textAlign: 'center' }}>
                    <span className="section-tag">WHO WE ARE</span>
                    <h2 className="section-title" style={{ marginBottom: '20px' }}>Sourcing, Verified</h2>
                    <p style={{ fontSize: '1.05rem', lineHeight: '1.75', color: 'var(--text-secondary)' }}>
                        PEPMAKE is a trading company. We don't manufacture in-house — we work with a network of partner institutions, with our principal manufacturing partner being <strong>Tide Lab</strong>. We hold every partner to clear quality standards and back every order with a simple promise: <strong>quality guarantee</strong> — if a batch fails to meet its documented specification, you receive a full return or refund.
                    </p>
                </div>
            </section>

            {/* Logistics Partners */}
            <section className="about-credentials-section" style={{ padding: '60px 0 72px 0', backgroundColor: 'var(--bg-secondary)' }}>
                <div className="section-container">
                    <div style={{ textAlign: 'center' }}>
                        <span className="section-tag">LOGISTICS PARTNERS</span>
                        <h2 className="section-title" style={{ marginBottom: '12px' }}>Global Delivery Through Trusted Partners</h2>
                        <p style={{ fontSize: '0.95rem', color: 'var(--text-muted)', marginBottom: '36px', maxWidth: '620px', marginLeft: 'auto', marginRight: 'auto' }}>
                            Every order ships through our logistics partners with full tracking and customs documentation.
                        </p>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px', alignItems: 'stretch' }}>
                        <div style={{ padding: '24px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-primary)', display: 'flex', flexDirection: 'column' }}>
                            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--accent-color)', marginBottom: '8px' }}>Ketong International</h3>
                            <p style={{ fontSize: '0.88rem', lineHeight: '1.65', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                                Building 6, Ma'anshan First Industrial Zone, Ma'anshan Community, Shajing Street, Bao'an District, Shenzhen, Guangdong, China
                            </p>
                            <iframe
                                title="Ketong International location"
                                src="https://www.google.com/maps?q=22.72,113.82&z=13&output=embed"
                                style={{ border: '0', borderRadius: 'var(--border-radius-sm)', width: '100%', height: '180px', marginTop: 'auto' }}
                                loading="lazy"
                                referrerPolicy="no-referrer-when-downgrade"
                            />
                        </div>

                        <div style={{ padding: '24px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-primary)', display: 'flex', flexDirection: 'column' }}>
                            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--accent-color)', marginBottom: '8px' }}>Shanghai Qiaochi International Logistics</h3>
                            <p style={{ fontSize: '0.88rem', lineHeight: '1.65', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                                Building A, No. 1, 359 Yinxi Road, Jiuting, Songjiang District, Shanghai, China
                            </p>
                            <iframe
                                title="Shanghai Qiaochi location"
                                src="https://www.google.com/maps?q=31.14,121.30&z=13&output=embed"
                                style={{ border: '0', borderRadius: 'var(--border-radius-sm)', width: '100%', height: '180px', marginTop: 'auto' }}
                                loading="lazy"
                                referrerPolicy="no-referrer-when-downgrade"
                            />
                        </div>
                    </div>
                </div>
            </section>

            {/* Factory Audits */}
            <section className="about-quality-section" style={{ padding: '60px 0 72px 0', backgroundColor: 'var(--bg-primary)' }}>
                <div className="section-container" style={{ maxWidth: '780px', textAlign: 'center' }}>
                    <span className="section-tag">FACTORY AUDITS</span>
                    <h2 className="section-title" style={{ marginBottom: '18px' }}>Verification for Serious Buyers</h2>
                    <p style={{ fontSize: '1rem', lineHeight: '1.75', color: 'var(--text-secondary)' }}>
                        We support factory visits for long-term clients and buyers with genuine bulk orders. To protect our manufacturing partners' operations, we respectfully cannot arrange a visit without an existing cooperation or a substantial order.
                    </p>
                </div>
            </section>

            {/* Contact */}
            <section className="about-location-section" style={{ padding: '56px 0 72px 0', backgroundColor: 'var(--bg-secondary)' }}>
                <div className="section-container" style={{ maxWidth: '780px', textAlign: 'center' }}>
                    <span className="section-tag">CONTACT</span>
                    <h2 className="section-title" style={{ marginBottom: '18px' }}>Talk to Us</h2>
                    <p style={{ fontSize: '0.98rem', lineHeight: '1.7', color: 'var(--text-secondary)', marginBottom: '22px' }}>
                        Questions about a product, a bulk order, or verification? We answer quickly.
                    </p>
                    <Link
                        to="/contact"
                        style={{
                            display: 'inline-block',
                            padding: '12px 32px',
                            background: 'var(--accent-color)',
                            color: '#ffffff',
                            textDecoration: 'none',
                            borderRadius: 'var(--border-radius-sm)',
                            fontWeight: 700,
                            fontSize: '0.95rem',
                            boxShadow: 'var(--shadow-sm)'
                        }}
                    >
                        Go to Contact Page &rarr;
                    </Link>
                </div>
            </section>
        </>
    );
}
