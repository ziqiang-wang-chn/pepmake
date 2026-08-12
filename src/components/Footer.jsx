import React from 'react';
import { Link } from 'react-router-dom';
import CONTACT_CONFIG from '../config/contactConfig';
import { useI18n } from '../i18n';

export default function Footer() {
    const { t } = useI18n();
    return (
        <footer className="footer">
            <div className="footer-container">
                {/* 4-Column B2B Corporate Enterprise Layout */}
                <div className="footer-grid">
                    {/* Col 1: Brand & Enterprise Quality Credentials */}
                    <div className="footer-col footer-col-brand">
                        <Link to="/" className="logo" style={{ marginBottom: '16px', display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                            <svg className="logo-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <circle cx="6" cy="12" r="4" fill="#0d9488" />
                                <line x1="9.5" y1="12" x2="14.5" y2="12" stroke="#0d9488" strokeWidth="2" />
                                <circle cx="18" cy="12" r="3.5" fill="#0ea5e9" />
                            </svg>
                            <span className="logo-text" style={{ color: '#ffffff', fontSize: '1.3rem', fontWeight: 800 }}>PEPMAKE</span>
                        </Link>
                        <p className="footer-brand-desc">
                            Automated Fmoc SPPS custom peptide synthesis &amp; batch-certified analytical release. Serving bio-pharmaceutical institutions &amp; researchers worldwide.
                        </p>
                    </div>

                    {/* Col 2: Products & Custom Synthesis */}
                    <div className="footer-col">
                        <h4 className="footer-col-title">{t('nav.products')} &amp; {t('nav.customization')}</h4>
                        <ul className="footer-nav-list">
                            <li><Link to="/products" className="footer-nav-link">{t('category.breadcrumbProducts')}</Link></li>
                            <li><Link to="/custom" className="footer-nav-link">{t('custom.h1')}</Link></li>
                            <li><Link to="/custom" className="footer-nav-link">{t('footer.bulk')}</Link></li>
                        </ul>
                    </div>

                    {/* Col 3: Research & Partner Portal */}
                    <div className="footer-col">
                        <h4 className="footer-col-title">{t('footer.explore')}</h4>
                        <ul className="footer-nav-list">
                            <li><Link to="/blog" className="footer-nav-link">{t('footer.blog')}</Link></li>
                            <li><Link to="/partner" className="footer-nav-link">{t('footer.partner')}</Link></li>
                            <li><Link to="/about" className="footer-nav-link">{t('footer.about')}</Link></li>
                            <li><Link to="/faq" className="footer-nav-link">{t('nav.faq')}</Link></li>
                            <li><Link to="/shipping" className="footer-nav-link">Shipping Policy</Link></li>
                        </ul>
                    </div>

                    {/* Col 4: Support & Contact */}
                    <div className="footer-col">
                        <h4 className="footer-col-title">{t('nav.contact')}</h4>
                        <ul className="footer-nav-list">
                            <li><a href={`mailto:${CONTACT_CONFIG.email.support}`} className="footer-nav-link highlight-link">📧 {CONTACT_CONFIG.email.support}</a></li>
                            <li><a href={CONTACT_CONFIG.whatsapp.getChatUrl()} target="_blank" rel="noopener noreferrer" className="footer-nav-link">💬 WhatsApp ({CONTACT_CONFIG.whatsapp.displayNumber})</a></li>
                            <li><Link to="/contact" className="footer-nav-link">{t('common.contactUs')}</Link></li>
                        </ul>
                    </div>
                </div>
            </div>

            {/* Bottom Bar */}
            <div className="footer-bottom">
                <div className="footer-bottom-container">
                    <p className="copyright">&copy; 2026 PEPMAKE Bio-Chemicals Inc. {t('footer.ruo')}</p>
                    <div className="footer-legal">
                        <Link to="/privacy" className="legal-link">{t('footer.privacy')}</Link>
                        <Link to="/terms" className="legal-link">{t('footer.terms')}</Link>
                        <Link to="/terms" className="legal-link ruo-flag">RUO Disclaimer</Link>
                    </div>
                </div>
            </div>
        </footer>
    );
}
