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

    const tabs = [
        { id: 'terms', label: t('terms.tabTerms') },
        { id: 'privacy', label: t('terms.tabPrivacy') },
        { id: 'ruo', label: t('terms.tabRuo') },
    ];

    return (
        <>
            <Helmet>
                <title>{`${t('terms.h1')} | PEPMAKE`}</title>
                <meta name="description" content={t('terms.subtitle')} />
            </Helmet>

            <section className="page-hero">
                <div className="section-container">
                    <span className="page-eyebrow">
                        <span className="eyebrow-num">01</span>
                        {t('terms.kicker')}
                    </span>
                    <h1 className="page-title">{t('terms.h1')}</h1>
                    <p className="page-subtitle">{t('terms.subtitle')}</p>
                </div>
            </section>

            <section className="section-y">
                <div className="section-container">
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '40px' }}>
                        {tabs.map(tab => (
                            <button
                                key={tab.id}
                                type="button"
                                className={`pill${activeTab === tab.id ? ' is-active' : ''}`}
                                onClick={() => handleTabChange(tab.id)}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    <div className="prose" style={{ margin: '0 auto' }}>
                        {activeTab === 'terms' && (
                            <>
                                <h2>{t('terms.s1')}</h2>
                                <p>{t('terms.s1intro')}</p>
                                <h3>{t('terms.s1_1')}</h3>
                                <p>{t('terms.s1_1body')}</p>
                                <h3>{t('terms.s1_2')}</h3>
                                <p>{t('terms.s1_2body')}</p>
                                <h3>{t('terms.s1_3')}</h3>
                                <p>{t('terms.s1_3body')}</p>
                            </>
                        )}

                        {activeTab === 'privacy' && (
                            <>
                                <h2>{t('terms.s2')}</h2>
                                <p>{t('terms.s2intro')}</p>
                                <h3>{t('terms.s2_1')}</h3>
                                <p>{t('terms.s2_1body')}</p>
                                <h3>{t('terms.s2_2')}</h3>
                                <p>{t('terms.s2_2body')}</p>
                                <h3>{t('terms.s2_3')}</h3>
                                <p>{t('terms.s2_3body')}</p>
                            </>
                        )}

                        {activeTab === 'ruo' && (
                            <>
                                <h2>{t('terms.s3')}</h2>
                                <div className="card" style={{ padding: '18px 22px', marginBottom: '1.4em' }}>
                                    <strong>{t('terms.ruoNotice')}</strong>
                                </div>
                                <h3>{t('terms.s3_1')}</h3>
                                <p>{t('terms.s3_1body')}</p>
                                <h3>{t('terms.s3_2')}</h3>
                                <p>{t('terms.s3_2body')}</p>
                                <h3>{t('terms.s3_3')}</h3>
                                <p>{t('terms.s3_3body')}</p>
                            </>
                        )}
                    </div>
                </div>
            </section>
        </>
    );
}
