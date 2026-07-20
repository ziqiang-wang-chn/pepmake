import React from 'react';

export default function Footer({ currentRoute }) {
    const isHome = currentRoute === '#/' || currentRoute === '';
    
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
                    <p className="footer-copy-note">Dedicated to delivering high-purity, high-stability premium peptides for you.</p>
                </div>
                
                <div className="footer-links">
                    <div className="footer-link-group">
                        <span className="footer-group-title">Your Channels</span>
                        <a href="#/products" className="footer-link">Your Products</a>
                        <a href="#/custom" className="footer-link">Customization</a>
                        <a href={isHome ? "#assurance" : "#/#assurance"} className="footer-link">Quality Assurance</a>
                    </div>
                    <div className="footer-link-group">
                        <span className="footer-group-title">Support</span>
                        <a href="mailto:support@pepmake.com" className="footer-link">support@pepmake.com</a>
                    </div>
                </div>
            </div>
            <div className="footer-bottom">
                <div className="footer-bottom-container">
                    <p className="copyright">&copy; 2026 PepMake. All your rights reserved. The peptide products shown on this site are primarily intended for project R&D and personal health preservation. Please use under professional guidance.</p>
                    <div className="footer-legal">
                        <a href="#" className="legal-link">Privacy Policy</a>
                        <a href="#" className="legal-link">Terms of Service</a>
                    </div>
                </div>
            </div>
        </footer>
    );
}
