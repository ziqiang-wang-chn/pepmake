import React from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useI18n } from '../i18n';
import CONTACT_CONFIG from '../config/contactConfig';

export default function AfterSales() {
    const { t } = useI18n();

    const rows = [
        { item: t('aftersales.rowAssayItem'), std: t('aftersales.rowAssayStd'), rule: t('aftersales.rowAssayRule') },
        { item: t('aftersales.rowPurityItem'), std: t('aftersales.rowPurityStd'), rule: t('aftersales.rowPurityRule') },
        { item: t('aftersales.rowEndoItem'), std: t('aftersales.rowEndoStd'), rule: t('aftersales.rowEndoRule') },
        { item: t('aftersales.rowHmItem'), std: t('aftersales.rowHmStd'), rule: t('aftersales.rowHmRule') },
        { item: t('aftersales.rowCakeItem'), std: t('aftersales.rowCakeStd'), rule: t('aftersales.rowCakeRule') },
        { item: t('aftersales.rowCapItem'), std: t('aftersales.rowCapStd'), rule: t('aftersales.rowCapRule') },
        { item: t('aftersales.rowQtyItem'), std: t('aftersales.rowQtyStd'), rule: t('aftersales.rowQtyRule') },
    ];

    return (
        <>
            <Helmet>
                <title>{t('aftersales.title')}</title>
                <meta name="description" content={t('aftersales.desc')} />
                <link rel="canonical" href="https://pepmake.com/after-sales" />
            </Helmet>

            <section className="page-hero">
                <div className="section-container">
                    <span className="page-eyebrow">
                        <span className="eyebrow-num">04</span>
                        {t('aftersales.kicker')}
                    </span>
                    <h1 className="page-title">{t('aftersales.h1')}</h1>
                    <p className="page-subtitle">{t('aftersales.intro')}</p>
                </div>
            </section>

            <section className="section-y">
                <div className="section-container">
                    <div className="prose" style={{ margin: '0 auto' }}>
                        <div className="card" style={{ padding: '24px', marginBottom: '36px' }}>
                            <h2 style={{ marginTop: 0 }}>{t('aftersales.principleHeading')}</h2>
                            <p style={{ marginBottom: 0 }}>{t('aftersales.principleBody')}</p>
                        </div>

                        <h2>{t('aftersales.tableHeading')}</h2>
                        <div style={{ overflowX: 'auto' }}>
                            <table>
                                <thead>
                                    <tr>
                                        <th>{t('aftersales.colItem')}</th>
                                        <th>{t('aftersales.colStandard')}</th>
                                        <th>{t('aftersales.colIfShort')}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((row, idx) => (
                                        <tr key={idx}>
                                            <td><strong>{row.item}</strong></td>
                                            <td>{row.std}</td>
                                            <td>{row.rule}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <h2>{t('aftersales.stepsHeading')}</h2>
                        <ol>
                            <li>{t('aftersales.step1')}</li>
                            <li>{t('aftersales.step2')}</li>
                            <li>{t('aftersales.step3')}</li>
                            <li>{t('aftersales.step4')}</li>
                        </ol>

                        <h2>{t('aftersales.notCoveredHeading')}</h2>
                        <ul>
                            <li>{t('aftersales.nc1')}</li>
                            <li>{t('aftersales.nc2')}</li>
                            <li>{t('aftersales.nc3')}</li>
                            <li>{t('aftersales.nc4')}</li>
                            <li>{t('aftersales.nc5')}</li>
                        </ul>

                        <div className="card" style={{ padding: '22px 24px', marginBottom: '36px' }}>
                            <h2 style={{ marginTop: 0 }}>{t('aftersales.slaHeading')}</h2>
                            <p style={{ marginBottom: 0 }}>{t('aftersales.slaBody')}</p>
                        </div>
                    </div>

                    <div className="card" style={{ maxWidth: 'var(--prose-width)', margin: '0 auto', padding: '28px 24px', textAlign: 'center' }}>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem', marginBottom: '16px' }}>
                            Claim open? Send the batch number and photos to your account manager.
                        </p>
                        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' }}>
                            <a href={CONTACT_CONFIG.whatsapp.getChatUrl('Hi PEPMAKE, I would like to open an after-sales claim.')}
                                target="_blank" rel="noopener noreferrer"
                                className="btn btn-outline">
                                WhatsApp
                            </a>
                            <a href={`mailto:${CONTACT_CONFIG.email.support}`} className="btn btn-outline">
                                Email support
                            </a>
                        </div>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '16px' }}>
                            {t('aftersales.ruo')} &nbsp;·&nbsp; <Link to="/quality" style={{ color: 'var(--text-primary)', textDecoration: 'underline', textUnderlineOffset: '2px' }}>Quality &amp; COA</Link>
                        </p>
                    </div>
                </div>
            </section>
        </>
    );
}
