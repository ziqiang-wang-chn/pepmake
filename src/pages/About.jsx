import React from 'react';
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
                <meta name="keywords" content="research peptide supplier, peptide supply chain, Tide Lab, quality guaranteed peptides, lyophilized research peptides" />
                <script type="application/ld+json">
                    {JSON.stringify({
                        "@context": "https://schema.org",
                        "@type": "Organization",
                        "@id": "https://pepmake.com/#organization",
                        "name": "PEPMAKE",
                        "url": "https://pepmake.com",
                        "logo": "https://pepmake.com/favicon.svg",
                        "description": "Research peptide supply-chain partner sourcing from audited manufacturing partners, with quality guarantees and worldwide logistics.",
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
                        A research peptide supply-chain partner you can rely on.
                    </p>
                </div>
            </section>

            {/* Who we are */}
            <section className="about-mission-section" style={{ padding: '72px 0 48px 0', backgroundColor: 'var(--bg-primary)' }}>
                <div className="section-container" style={{ maxWidth: '820px' }}>
                    <span className="section-tag">WHO WE ARE</span>
                    <h2 className="section-title" style={{ marginBottom: '20px' }}>Sourcing, Verified</h2>
                    <p style={{ fontSize: '1.05rem', lineHeight: '1.75', color: 'var(--text-secondary)' }}>
                        PEPMAKE sources lyophilized research peptides from an audited manufacturing partner and delivers them worldwide. We don't over-claim — we do what matters: reliable material, honest documentation, and support that answers. For bulk orders, we arrange independent testing so you know exactly what you're receiving.
                    </p>
                </div>
            </section>

            {/* Trust points */}
            <section className="about-credentials-section" style={{ padding: '56px 0 72px 0', backgroundColor: 'var(--bg-secondary)' }}>
                <div className="section-container">
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
                        <div className="credential-card" style={{ padding: '28px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-primary)' }}>
                            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--accent-color)', marginBottom: '10px' }}>Audited Manufacturing Partner</h3>
                            <p style={{ fontSize: '0.92rem', lineHeight: '1.65', color: 'var(--text-secondary)' }}>
                                We work with Tide Lab, a manufacturing partner we audit and hold to clear quality standards. Institutional buyers with an active order or long-term cooperation can arrange a factory visit.
                            </p>
                        </div>
                        <div className="credential-card" style={{ padding: '28px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-primary)' }}>
                            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--accent-color)', marginBottom: '10px' }}>Quality Guarantee</h3>
                            <p style={{ fontSize: '0.92rem', lineHeight: '1.65', color: 'var(--text-secondary)' }}>
                                For bulk orders, we arrange independent testing of your batch. If material fails to meet its documented specification, we offer a full return or refund — no fine print.
                            </p>
                        </div>
                        <div className="credential-card" style={{ padding: '28px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-primary)' }}>
                            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--accent-color)', marginBottom: '10px' }}>Reliable Logistics</h3>
                            <p style={{ fontSize: '0.92rem', lineHeight: '1.65', color: 'var(--text-secondary)' }}>
                                Shipments go through our logistics partners Ketong International and Shanghai Qiaochi International Logistics, with full tracking and customs documentation.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Contact */}
            <section className="about-location-section" style={{ padding: '56px 0 72px 0', backgroundColor: 'var(--bg-primary)' }}>
                <div className="section-container" style={{ maxWidth: '820px', textAlign: 'center' }}>
                    <span className="section-tag">CONTACT</span>
                    <h2 className="section-title" style={{ marginBottom: '20px' }}>Talk to Us</h2>
                    <p style={{ fontSize: '1rem', lineHeight: '1.7', color: 'var(--text-secondary)', marginBottom: '24px' }}>
                        Questions about a product, a bulk order, or testing? We answer quickly.
                    </p>
                    <div style={{
                        padding: '22px 32px',
                        border: '1px dashed var(--border-color)',
                        borderRadius: 'var(--border-radius-md)',
                        backgroundColor: 'var(--bg-secondary)',
                        display: 'inline-block'
                    }}>
                        <p style={{ fontSize: '0.95rem', color: 'var(--text-primary)', fontWeight: 600, marginBottom: '4px' }}>
                            Email us anytime
                        </p>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                            {SUPPORT_EMAIL}
                        </p>
                    </div>
                </div>
            </section>
        </>
    );
}
