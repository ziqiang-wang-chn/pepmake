import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useI18n } from '../i18n';
import { stripLocale, localePath } from '../config/locales';
import { categoryName } from '../data/categoryMeta';
import { formatMoney } from '../data/productDetails.js';

export default function Header({ currentPath, cartCount = 0, onCartClick, theme, onThemeToggle }) {
    const { t, lang } = useI18n();
    const p = (path) => localePath(lang, path);
    const [isMobileOpen, setIsMobileOpen] = useState(false);
    const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);
    const navigate = useNavigate();
    const resourcesRef = useRef(null);

    const navPath = stripLocale(currentPath);
    const isProducts = navPath.startsWith('/products');
    const isCustom = navPath.startsWith('/custom');
    const isQuality = navPath.startsWith('/quality');
    const isBlog = navPath.startsWith('/blog');
    const isFeedback = navPath.startsWith('/feedback');
    const isFaq = navPath.startsWith('/faq');
    const isAbout = navPath.startsWith('/about');
    const isContact = navPath.startsWith('/contact');

    // 100% Dynamic & Asynchronous search directly against D1 Database API (/api/products?q=...)
    useEffect(() => {
        if (!isSearchModalOpen) return;

        setIsSearching(true);
        const timer = setTimeout(() => {
            const query = searchQuery.trim();
            // An empty box must not show a dozen unrelated best-sellers.
            if (!query) {
                setSearchResults([]);
                setIsSearching(false);
                return;
            }
            const url = `/api/products?q=${encodeURIComponent(query)}`;

            fetch(url)
                .then(res => res.json())
                .then(data => {
                    if (data && data.success && Array.isArray(data.products)) {
                        setSearchResults(data.products);
                    } else {
                        setSearchResults([]);
                    }
                    setIsSearching(false);
                })
                .catch(err => {
                    console.error("Dynamic Search API fetch error:", err);
                    setIsSearching(false);
                });
        }, 150);

        return () => clearTimeout(timer);
    }, [searchQuery, isSearchModalOpen]);

    const handleLinkClick = () => {
        resourcesRef.current?.removeAttribute("open");
        setIsMobileOpen(false);
    };

    const handleOpenSearchModal = () => {
        setIsMobileOpen(false);
        setIsSearchModalOpen(true);
    };

    const handleCloseSearchModal = () => {
        setIsSearchModalOpen(false);
        setSearchQuery('');
    };

    // Keyboard shortcut ESC to dismiss instant search modal
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && isSearchModalOpen) {
                handleCloseSearchModal();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isSearchModalOpen]);

    useEffect(() => {
        const closeOutside = (event) => {
            const resources = resourcesRef.current;
            if (resources?.open && !resources.contains(event.target)) resources.open = false;
        };
        const closeOnEscape = (event) => {
            const resources = resourcesRef.current;
            if (event.key === 'Escape' && resources?.open) {
                resources.open = false;
                resources.querySelector('summary').focus();
            }
        };
        document.addEventListener('pointerdown', closeOutside);
        document.addEventListener('keydown', closeOnEscape);
        return () => {
            document.removeEventListener('pointerdown', closeOutside);
            document.removeEventListener('keydown', closeOnEscape);
        };
    }, []);

    const resourceLinks = (
        <>
            <Link to={p('/blog')} className={`nav-link ${isBlog ? 'active' : ''}`} onClick={handleLinkClick}>{t('nav.research')}</Link>
            <Link to={p('/feedback')} className={`nav-link ${isFeedback ? 'active' : ''}`} onClick={handleLinkClick}>{t('nav.blog')}</Link>
            <Link to={p('/faq')} className={`nav-link ${isFaq ? 'active' : ''}`} onClick={handleLinkClick}>{t('nav.faq')}</Link>
        </>
    );
    const contactLink = (
        <Link to={p('/contact')} className={`nav-link ${isContact ? 'active' : ''}`} onClick={handleLinkClick}>{t('nav.contact')}</Link>
    );
    const themeButton = (
        <button type="button" className="btn-theme-toggle" onClick={onThemeToggle} aria-label={t('common.theme')} style={{ minWidth: '44px', minHeight: '44px' }}>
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
    );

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
                    <Link to={p('/')} className="logo" onClick={handleLinkClick}>
                        <svg className="logo-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <circle cx="6" cy="12" r="4" className="logo-node" />
                            <line x1="9.5" y1="12" x2="14.5" y2="12" className="logo-bond" />
                            <circle cx="18" cy="12" r="3.5" className="logo-node-small" />
                            <path d="M 6 8 A 6 6 0 0 1 18 8" className="logo-curve" fill="none" />
                        </svg>
                        <span className="logo-text">PEPMAKE</span>
                    </Link>

                    {/* Drawer Navigation Menu sliding from right */}
                    <nav id="primary-navigation" className={`nav-menu ${isMobileOpen ? 'active' : ''}`}>
                        {/* Close button inside mobile drawer */}
                        <div className="drawer-close-row" style={{ display: 'none', justifyContent: 'flex-end', width: '100%', marginBottom: '20px' }}>
                            <button
                                type="button"
                                className="btn-drawer-close"
                                onClick={() => setIsMobileOpen(false)}
                                aria-label={t('common.close')}
                                style={{ background: 'none', border: 'none', fontSize: '2rem', color: 'var(--text-secondary)', cursor: 'pointer', padding: 0, minWidth: '44px', minHeight: '44px' }}
                            >
                                &times;
                            </button>
                        </div>
                        <Link to={p('/products')} className={`nav-link ${isProducts ? 'active' : ''}`} onClick={handleLinkClick}>{t('nav.products')}</Link>
                        <Link to={p('/custom')} className={`nav-link ${isCustom ? 'active' : ''}`} onClick={handleLinkClick}>{t('nav.customization')}</Link>
                        <Link to={p('/quality')} className={`nav-link ${isQuality ? 'active' : ''}`} onClick={handleLinkClick}>{t('nav.coas')}</Link>
                        <details className="header-resources" ref={resourcesRef}>
                            <summary className={`nav-link ${isBlog || isFeedback || isFaq ? 'active' : ''}`}>
                                {t('nav.resources')} <span aria-hidden="true">▾</span>
                            </summary>
                            <div className="header-resources-links">{resourceLinks}</div>
                        </details>
                        <Link to={p('/about')} className={`nav-link ${isAbout ? 'active' : ''}`} onClick={handleLinkClick}>{t('nav.about')}</Link>
                        <div className="header-drawer-tools">
                            {resourceLinks}
                            <Link to={p('/about')} className={`nav-link ${isAbout ? 'active' : ''}`} onClick={handleLinkClick}>{t('nav.about')}</Link>
                            {contactLink}
                            <div className="header-drawer-settings">
                                {themeButton}
                            </div>
                        </div>
                    </nav>

                    <div className="header-actions">
                        <div className="header-desktop-tools">{contactLink}</div>
                        {/* Quick Instant Search Button */}
                        <button 
                            type="button" 
                            className="btn-search-nav" 
                            onClick={handleOpenSearchModal} 
                            aria-label={t('search.open')}
                            title={t('search.openTitle')}
                            style={{ minWidth: '40px', minHeight: '40px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: 'none', color: 'var(--text-primary)', cursor: 'pointer', borderRadius: 'var(--border-radius-sm)', padding: '6px' }}
                        >
                            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="11" cy="11" r="8" />
                                <line x1="21" y1="21" x2="16.65" y2="16.65" />
                            </svg>
                        </button>

                        <div className="header-desktop-tools">{themeButton}</div>

                        {/* Cart Trigger Button */}
                        <button type="button" className="btn-cart-nav" onClick={onCartClick} aria-label={t('cart.open')} style={{ minWidth: '44px', minHeight: '44px' }}>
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
                            aria-label={t('common.menu')}
                            aria-expanded={isMobileOpen}
                            aria-controls="primary-navigation"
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

            {/* INSTANT SEARCH MODAL FLOATING POPUP */}
            {isSearchModalOpen && (
                <div 
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        width: '100vw',
                        height: '100vh',
                        backgroundColor: 'rgba(15, 23, 42, 0.75)',
                        backdropFilter: 'blur(6px)',
                        zIndex: 99999,
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'center',
                        paddingTop: '80px',
                        paddingLeft: '16px',
                        paddingRight: '16px',
                        boxSizing: 'border-box'
                    }}
                    onClick={handleCloseSearchModal}
                >
                    <div 
                        style={{
                            width: '100%',
                            maxWidth: '680px',
                            backgroundColor: 'var(--bg-primary)',
                            borderRadius: 'var(--border-radius-md)',
                            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.3)',
                            border: '1px solid var(--border-light)',
                            overflow: 'hidden',
                            animation: 'fadeInDown 0.25s ease'
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Search Input Bar */}
                        <div style={{ padding: '18px 20px', borderBottom: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <span style={{ fontSize: '1.2rem', color: 'var(--text-muted)' }}>🔍</span>
                            <input 
                                type="text"
                                autoFocus
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder={t('search.placeholder')}
                                style={{
                                    flex: 1,
                                    border: 'none',
                                    outline: 'none',
                                    fontSize: '1.05rem',
                                    fontWeight: 600,
                                    backgroundColor: 'transparent',
                                    color: 'var(--text-primary)'
                                }}
                            />
                            {searchQuery && (
                                <button 
                                    type="button" 
                                    onClick={() => setSearchQuery('')}
                                    style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.1rem' }}
                                >
                                    ✕
                                </button>
                            )}
                            <button 
                                type="button" 
                                onClick={handleCloseSearchModal}
                                style={{ padding: '4px 10px', fontSize: '0.8rem', borderRadius: '4px', border: '1px solid var(--border-light)', backgroundColor: 'var(--bg-secondary)', color: 'var(--text-muted)', cursor: 'pointer', fontWeight: 600 }}
                            >
                                ESC
                            </button>
                        </div>

                        {/* Search Results List */}
                        <div style={{ maxHeight: '420px', overflowY: 'auto', padding: '12px 16px' }}>
                            {isSearching ? (
                                <div style={{ padding: '36px 20px', textAlign: 'center', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
                                    <span>⏳ {t('search.searching')}</span>
                                </div>
                            ) : searchResults.length === 0 ? (
                                <div style={{ padding: '36px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                                    {t('search.noResults', { query: searchQuery })}
                                </div>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                    {searchResults.map(item => {
                                        const displayPrice = item.specs && item.specs[0] ? formatMoney(item.specs[0].price) : formatMoney(item.price || 98);

                                        return (
                                            <div 
                                                key={item.id}
                                                onClick={() => {
                                                    handleCloseSearchModal();
                                                    navigate(p(`/products/${item.slug || item.id}`));
                                                }}
                                                style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '14px',
                                                    padding: '12px 14px',
                                                    borderRadius: 'var(--border-radius-sm)',
                                                    border: '1px solid var(--border-light)',
                                                    backgroundColor: 'var(--bg-secondary)',
                                                    cursor: 'pointer',
                                                    transition: 'all 0.2s ease'
                                                }}
                                                onMouseEnter={(e) => {
                                                    e.currentTarget.style.borderColor = 'var(--border-color)';
                                                    e.currentTarget.style.backgroundColor = 'var(--bg-primary)';
                                                }}
                                                onMouseLeave={(e) => {
                                                    e.currentTarget.style.borderColor = 'var(--border-light)';
                                                    e.currentTarget.style.backgroundColor = 'var(--bg-secondary)';
                                                }}
                                            >
                                                <div style={{ width: '48px', height: '48px', borderRadius: '6px', overflow: 'hidden', flexShrink: 0, backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-light)' }}>
                                                    <img src={item.image || `/r2/product/${item.id}.webp?v=2`} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                </div>

                                                <div style={{ flex: 1 }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px', flexWrap: 'wrap' }}>
                                                        <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>{item.name}</h4>
                                                        {item.abbreviation && (
                                                            <span style={{ fontSize: '0.72rem', backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-secondary)', padding: '1px 6px', borderRadius: '4px', fontWeight: 700 }}>
                                                                {item.abbreviation}
                                                            </span>
                                                        )}
                                                        <span style={{ fontSize: '0.7rem', backgroundColor: 'var(--text-primary)', color: '#fff', padding: '1px 6px', borderRadius: '10px', fontWeight: 600 }}>{t('common.inStock')}</span>
                                                    </div>
                                                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', gap: '10px' }}>
                                                        <span>{t('products.categoryLabel')}: {categoryName(lang, item.category)}</span>
                                                        <span>{t('products.purity')}: {item.purity || '>99.0%'}</span>
                                                    </div>
                                                </div>

                                                <div style={{ textAlign: 'right' }}>
                                                    <span style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-primary)', display: 'block' }}>{displayPrice}</span>
                                                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>{t('search.viewDetails')} &rarr;</span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Search Footer */}
                        <div style={{ padding: '10px 20px', backgroundColor: 'var(--bg-secondary)', borderTop: '1px solid var(--border-light)', fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span>{t('search.showing', { count: searchResults.length })}</span>
                            <button 
                                type="button"
                                className="header-search-catalog"
                                onClick={() => {
                                    handleCloseSearchModal();
                                    navigate(p('/products'));
                                }} 
                                style={{ background: 'none', border: 'none', color: 'var(--text-primary)', fontWeight: 700, textDecoration: 'none', cursor: 'pointer', padding: 0, fontSize: '0.78rem' }}
                            >
                                {t('search.viewCatalog')} &rarr;
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
