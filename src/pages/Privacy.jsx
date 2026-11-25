import React from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useI18n } from '../i18n';
import { CONTACT_CONFIG } from '../config/contactConfig';

const COOKIE_ROWS = [
    { cat: 'cat1', purpose: 'purp1', duration: 'dur1' },
    { cat: 'cat2', purpose: 'purp2', duration: 'dur2' },
    { cat: 'cat3', purpose: 'purp3', duration: 'dur3' },
];

export default function Privacy() {
    const { t } = useI18n();

    const renderList = (keys) => keys.map(key => (
        <li key={key} dangerouslySetInnerHTML={{ __html: t(`privacy.${key}`) }} />
    ));

    return (
        <>
            <Helmet>
                <title>{t('privacy.h1')} | PEPMAKE — GDPR & CCPA Compliant Data Protection</title>
                <meta name="description" content={t('privacy.s1intro')} />
            </Helmet>

            <section className="page-hero">
                <div className="section-container">
                    <span className="page-eyebrow">
                        <span className="eyebrow-num">02</span>
                        {t('privacy.updated')}
                    </span>
                    <h1 className="page-title">{t('privacy.h1')}</h1>
                    <p className="page-subtitle">{t('privacy.updated')}</p>
                </div>
            </section>

            <section className="section-y">
                <div className="section-container">
                    <div className="prose" style={{ margin: '0 auto' }}>
                        <h2>{t('privacy.s1')}</h2>
                        <p>{t('privacy.s1intro')}</p>
                        <ul>{renderList(['s1li1', 's1li2', 's1li3', 's1li4', 's1li5'])}</ul>

                        <h2>{t('privacy.s2')}</h2>
                        <p>{t('privacy.s2intro')}</p>
                        <ul>{renderList(['s2li1', 's2li2', 's2li3', 's2li4', 's2li5'])}</ul>
                        <p dangerouslySetInnerHTML={{ __html: t('privacy.s2nosell') }} />

                        <h2>{t('privacy.s3')}</h2>
                        <p>{t('privacy.s3intro')}</p>
                        <ul>{renderList(['s3li1', 's3li2', 's3li3'])}</ul>

                        <h2>{t('privacy.s4')}</h2>
                        <ul>{renderList(['s4li1', 's4li2', 's4li3', 's4li4', 's4li5'])}</ul>

                        <h2>{t('privacy.s5')}</h2>
                        <p>{t('privacy.s5intro')}</p>
                        <table>
                            <thead>
                                <tr>
                                    <th>{t('privacy.catCol')}</th>
                                    <th>{t('privacy.purpCol')}</th>
                                    <th>{t('privacy.durCol')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {COOKIE_ROWS.map(row => (
                                    <tr key={row.cat}>
                                        <td>{t(`privacy.${row.cat}`)}</td>
                                        <td>{t(`privacy.${row.purpose}`)}</td>
                                        <td>{t(`privacy.${row.duration}`)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <p>{t('privacy.s5note')}</p>

                        <h2>{t('privacy.s6')}</h2>
                        <p>{t('privacy.s6intro')}</p>
                        <ul>{renderList(['s6li1', 's6li2', 's6li3', 's6li4', 's6li5', 's6li6', 's6li7'])}</ul>

                        <h2>{t('privacy.s7')}</h2>
                        <p>{t('privacy.s7intro')}</p>
                        <ul>{renderList(['s7li1', 's7li2', 's7li3', 's7li4', 's7li5', 's7li6'])}</ul>
                        <p>{t('privacy.s7note')}</p>

                        <h2>{t('privacy.s8')}</h2>
                        <p>{t('privacy.s8body')}</p>

                        <h2>{t('privacy.s9')}</h2>
                        <p>{t('privacy.s9intro')}</p>
                        <p>
                            <strong>Email:</strong> privacy@pepmake.com<br />
                            <strong>Orders:</strong> {CONTACT_CONFIG.email.orders}<br />
                            <strong>Website:</strong> https://pepmake.com
                        </p>
                        <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>{t('privacy.s9note')}</p>

                        <h2>{t('privacy.s10')}</h2>
                        <p>{t('privacy.s10body')}</p>
                    </div>

                    <div style={{
                        maxWidth: 'var(--prose-width)',
                        margin: '48px auto 0',
                        paddingTop: '24px',
                        borderTop: '1px solid var(--border-light)',
                        textAlign: 'center',
                        color: 'var(--text-muted)',
                        fontSize: '0.82rem',
                    }}>
                        <p>
                            {t('privacy.footer')}<br />
                            © {new Date().getFullYear()} PEPMAKE. All rights reserved.
                        </p>
                        <div style={{ display: 'flex', gap: '20px', justifyContent: 'center', marginTop: '8px', flexWrap: 'wrap' }}>
                            <Link to="/privacy" style={{ color: 'var(--text-primary)', fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: '2px' }}>{t('privacy.linkPrivacy')}</Link>
                            <Link to="/terms" style={{ color: 'var(--text-primary)', fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: '2px' }}>{t('privacy.linkTerms')}</Link>
                            <Link to="/contact" style={{ color: 'var(--text-primary)', fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: '2px' }}>{t('privacy.linkContact')}</Link>
                        </div>
                    </div>
                </div>
            </section>
        </>
    );
}
