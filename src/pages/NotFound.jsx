import React from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';

// #7: client-side 404 for in-app navigation. Direct access is handled by the
// edge middleware (real HTTP 404 via functions/_utils/not-found.js); this page
// is only reached when React Router is already running, where no HTTP status
// can be set — so it at least tells crawlers and users the address is wrong
// (noindex) instead of silently rendering the homepage.
export default function NotFound() {
    return (
        <>
            <Helmet>
                <title>Page not found | PEPMAKE</title>
                <meta name="robots" content="noindex, follow" />
                <meta property="og:title" content="Page not found | PEPMAKE" />
            </Helmet>

            <section className="page-hero">
                <div className="section-container">
                    <span className="page-eyebrow">PEPMAKE · 404</span>
                    <h1 className="page-title">Page not found</h1>
                    <p className="page-subtitle">
                        The address may have changed, or it was never a page on this site.
                    </p>
                    <p>
                        <Link to="/">Back to the homepage</Link>
                    </p>
                    <ul>
                        <li><Link to="/products">Peptide catalog</Link></li>
                        <li><Link to="/quality">Certificates of analysis</Link></li>
                        <li><Link to="/blog">Research library</Link></li>
                        <li><Link to="/faq">FAQ</Link></li>
                    </ul>
                </div>
            </section>
        </>
    );
}
