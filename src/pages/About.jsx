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
                        "logo": "https://pepmake.com/r2/favicon.svg",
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
                    <span className="page-eyebrow">
                        <span className="eyebrow-num">05</span>
                        ABOUT PEPMAKE
                    </span>
                    <h1 className="page-title">{t('about.h1')}</h1>
                    <p className="page-subtitle">
                        A trusted research peptide trading partner. Working with an agent means one accountable contact across multiple audited factories — verified sourcing, quality guarantees, flexible bulk terms, and global logistics handled end-to-end, so you focus on research, not supply chains.
                    </p>
                </div>
            </section>

            {/* WHO WE ARE */}
            <section className="section-y">
                <div className="section-container">
                    <div className="section-head">
                        <span className="section-tag">WHO WE ARE</span>
                        <h2 className="section-title">Sourcing, Verified</h2>
                    </div>
                    <div className="prose" style={{ margin: '0 auto' }}>
                        <p>
                            PEPMAKE is a trading company. We don't manufacture in-house — we work with a network of partner institutions, with our principal manufacturing partner being <strong>Tide Lab</strong>. We hold every partner to clear quality standards and back every order with a simple promise: <strong>quality guarantee</strong> — if a batch fails to meet its documented specification, you receive a full return or refund.
                        </p>
                    </div>
                </div>
            </section>

            {/* Logistics Partners */}
            <section className="section-y">
                <div className="section-container">
                    <div className="section-head">
                        <span className="section-tag">LOGISTICS PARTNERS</span>
                        <h2 className="section-title">Global Delivery Through Trusted Partners</h2>
                        <p className="section-desc">
                            Every order ships through our logistics partners with full tracking and customs documentation.
                        </p>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px', alignItems: 'stretch' }}>
                        <div className="card about-partner-card">
                            <h3 className="about-partner-name">Ketong International</h3>
                            <p className="about-partner-address">
                                Building 6, Ma'anshan First Industrial Zone, Ma'anshan Community, Shajing Street, Bao'an District, Shenzhen, Guangdong, China
                            </p>
                            <iframe
                                title="Ketong International location"
                                src="https://www.google.com/maps?q=22.72,113.82&z=13&output=embed"
                                className="about-partner-map"
                                loading="lazy"
                                referrerPolicy="no-referrer-when-downgrade"
                            />
                        </div>

                        <div className="card about-partner-card">
                            <h3 className="about-partner-name">Shanghai Qiaochi International Logistics</h3>
                            <p className="about-partner-address">
                                Building A, No. 1, 359 Yinxi Road, Jiuting, Songjiang District, Shanghai, China
                            </p>
                            <iframe
                                title="Shanghai Qiaochi location"
                                src="https://www.google.com/maps?q=31.14,121.30&z=13&output=embed"
                                className="about-partner-map"
                                loading="lazy"
                                referrerPolicy="no-referrer-when-downgrade"
                            />
                        </div>
                    </div>
                </div>
            </section>

            {/* Factory Audits */}
            <section className="section-y">
                <div className="section-container">
                    <div className="section-head">
                        <span className="section-tag">FACTORY AUDITS</span>
                        <h2 className="section-title">Verification for Serious Buyers</h2>
                    </div>
                    <div className="prose" style={{ margin: '0 auto' }}>
                        <p>
                            We support factory visits for long-term clients and buyers with genuine bulk orders. To protect our manufacturing partners' operations, we respectfully cannot arrange a visit without an existing cooperation or a substantial order.
                        </p>
                    </div>
                </div>
            </section>

            {/* Contact */}
            <section className="section-y">
                <div className="section-container">
                    <div className="section-head">
                        <span className="section-tag">CONTACT</span>
                        <h2 className="section-title">Talk to Us</h2>
                        <p className="section-desc">
                            Questions about a product, a bulk order, or verification? We answer quickly.
                        </p>
                    </div>
                    <div style={{ textAlign: 'center' }}>
                        <Link to="/contact" className="btn btn-outline">
                            Go to Contact Page &rarr;
                        </Link>
                    </div>
                </div>
            </section>
        </>
    );
}
