import React from 'react';
import { Link } from 'react-router-dom';
import CONTACT_CONFIG from '../config/contactConfig';

export default function Footer() {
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
                        <h4 className="footer-col-title">Products &amp; Synthesis</h4>
                        <ul className="footer-nav-list">
                            <li><Link to="/products" className="footer-nav-link">Research Peptide Catalog (120+)</Link></li>
                            <li><Link to="/custom" className="footer-nav-link">Custom Sequence Synthesis</Link></li>
                            <li><Link to="/products" className="footer-nav-link">Bulk &amp; Wholesale Procurement</Link></li>
                        </ul>
                    </div>

                    {/* Col 3: Research & Partner Portal */}
                    <div className="footer-col">
                        <h4 className="footer-col-title">Resources &amp; Network</h4>
                        <ul className="footer-nav-list">
                            <li><Link to="/blog" className="footer-nav-link">Research Articles &amp; Insights</Link></li>
                            <li><Link to="/affiliate" className="footer-nav-link">Partner Portal &amp; Affiliate</Link></li>
                            <li><Link to="/about" className="footer-nav-link">About PEPMAKE Laboratory</Link></li>
                            <li><Link to="/faq" className="footer-nav-link">Help Center &amp; FAQ</Link></li>
                        </ul>
                    </div>

                    {/* Col 4: Support & Contact */}
                    <div className="footer-col">
                        <h4 className="footer-col-title">Global Scientific Support</h4>
                        <ul className="footer-nav-list">
                            <li><a href={`mailto:${CONTACT_CONFIG.email.support}`} className="footer-nav-link highlight-link">📧 {CONTACT_CONFIG.email.support}</a></li>
                            <li><a href={CONTACT_CONFIG.whatsapp.getChatUrl()} target="_blank" rel="noopener noreferrer" className="footer-nav-link">💬 WhatsApp ({CONTACT_CONFIG.whatsapp.displayNumber})</a></li>
                            <li><Link to="/contact" className="footer-nav-link">Submit Custom Inquiry</Link></li>
                        </ul>
                    </div>
                </div>
            </div>

            {/* Bottom Bar */}
            <div className="footer-bottom">
                <div className="footer-bottom-container">
                    <p className="copyright">&copy; 2026 PEPMAKE Bio-Chemicals Inc. For Research Use Only (RUO). Not for human consumption.</p>
                    <div className="footer-legal">
                        <Link to="/privacy" className="legal-link">Privacy Policy</Link>
                        <Link to="/terms" className="legal-link">Terms of Service</Link>
                        <Link to="/terms" className="legal-link ruo-flag">RUO Disclaimer</Link>
                    </div>
                </div>
            </div>
        </footer>
    );
}
