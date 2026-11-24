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

            <section style={{ padding: '110px 16px 70px 16px', minHeight: '80vh', backgroundColor: 'var(--bg-primary)' }}>
                <div style={{ maxWidth: '900px', margin: '0 auto' }}>

                    {/* Header */}
                    <div style={{ textAlign: 'center', marginBottom: '44px' }}>
                        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent-color)', textTransform: 'uppercase', letterSpacing: '0.15em' }}>{t('aftersales.kicker')}</span>
                        <h1 style={{ fontSize: '2rem', fontWeight: 800, marginTop: '8px', color: 'var(--text-primary)' }}>{t('aftersales.h1')}</h1>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem', marginTop: '10px', maxWidth: '680px', marginLeft: 'auto', marginRight: 'auto', lineHeight: 1.7 }}>
                            {t('aftersales.intro')}
                        </p>
                    </div>

                    {/* Principle */}
                    <div style={{ padding: '24px', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', marginBottom: '36px' }}>
                        <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 8px 0' }}>{t('aftersales.principleHeading')}</h2>
                        <p style={{ fontSize: '0.94rem', color: 'var(--text-secondary)', lineHeight: 1.8, margin: 0 }}>{t('aftersales.principleBody')}</p>
                    </div>

                    {/* Compensation schedule */}
                    <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '14px' }}>{t('aftersales.tableHeading')}</h2>
                    <div style={{ overflowX: 'auto', marginBottom: '36px' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                            <thead>
                                <tr style={{ backgroundColor: 'var(--bg-secondary)' }}>
                                    <th style={{ textAlign: 'left', padding: '12px 14px', borderBottom: '1px solid var(--border-color)', color: 'var(--text-primary)', fontWeight: 700, width: '22%' }}>{t('aftersales.colItem')}</th>
                                    <th style={{ textAlign: 'left', padding: '12px 14px', borderBottom: '1px solid var(--border-color)', color: 'var(--text-primary)', fontWeight: 700, width: '30%' }}>{t('aftersales.colStandard')}</th>
                                    <th style={{ textAlign: 'left', padding: '12px 14px', borderBottom: '1px solid var(--border-color)', color: 'var(--text-primary)', fontWeight: 700 }}>{t('aftersales.colIfShort')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((row, idx) => (
                                    <tr key={idx} style={{ borderBottom: '1px solid var(--border-light)' }}>
                                        <td style={{ padding: '12px 14px', color: 'var(--text-primary)', fontWeight: 600, verticalAlign: 'top' }}>{row.item}</td>
                                        <td style={{ padding: '12px 14px', color: 'var(--text-secondary)', verticalAlign: 'top' }}>{row.std}</td>
                                        <td style={{ padding: '12px 14px', color: 'var(--text-secondary)', verticalAlign: 'top' }}>{row.rule}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Claim procedure */}
                    <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '14px' }}>{t('aftersales.stepsHeading')}</h2>
                    <ol style={{ lineHeight: '1.9', color: 'var(--text-secondary)', fontSize: '0.94rem', paddingLeft: '20px', marginBottom: '36px' }}>
                        <li>{t('aftersales.step1')}</li>
                        <li>{t('aftersales.step2')}</li>
                        <li>{t('aftersales.step3')}</li>
                        <li>{t('aftersales.step4')}</li>
                    </ol>

                    {/* Not covered */}
                    <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '14px' }}>{t('aftersales.notCoveredHeading')}</h2>
                    <ul style={{ lineHeight: '1.9', color: 'var(--text-secondary)', fontSize: '0.94rem', paddingLeft: '20px', marginBottom: '36px' }}>
                        <li>{t('aftersales.nc1')}</li>
                        <li>{t('aftersales.nc2')}</li>
                        <li>{t('aftersales.nc3')}</li>
                        <li>{t('aftersales.nc4')}</li>
                        <li>{t('aftersales.nc5')}</li>
                    </ul>

                    {/* Dispatch SLA */}
                    <div style={{ padding: '22px', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-secondary)', borderLeft: '3px solid var(--accent-color)', marginBottom: '36px' }}>
                        <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>{t('aftersales.slaHeading')}</h2>
                        <p style={{ fontSize: '0.94rem', color: 'var(--text-secondary)', lineHeight: 1.8, margin: 0 }}>{t('aftersales.slaBody')}</p>
                    </div>

                    {/* Contact */}
                    <div style={{ padding: '24px', border: '1px dashed var(--border-color)', borderRadius: 'var(--border-radius-md)', background: 'var(--bg-secondary)', textAlign: 'center' }}>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem', marginBottom: '12px' }}>
                            Claim open? Send the batch number and photos to your account manager.
                        </p>
                        <div style={{ display: 'inline-flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' }}>
                            <a href={CONTACT_CONFIG.whatsapp.getChatUrl('Hi PEPMAKE, I would like to open an after-sales claim.')}
                                target="_blank" rel="noopener noreferrer"
                                style={{ display: 'inline-block', padding: '10px 24px', background: '#25D366', color: '#ffffff', textDecoration: 'none', borderRadius: 'var(--border-radius-sm)', fontWeight: 700, fontSize: '0.9rem' }}>
                                💬 WhatsApp
                            </a>
                            <a href={`mailto:${CONTACT_CONFIG.email.support}`}
                                style={{ display: 'inline-block', padding: '10px 24px', background: 'var(--accent-color)', color: '#ffffff', textDecoration: 'none', borderRadius: 'var(--border-radius-sm)', fontWeight: 700, fontSize: '0.9rem' }}>
                                ✉️ Email support
                            </a>
                        </div>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '16px' }}>
                            {t('aftersales.ruo')} &nbsp;·&nbsp; <Link to="/quality" style={{ color: 'var(--accent-color)' }}>Quality &amp; COA</Link>
                        </p>
                    </div>

                </div>
            </section>
        </>
    );
}
