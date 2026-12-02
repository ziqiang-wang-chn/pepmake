import React from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useI18n } from '../i18n';
import { localePath } from '../config/locales';
import '../styles/pages/about.css';

export default function About() {
    const { t, lang } = useI18n();
    const p = (path) => localePath(lang, path);
    return (
        <>
            <Helmet>
                <title>{t('about.title')}</title>
                <meta name="description" content={t('about.desc')} />
                <meta name="keywords" content="research peptide trading company, peptide supplier, Tide Lab, quality guarantee, peptide logistics" />
                <meta property="og:title" content={t('about.title')} />
                <meta property="og:description" content={t('about.desc')} />
                {/* The Organization node is emitted once in App.jsx (#organization);
                    a second copy here duplicated the entity in the knowledge graph. */}
            </Helmet>

            <section className="page-hero">
                <div className="section-container">
                    <span className="page-eyebrow">
                        <span className="eyebrow-num">05</span>
                        {t('about.kicker')}
                    </span>
                    <h1 className="page-title">{t('about.h1')}</h1>
                    <p className="page-subtitle">
                        {t('about.subtitle')}
                    </p>
                </div>
            </section>

            {/* WHO WE ARE */}
            <section className="section-y">
                <div className="section-container">
                    <div className="section-head">
                        <span className="section-tag">{t('about.whoTag')}</span>
                        <h2 className="section-title">{t('about.whoTitle')}</h2>
                    </div>
                    <div className="prose" style={{ margin: '0 auto' }}>
                        <p>{t('about.whoBody')}</p>
                    </div>
                </div>
            </section>

            {/* Logistics Partners */}
            <section className="section-y">
                <div className="section-container">
                    <div className="section-head">
                        <span className="section-tag">{t('about.logiTag')}</span>
                        <h2 className="section-title">{t('about.logiTitle')}</h2>
                        <p className="section-desc">
                            {t('about.logiDesc')}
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
                        <span className="section-tag">{t('about.auditTag')}</span>
                        <h2 className="section-title">{t('about.auditTitle')}</h2>
                    </div>
                    <div className="prose" style={{ margin: '0 auto' }}>
                        <p>
                            {t('about.auditBody')}
                        </p>
                    </div>
                </div>
            </section>

            {/* Contact */}
            <section className="section-y">
                <div className="section-container">
                    <div className="section-head">
                        <span className="section-tag">{t('about.contactTag')}</span>
                        <h2 className="section-title">{t('about.contactTitle')}</h2>
                        <p className="section-desc">
                            {t('about.contactDesc')}
                        </p>
                    </div>
                    <div style={{ textAlign: 'center' }}>
                        <Link to={p('/contact')} className="btn btn-outline">
                            {t('about.contactCta')} &rarr;
                        </Link>
                    </div>
                </div>
            </section>
        </>
    );
}
