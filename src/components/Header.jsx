import React from 'react';

export default function Header({ currentRoute }) {
    const isHome = currentRoute === '#/' || currentRoute === '';
    const isProducts = currentRoute.startsWith('#/products');
    const isCustom = currentRoute.startsWith('#/custom');

    return (
        <header className="header">
            <div className="header-container">
                <a href="#/" className="logo">
                    <svg className="logo-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="6" cy="12" r="4" className="logo-node" />
                        <line x1="9.5" y1="12" x2="14.5" y2="12" className="logo-bond" />
                        <circle cx="18" cy="12" r="3.5" className="logo-node-small" />
                        <path d="M 6 8 A 6 6 0 0 1 18 8" className="logo-curve" fill="none" />
                    </svg>
                    <span className="logo-text">PEPMAKE</span>
                </a>
                <nav className="nav-menu">
                    <a href="#/products" className={`nav-link ${isProducts ? 'active' : ''}`}>Your Products</a>
                    <a href="#/custom" className={`nav-link ${isCustom ? 'active' : ''}`}>Customization</a>
                    <a href={isHome ? "#assurance" : "#/#assurance"} className="nav-link">Quality Assurance</a>
                </nav>
            </div>
        </header>
    );
}
