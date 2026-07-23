import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

export default function Header({ currentPath, cartCount = 0, onCartClick, theme, onThemeToggle }) {
    const [isMobileOpen, setIsMobileOpen] = useState(false);
    const navigate = useNavigate();

    const isProducts = currentPath.startsWith('/products');
    const isCustom = currentPath.startsWith('/custom');
    const isQuality = currentPath.startsWith('/quality');
    const isBlog = currentPath.startsWith('/blog');
    const isFaq = currentPath.startsWith('/faq');
    const isContact = currentPath.startsWith('/contact');

    const handleLinkClick = () => {
        setIsMobileOpen(false);
    };

    const handleSearchClick = () => {
        setIsMobileOpen(false);
        navigate('/products');
        setTimeout(() => {
            const searchInput = document.querySelector('.unified-search-input');
            if (searchInput) searchInput.focus();
        }, 150);
    };

    return (
        <>
            <header className="header">
                {/* Backdrop overlay inside header to share stacking context */}
                {isMobileOpen && (
                    <div
                        className="mobile-menu-backdrop"
                        onClick={() => setIsMobileOpen(false)}
                    />
                )}
                <div className="header-container">
                    <Link to="/" className="logo" onClick={handleLinkClick}>
                        <svg className="logo-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <circle cx="6" cy="12" r="4" className="logo-node" />
                            <line x1="9.5" y1="12" x2="14.5" y2="12" className="logo-bond" />
                            <circle cx="18" cy="12" r="3.5" className="logo-node-small" />
                            <path d="M 6 8 A 6 6 0 0 1 18 8" className="logo-curve" fill="none" />
                        </svg>
                        <span className="logo-text">PEPMAKE</span>
                    </Link>

                    {/* Drawer Navigation Menu sliding from right */}
                    <nav className={`nav-menu ${isMobileOpen ? 'active' : ''}`}>
                        {/* Close button inside mobile drawer */}
                        <div className="drawer-close-row" style={{ display: 'none', justifyContent: 'flex-end', width: '100%', marginBottom: '20px' }}>
                            <button
                                type="button"
                                className="btn-drawer-close"
                                onClick={() => setIsMobileOpen(false)}
                                aria-label="Close navigation menu"
                                style={{ background: 'none', border: 'none', fontSize: '2rem', color: 'var(--text-secondary)', cursor: 'pointer', padding: 0, minWidth: '44px', minHeight: '44px' }}
                            >
                                &times;
                            </button>
                        </div>
                        <Link to="/products" className={`nav-link ${isProducts ? 'active' : ''}`} onClick={handleLinkClick}>Products</Link>
                        <Link to="/custom" className={`nav-link ${isCustom ? 'active' : ''}`} onClick={handleLinkClick}>Customization</Link>
                        <Link to="/quality" className={`nav-link ${isQuality ? 'active' : ''}`} onClick={handleLinkClick}>COAs</Link>
                        <Link to="/blog" className={`nav-link ${isBlog ? 'active' : ''}`} onClick={handleLinkClick}>Research</Link>
                        <Link to="/faq" className={`nav-link ${isFaq ? 'active' : ''}`} onClick={handleLinkClick}>FAQ</Link>
                        <Link to="/contact" className={`nav-link ${isContact ? 'active' : ''}`} onClick={handleLinkClick}>Contact</Link>
                    </nav>

                    <div className="header-actions">
                        {/* Quick Search Button */}
                        <button 
                            type="button" 
                            className="btn-search-nav" 
                            onClick={handleSearchClick} 
                            aria-label="Search Peptides"
                            title="Quick Search Peptides"
                            style={{ minWidth: '40px', minHeight: '40px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: 'none', color: 'var(--text-primary)', cursor: 'pointer', borderRadius: 'var(--border-radius-sm)', padding: '6px' }}
                        >
                            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="11" cy="11" r="8" />
                                <line x1="21" y1="21" x2="16.65" y2="16.65" />
                            </svg>
                        </button>

                        {/* Theme Switcher Button */}
                        <button type="button" className="btn-theme-toggle" onClick={onThemeToggle} aria-label="Toggle Theme" style={{ minWidth: '44px', minHeight: '44px' }}>
                            {theme === 'dark' ? (
                                <svg className="theme-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <circle cx="12" cy="12" r="5" />
                                    <line x1="12" y1="1" x2="12" y2="3" />
                                    <line x1="12" y1="21" x2="12" y2="23" />
                                    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                                    <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                                    <line x1="1" y1="12" x2="3" y2="12" />
                                    <line x1="21" y1="12" x2="23" y2="12" />
                                    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                                    <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                                </svg>
                            ) : (
                                <svg className="theme-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                                </svg>
                            )}
                        </button>

                        {/* Cart Trigger Button */}
                        <button type="button" className="btn-cart-nav" onClick={onCartClick} aria-label="Open Cart" style={{ minWidth: '44px', minHeight: '44px' }}>
                            <svg className="cart-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="9" cy="21" r="1" />
                                <circle cx="20" cy="21" r="1" />
                                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                            </svg>
                            {cartCount > 0 && <span className="cart-badge-count">{cartCount}</span>}
                        </button>

                        {/* Mobile Hamburger Menu Toggle Button */}
                        <button
                            type="button"
                            className="btn-menu-toggle-mobile"
                            onClick={() => setIsMobileOpen(!isMobileOpen)}
                            aria-label="Toggle Navigation Menu"
                            style={{ minWidth: '44px', minHeight: '44px' }}
                        >
                            {isMobileOpen ? (
                                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2">
                                    <line x1="18" y1="6" x2="6" y2="18" />
                                    <line x1="6" y1="6" x2="18" y2="18" />
                                </svg>
                            ) : (
                                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2">
                                    <line x1="3" y1="12" x2="21" y2="12" />
                                    <line x1="3" y1="6" x2="21" y2="6" />
                                    <line x1="3" y1="18" x2="21" y2="18" />
                                </svg>
                            )}
                        </button>
                    </div>
                </div>
            </header>
        </>
    );
}
