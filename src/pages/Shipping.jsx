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
            <section style={{ padding: '110px 16px 60px 16px', minHeight: '80vh', backgroundColor: 'var(--bg-primary)' }}>
                <div style={{ maxWidth: '900px', margin: '0 auto' }}>

                    {/* Header */}
                    <div style={{ textAlign: 'center', marginBottom: '40px' }}>
                        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent-color)', textTransform: 'uppercase', letterSpacing: '0.15em' }}>{t('shipping.kicker')}</span>
                        <h1 style={{ fontSize: '2rem', fontWeight: 800, marginTop: '8px', color: 'var(--text-primary)' }}>{t('shipping.h1')}</h1>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginTop: '6px', maxWidth: '680px', marginLeft: 'auto', marginRight: 'auto' }}>
                            {t('shipping.intro')}
                        </p>
                    </div>

                    {/* How delivery works */}
                    <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '14px' }}>{t('shipping.howHeading')}</h2>
                    <ol style={{ lineHeight: '1.9', color: 'var(--text-secondary)', fontSize: '0.95rem', paddingLeft: '20px', marginBottom: '32px' }}>
                        <li dangerouslySetInnerHTML={{ __html: t('shipping.how1') }} />
                        <li dangerouslySetInnerHTML={{ __html: t('shipping.how2') }} />
                        <li dangerouslySetInnerHTML={{ __html: t('shipping.how3') }} />
                        <li dangerouslySetInnerHTML={{ __html: t('shipping.how4') }} />
                    </ol>

                    {/* Delivery times by region */}
                    <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '14px' }}>{t('shipping.timesHeading')}</h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: '1.7', marginBottom: '18px' }}>
                        {t('shipping.timesIntro')}
                    </p>
                    <div style={{ overflowX: 'auto', marginBottom: '32px' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.92rem' }}>
                            <thead>
                                <tr style={{ background: 'var(--bg-secondary)' }}>
                                    <th style={{ textAlign: 'left', padding: '12px 16px', borderBottom: '1px solid var(--border-color)', color: 'var(--text-primary)' }}>{t('shipping.colRegion')}</th>
                                    <th style={{ textAlign: 'left', padding: '12px 16px', borderBottom: '1px solid var(--border-color)', color: 'var(--text-primary)' }}>{t('shipping.colEta')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {deliveryTimes.map((row, idx) => (
                                    <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                        <td style={{ padding: '12px 16px', color: 'var(--text-secondary)' }}>{row.region}</td>
                                        <td style={{ padding: '12px 16px', color: 'var(--text-secondary)' }}>{row.eta}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Packaging */}
                    <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '14px' }}>{t('shipping.packHeading')}</h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.8', marginBottom: '32px' }}>
                        {t('shipping.packBody')}
                    </p>

                    {/* Recent dispatches — real, de-identified shipment photos */}
                    <RecentDispatches />

                    {/* Tracking */}
                    <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '14px' }}>{t('shipping.trackingHeading')}</h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.8', marginBottom: '32px' }}>
                        {t('shipping.trackingBody')}
                    </p>

                    {/* Damage & claims */}
                    <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '14px' }}>{t('shipping.damageHeading')}</h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.8', marginBottom: '32px' }}>
                        {t('shipping.damageBody')}
                    </p>

                    {/* Logistics partners */}
                    <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '14px' }}>{t('shipping.partnerHeading')}</h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.8', marginBottom: '8px' }}>
                        {t('shipping.partnerIntro')}
                    </p>

                    {/* Contact / RUO */}
                    <div style={{ padding: '24px', border: '1px dashed var(--border-color)', borderRadius: 'var(--border-radius-md)', background: 'var(--bg-secondary)', textAlign: 'center' }}>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginBottom: '12px' }}>
                            {t('shipping.contactQ')}
                        </p>
                        <Link to="/contact" style={{ display: 'inline-block', padding: '10px 24px', background: 'var(--accent-color)', color: '#ffffff', textDecoration: 'none', borderRadius: 'var(--border-radius-sm)', fontWeight: 700, fontSize: '0.9rem' }}>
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
