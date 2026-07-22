import React from 'react';

export default function Footer() {
    
    return (
        <footer className="footer">
            <div className="footer-container">
                <div className="footer-brand">
                    <div className="logo">
                        <svg className="logo-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <circle cx="6" cy="12" r="4" fill="#0d9488" />
                            <line x1="9.5" y1="12" x2="14.5" y2="12" stroke="#0d9488" strokeWidth="2" />
                            <circle cx="18" cy="12" r="3.5" fill="#0ea5e9" />
                        </svg>
                        <span className="logo-text">PEPMAKE</span>
                    </div>
                    <p className="footer-copy-note">High-purity, high-stability premium peptides.</p>
                </div>
                
                <div className="footer-links">
                    <div className="footer-link-group">
                        <span className="footer-group-title">Links</span>
                        <a href="#/products" className="footer-link">Products</a>
                        <a href="#/custom" className="footer-link">Customization</a>
                        <a href="#/quality" className="footer-link">COAs</a>
                        <a href="#/blog" className="footer-link">Research Articles</a>
                        <a href="#/faq" className="footer-link">FAQ</a>
                    </div>
                    <div className="footer-link-group">
                        <span className="footer-group-title">Support & Contact</span>
                        <a href="#/contact" className="footer-link" style={{ fontWeight: '700', color: 'var(--accent-color)' }}>➔ Go to Support Center</a>
                        <a href="mailto:support@pepmake.com" className="footer-link">📧 support@pepmake.com</a>
                    </div>
                </div>
            </div>
            <div className="footer-bottom">
                <div className="footer-bottom-container">
                    <p className="copyright">&copy; 2026 PepMake. R&D use only. Reconstitute under professional guidance.</p>
                    <div className="footer-legal">
                        <a href="#/privacy" className="legal-link">Privacy Policy</a>
                        <a href="#/terms?tab=terms" className="legal-link">Terms of Service</a>
                        <a href="#/terms?tab=ruo" className="legal-link" style={{ color: '#ef4444' }}>RUO Disclaimer</a>
                    </div>
                </div>
            </div>
        </footer>
    );
}
