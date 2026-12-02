import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import CONTACT_CONFIG from '../config/contactConfig';
import { useI18n } from '../i18n';
import { localePath } from '../config/locales';

export default function Footer() {
    const { t, lang } = useI18n();
    const { pathname } = useLocation();
    const p = (path) => localePath(lang, path);
    const hidePartnerLink = pathname === '/checkout' || pathname.endsWith('/checkout');
    return (
        <footer className="footer">
            <div className="footer-container">
                {/* 4-Column B2B Corporate Enterprise Layout */}
                <div className="footer-grid">
                    {/* Col 1: Brand & Enterprise Quality Credentials */}
                    <div className="footer-col footer-col-brand">
                        <Link to={p('/')} className="logo" style={{ marginBottom: '16px', display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                            <svg className="logo-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <circle cx="6" cy="12" r="4" style={{ fill: 'var(--accent-color)' }} />
                                <line x1="9.5" y1="12" x2="14.5" y2="12" style={{ stroke: 'var(--accent-color)' }} strokeWidth="2" />
                                <circle cx="18" cy="12" r="3.5" style={{ fill: 'var(--accent-blue)' }} />
                            </svg>
                            <span className="logo-text" style={{ color: '#ffffff', fontSize: '1.3rem', fontWeight: 800 }}>PEPMAKE</span>
                        </Link>
                        <p className="footer-brand-desc">
                            {t('footer.brandDesc')}
                        </p>
                    </div>

                    {/* Col 2: Products & Custom Synthesis */}
                    <div className="footer-col">
                        <h3 className="footer-col-title">{t('nav.products')} &amp; {t('nav.customization')}</h3>
                        <ul className="footer-nav-list">
                            <li><Link to={p('/products')} className="footer-nav-link">{t('category.breadcrumbProducts')}</Link></li>
                            <li><Link to={p('/custom')} className="footer-nav-link">{t('custom.h1')}</Link></li>
                            <li><Link to={p('/custom#bulk-procurement')} className="footer-nav-link">{t('footer.bulk')}</Link></li>
                        </ul>
                    </div>

                    {/* Col 3: Research & Partner Portal */}
                    <div className="footer-col">
                        <h3 className="footer-col-title">{t('footer.explore')}</h3>
                        <ul className="footer-nav-list">
                            <li><Link to={p('/blog')} className="footer-nav-link">{t('footer.blog')}</Link></li>
                            <li><Link to={p('/feedback')} className="footer-nav-link">{t('nav.blog')}</Link></li>
                            {!hidePartnerLink && <li><Link to={p('/partner')} className="footer-nav-link">{t('footer.partner')}</Link></li>}
                            <li><Link to={p('/about')} className="footer-nav-link">{t('footer.about')}</Link></li>
                            <li><Link to={p('/faq')} className="footer-nav-link">{t('nav.faq')}</Link></li>
                            <li><Link to={p('/shipping')} className="footer-nav-link">{t('footer.shipping')}</Link></li>
                            <li><Link to={p('/after-sales')} className="footer-nav-link">{t('aftersales.h1')}</Link></li>
                        </ul>
                    </div>

                    {/* Col 4: Support & Contact */}
                    <div className="footer-col">
                        <h3 className="footer-col-title">{t('nav.contact')}</h3>
                        <ul className="footer-nav-list">
                            <li><a href={`mailto:${CONTACT_CONFIG.email.support}`} className="footer-nav-link highlight-link">📧 {CONTACT_CONFIG.email.support}</a></li>
                            <li><a href={CONTACT_CONFIG.whatsapp.getChatUrl()} target="_blank" rel="noopener noreferrer" className="footer-nav-link">💬 WhatsApp ({CONTACT_CONFIG.whatsapp.displayNumber})</a></li>
                            <li><Link to={p('/contact')} className="footer-nav-link">{t('common.contactUs')}</Link></li>
                        </ul>
                    </div>
                </div>
            </div>

            {/* Bottom Bar */}
            <div className="footer-bottom">
                <div className="footer-bottom-container">
                    <p className="copyright">&copy; 2026 YiTai Global Technology Co., Ltd. {t('footer.ruo')}</p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div className="footer-legal">
                            <Link to={p('/privacy')} className="legal-link">{t('footer.privacy')}</Link>
                            <Link to={p('/terms')} className="legal-link">{t('footer.terms')}</Link>
                            <Link to={p('/terms')} className="legal-link ruo-flag">{t('footer.ruoLink')}</Link>
                        </div>
                        <div className="footer-social" aria-label="Social media">
                            {[
                                { name: 'Facebook', href: CONTACT_CONFIG.social.facebook, vb: '0 0 320 512', d: 'M279.14 288l14.22-92.66h-88.91v-60.13c0-25.35 12.42-50.06 52.24-50.06h40.42V6.26S260.43 0 225.36 0c-73.22 0-121.08 44.38-121.08 124.72v70.62H22.89V288h81.39v224h100.17V288z' },
                                { name: 'Instagram', href: CONTACT_CONFIG.social.instagram, vb: '0 0 448 512', d: 'M224.1 141c-63.6 0-114.9 51.3-114.9 114.9s51.3 114.9 114.9 114.9 114.9-51.3 114.9-114.9S287.7 141 224.1 141zm0 189.6c-41.1 0-74.7-33.5-74.7-74.7s33.5-74.7 74.7-74.7 74.7 33.5 74.7 74.7-33.5 74.7-74.7 74.7zm146.4-194.3c0 14.9-12 26.8-26.8 26.8-14.9 0-26.8-12-26.8-26.8s12-26.8 26.8-26.8 26.8 12 26.8 26.8zm76.1 27.2c-1.7-35.9-9.9-67.7-36.2-93.9-26.2-26.2-58-34.4-93.9-36.2-37-2.1-147.9-2.1-184.9 0-35.8 1.7-67.6 9.9-93.9 36.1s-34.4 58-36.2 93.9c-2.1 37-2.1 147.9 0 184.9 1.7 35.9 9.9 67.7 36.2 93.9s58 34.4 93.9 36.2c37 2.1 147.9 2.1 184.9 0 35.9-1.7 67.7-9.9 93.9-36.2 26.2-26.2 34.4-58 36.2-93.9 2.1-37 2.1-147.8 0-184.8zM398.8 388c-7.8 19.6-22.9 34.7-42.6 42.6-29.5 11.7-99.5 9-132.1 9s-102.7 2.6-132.1-9c-19.6-7.8-34.7-22.9-42.6-42.6-11.7-29.5-9-99.5-9-132.1s-2.6-102.7 9-132.1c7.8-19.6 22.9-34.7 42.6-42.6 29.5-11.7 99.5-9 132.1-9s102.7-2.6 132.1 9c19.6 7.8 34.7 22.9 42.6 42.6 11.7 29.5 9 99.5 9 132.1s2.7 102.7-9 132.1z' },
                                { name: 'TikTok', href: CONTACT_CONFIG.social.tiktok, vb: '0 0 448 512', d: 'M448 209.9a210.1 210.1 0 0 1-122.8-39.3v178.7A162.6 162.6 0 1 1 185 188.3v89.9a74.6 74.6 0 1 0 52.2 71.2V0h88a121.2 121.2 0 0 0 1.9 22.2 122.2 122.2 0 0 0 53.9 80.2 121.4 121.4 0 0 0 67 20.1z' },
                            ].map(s => (
                                <a key={s.name} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.name} title={s.name} className="footer-social-link">
                                    <svg viewBox={s.vb} width="16" height="16" aria-hidden="true"><path fill="currentColor" d={s.d} /></svg>
                                </a>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </footer>
    );
}
