import React from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useI18n } from '../i18n';
import { CONTACT_CONFIG } from '../config/contactConfig';

export default function Privacy() {
    const { t } = useI18n();
    return (
        <>
            <Helmet>
                <title>{t('privacy.h1')} | PEPMAKE — GDPR & CCPA Compliant Data Protection</title>
                <meta name="description" content={t('privacy.s1intro')} />
            </Helmet>
            <section style={{ padding: '120px 20px 80px 20px', minHeight: '80vh', backgroundColor: 'var(--bg-primary)' }}>
            <div style={{ maxWidth: '800px', margin: '0 auto' }}>
                <h1 style={{
                    fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)',
                    marginBottom: '8px', fontFamily: 'var(--font-heading)',
                }}>
                    {t('privacy.h1')}
                </h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '36px' }}>
                    {t('privacy.updated')}
                </p>

                {/* Section 1 */}
                <Section title={t('privacy.s1')}>
                    <p>{t('privacy.s1intro')}</p>
                    <ul>
                        {['s1li1','s1li2','s1li3','s1li4','s1li5'].map(k => (
                            <li key={k} dangerouslySetInnerHTML={{ __html: t(`privacy.${k}`) }} />
                        ))}
                    </ul>
                </Section>

                {/* Section 2 */}
                <Section title={t('privacy.s2')}>
                    <p>{t('privacy.s2intro')}</p>
                    <ul>
                        {['s2li1','s2li2','s2li3','s2li4','s2li5'].map(k => (
                            <li key={k} dangerouslySetInnerHTML={{ __html: t(`privacy.${k}`) }} />
                        ))}
                    </ul>
                    <p dangerouslySetInnerHTML={{ __html: t('privacy.s2nosell') }} />
                </Section>

                {/* Section 3 */}
                <Section title={t('privacy.s3')}>
                    <p>{t('privacy.s3intro')}</p>
                    <ul>
                        {['s3li1','s3li2','s3li3'].map(k => (
                            <li key={k} dangerouslySetInnerHTML={{ __html: t(`privacy.${k}`) }} />
                        ))}
                    </ul>
                </Section>

                {/* Section 4 */}
                <Section title={t('privacy.s4')}>
                    <ul>
                        {['s4li1','s4li2','s4li3','s4li4','s4li5'].map(k => (
                            <li key={k} dangerouslySetInnerHTML={{ __html: t(`privacy.${k}`) }} />
                        ))}
                    </ul>
                </Section>

                {/* Section 5 */}
                <Section title={t('privacy.s5')}>
                    <p>{t('privacy.s5intro')}</p>
                    <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '8px', fontSize: '0.88rem' }}>
                        <thead>
                            <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                                <th style={{ textAlign: 'left', padding: '10px 12px', color: 'var(--text-primary)' }}>{t('privacy.catCol')}</th>
                                <th style={{ textAlign: 'left', padding: '10px 12px', color: 'var(--text-primary)' }}>{t('privacy.purpCol')}</th>
                                <th style={{ textAlign: 'left', padding: '10px 12px', color: 'var(--text-primary)' }}>{t('privacy.durCol')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                                <td style={{ padding: '10px 12px', color: 'var(--text-secondary)' }}>{t('privacy.cat1')}</td>
                                <td style={{ padding: '10px 12px', color: 'var(--text-secondary)' }}>{t('privacy.purp1')}</td>
                                <td style={{ padding: '10px 12px', color: 'var(--text-secondary)' }}>{t('privacy.dur1')}</td>
                            </tr>
                            <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                                <td style={{ padding: '10px 12px', color: 'var(--text-secondary)' }}>{t('privacy.cat2')}</td>
                                <td style={{ padding: '10px 12px', color: 'var(--text-secondary)' }}>{t('privacy.purp2')}</td>
                                <td style={{ padding: '10px 12px', color: 'var(--text-secondary)' }}>{t('privacy.dur2')}</td>
                            </tr>
                            <tr>
                                <td style={{ padding: '10px 12px', color: 'var(--text-secondary)' }}>{t('privacy.cat3')}</td>
                                <td style={{ padding: '10px 12px', color: 'var(--text-secondary)' }}>{t('privacy.purp3')}</td>
                                <td style={{ padding: '10px 12px', color: 'var(--text-secondary)' }}>{t('privacy.dur3')}</td>
                            </tr>
                        </tbody>
                    </table>
                    <p style={{ marginTop: '12px' }}>{t('privacy.s5note')}</p>
                </Section>

                {/* Section 6 */}
                <Section title={t('privacy.s6')}>
                    <p>{t('privacy.s6intro')}</p>
                    <ul>
                        {['s6li1','s6li2','s6li3','s6li4','s6li5','s6li6','s6li7'].map(k => (
                            <li key={k} dangerouslySetInnerHTML={{ __html: t(`privacy.${k}`) }} />
                        ))}
                    </ul>
                </Section>

                {/* Section 7 */}
                <Section title={t('privacy.s7')}>
                    <p>{t('privacy.s7intro')}</p>
                    <ul>
                        {['s7li1','s7li2','s7li3','s7li4','s7li5','s7li6'].map(k => (
                            <li key={k} dangerouslySetInnerHTML={{ __html: t(`privacy.${k}`) }} />
                        ))}
                    </ul>
                    <p>{t('privacy.s7note')}</p>
                </Section>

                {/* Section 8 */}
                <Section title={t('privacy.s8')}>
                    <p>{t('privacy.s8body')}</p>
                </Section>

                {/* Section 9 */}
                <Section title={t('privacy.s9')}>
                    <p>{t('privacy.s9intro')}</p>
                    <p style={{ lineHeight: 1.8 }}>
                        📧 <strong>Email:</strong> privacy@pepmake.com<br />
                        📧 <strong>Orders:</strong> {CONTACT_CONFIG.email.orders}<br />
                        🌐 <strong>Website:</strong> https://pepmake.com
                    </p>
                    <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '8px' }}>{t('privacy.s9note')}</p>
                </Section>

                {/* Section 10 */}
                <Section title={t('privacy.s10')}>
                    <p>{t('privacy.s10body')}</p>
                </Section>

                {/* Footer */}
                <div style={{
                    marginTop: '48px', paddingTop: '24px',
                    borderTop: '1px solid var(--border-color)',
                    textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.82rem',
                }}>
                    <p>
                        {t('privacy.footer')}<br />
                        © {new Date().getFullYear()} PEPMAKE. All rights reserved.
                    </p>
                    <div style={{ display: 'flex', gap: '20px', justifyContent: 'center', marginTop: '8px' }}>
                        <Link to="/privacy" style={{ color: 'var(--accent-color)', fontWeight: 600 }}>{t('privacy.linkPrivacy')}</Link>
                        <Link to="/terms" style={{ color: 'var(--accent-color)', fontWeight: 600 }}>{t('privacy.linkTerms')}</Link>
                        <Link to="/contact" style={{ color: 'var(--accent-color)', fontWeight: 600 }}>{t('privacy.linkContact')}</Link>
                    </div>
                </div>
            </div>
        </section>
        </>
    );
}

/**
 * Reusable privacy policy section component.
 */
function Section({ title, children }) {
    return (
        <div style={{ marginBottom: '32px' }}>
            <h2 style={{
                fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)',
                marginBottom: '12px', paddingBottom: '8px',
                borderBottom: '1px solid var(--border-color)',
            }}>
                {title}
            </h2>
            <div style={{ color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: '0.9rem' }}>
                {children}
            </div>
        </div>
    );
}
