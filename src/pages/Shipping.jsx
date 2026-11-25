import React from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useI18n } from '../i18n';
import RecentDispatches from '../components/RecentDispatches';

export default function Shipping() {
    const { t } = useI18n();

    const deliveryTimes = [
        { region: t('shipping.rUS'), eta: t('shipping.eUS') },
        { region: t('shipping.rUK'), eta: t('shipping.eUK') },
        { region: t('shipping.rSA'), eta: t('shipping.eSA') },
        { region: t('shipping.rOther'), eta: t('shipping.eOther') },
    ];

    return (
        <>
            <Helmet>
                <title>{t('shipping.h1')} | PEPMAKE</title>
                <meta name="description" content={t('shipping.intro')} />
                <link rel="canonical" href="https://pepmake.com/shipping" />
            </Helmet>

            <section className="page-hero">
                <div className="section-container">
                    <span className="page-eyebrow">
                        <span className="eyebrow-num">03</span>
                        {t('shipping.kicker')}
                    </span>
                    <h1 className="page-title">{t('shipping.h1')}</h1>
                    <p className="page-subtitle">{t('shipping.intro')}</p>
                </div>
            </section>

            <section className="section-y">
                <div className="section-container">
                    <div className="prose" style={{ margin: '0 auto' }}>
                        <h2>{t('shipping.howHeading')}</h2>
                        <ol>
                            <li dangerouslySetInnerHTML={{ __html: t('shipping.how1') }} />
                            <li dangerouslySetInnerHTML={{ __html: t('shipping.how2') }} />
                            <li dangerouslySetInnerHTML={{ __html: t('shipping.how3') }} />
                            <li dangerouslySetInnerHTML={{ __html: t('shipping.how4') }} />
                        </ol>

                        <h2>{t('shipping.timesHeading')}</h2>
                        <p>{t('shipping.timesIntro')}</p>
                        <div style={{ overflowX: 'auto' }}>
                            <table>
                                <thead>
                                    <tr>
                                        <th>{t('shipping.colRegion')}</th>
                                        <th>{t('shipping.colEta')}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {deliveryTimes.map((row, idx) => (
                                        <tr key={idx}>
                                            <td>{row.region}</td>
                                            <td>{row.eta}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <h2>{t('shipping.packHeading')}</h2>
                        <p>{t('shipping.packBody')}</p>

                        <RecentDispatches />

                        <h2>{t('shipping.trackingHeading')}</h2>
                        <p>{t('shipping.trackingBody')}</p>

                        <h2>{t('shipping.damageHeading')}</h2>
                        <p>{t('shipping.damageBody')}</p>

                        <h2>{t('shipping.partnerHeading')}</h2>
                        <p>{t('shipping.partnerIntro')}</p>
                    </div>

                    <div className="card" style={{ maxWidth: 'var(--prose-width)', margin: '40px auto 0', padding: '28px 24px', textAlign: 'center' }}>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginBottom: '16px' }}>
                            {t('shipping.contactQ')}
                        </p>
                        <Link to="/contact" className="btn btn-outline">
                            {t('shipping.goContact')}
                        </Link>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '16px' }}>
                            {t('shipping.ruo')}
                        </p>
                    </div>
                </div>
            </section>
        </>
    );
}
