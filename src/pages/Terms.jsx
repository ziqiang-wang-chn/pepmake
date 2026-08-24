import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useI18n } from '../i18n';

export default function Terms() {
    const { t } = useI18n();
    const [searchParams, setSearchParams] = useSearchParams();
    const tabFromParams = searchParams.get('tab');
    const activeTab = tabFromParams && ['terms', 'privacy', 'ruo'].includes(tabFromParams) ? tabFromParams : 'terms';

    const handleTabChange = (tabName) => {
        setSearchParams({ tab: tabName });
    };

    const tabBtn = (active) => ({
        padding: '10px 20px', background: 'none', border: 'none',
        borderBottom: active ? '2px solid var(--primary-color)' : 'none',
        color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
        fontWeight: 600, cursor: 'pointer', fontSize: '0.9rem',
    });
    const h2 = { fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '16px' };
    const h3 = { fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-primary)', marginTop: '20px', marginBottom: '8px' };
    const p = { marginBottom: '16px' };

    return (
        <>
            <Helmet>
                <title>{t('terms.h1')} | PEPMAKE</title>
                <meta name="description" content={t('terms.subtitle')} />
            </Helmet>
            <section style={{ padding: '110px 16px 60px 16px', minHeight: '80vh', backgroundColor: 'var(--bg-primary)' }}>
            <div style={{ maxWidth: '900px', margin: '0 auto' }}>

                {/* Header Section */}
                <div style={{ textAlign: 'center', marginBottom: '40px' }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--primary-color)', textTransform: 'uppercase', letterSpacing: '0.15em' }}>{t('terms.kicker')}</span>
                    <h1 style={{ fontSize: '2rem', fontWeight: 800, marginTop: '8px', color: 'var(--text-primary)' }}>{t('terms.h1')}</h1>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '6px' }}>{t('terms.subtitle')}</p>
                </div>

                {/* Tab Controls */}
                <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid var(--border-color)', marginBottom: '30px', paddingBottom: '2px', flexWrap: 'wrap' }}>
                    <button onClick={() => handleTabChange('terms')} style={tabBtn(activeTab === 'terms')}>{t('terms.tabTerms')}</button>
                    <button onClick={() => handleTabChange('privacy')} style={tabBtn(activeTab === 'privacy')}>{t('terms.tabPrivacy')}</button>
                    <button onClick={() => handleTabChange('ruo')} style={tabBtn(activeTab === 'ruo')}>{t('terms.tabRuo')}</button>
                </div>

                {/* Policy Contents */}
                <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '32px', borderRadius: 'var(--border-radius-lg)', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)', lineHeight: '1.6', fontSize: '0.92rem', color: 'var(--text-secondary)' }}>

                    {activeTab === 'terms' && (
                        <div>
                            <h2 style={h2}>{t('terms.s1')}</h2>
                            <p style={p}>{t('terms.s1intro')}</p>
                            <h3 style={h3}>{t('terms.s1_1')}</h3>
                            <p style={p}>{t('terms.s1_1body')}</p>
                            <h3 style={h3}>{t('terms.s1_2')}</h3>
                            <p style={p}>{t('terms.s1_2body')}</p>
                            <h3 style={h3}>{t('terms.s1_3')}</h3>
                            <p style={p}>{t('terms.s1_3body')}</p>
                        </div>
                    )}

                    {activeTab === 'privacy' && (
                        <div>
                            <h2 style={h2}>{t('terms.s2')}</h2>
                            <p style={p}>{t('terms.s2intro')}</p>
                            <h3 style={h3}>{t('terms.s2_1')}</h3>
                            <p style={p}>{t('terms.s2_1body')}</p>
                            <h3 style={h3}>{t('terms.s2_2')}</h3>
                            <p style={p}>{t('terms.s2_2body')}</p>
                            <h3 style={h3}>{t('terms.s2_3')}</h3>
                            <p style={p}>{t('terms.s2_3body')}</p>
                        </div>
                    )}

                    {activeTab === 'ruo' && (
                        <div>
                            <h2 style={h2}>{t('terms.s3')}</h2>
                            <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.04)', border: '1px solid rgba(239, 68, 68, 0.2)', padding: '16px', borderRadius: 'var(--border-radius-md)', marginBottom: '20px', color: '#ef4444', fontWeight: 600 }}>
                                {t('terms.ruoNotice')}
                            </div>
                            <h3 style={h3}>{t('terms.s3_1')}</h3>
                            <p style={p}>{t('terms.s3_1body')}</p>
                            <h3 style={h3}>{t('terms.s3_2')}</h3>
                            <p style={p}>{t('terms.s3_2body')}</p>
                            <h3 style={h3}>{t('terms.s3_3')}</h3>
                            <p style={p}>{t('terms.s3_3body')}</p>
                        </div>
                    )}

                </div>

            </div>
        </section>
        </>
    );
}
