import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useI18n } from '../i18n';
import { localePath } from '../config/locales';
import feedback from '../data/feedback';
import CustomerMap from '../components/CustomerMap';
import ProductionProcess from '../components/ProductionProcess';
import { pickFeedbackText } from '../lib/feedbackText';
import { productPhotoSources, money } from '../data/productDetails.js';

// Popular-card prices are quoted with cents (HOT-003); the rest of the site
// keeps whole-dollar card pricing, so this stays local to Home.
const money2 = (value) => (Number.isFinite(Number(value))
    ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value))
    : '—');
import '../styles/pages/home.css';

const featuredFeedback = feedback.filter(({ id }) => ['fb-br-20261126', 'fb-001', 'fb-003', 'fb-004'].includes(id));

const fallbackBatchImages = [
    '164824', '164825', '164819', '164823', '164821', '164820', '164822',
].map(id => `/r2/coa/tide/test-report-${id}.webp`);

const hotProductsData = [
    {
        id: 'bpc-157',
        slug: 'bpc-157',
        name: 'BPC-157 Research Kit',
        chemical: 'Pentadecapeptide',
        purity: '99.2%',
        image: '/r2/product/BPC.webp?v=2',
        specs: [
            { qty: '5mg/vial x 10 vials', price: 230.00 },
            { qty: '10mg/vial x 10 vials', price: 390.00 }
        ]
    },
    {
        id: 'retatrutide',
        slug: 'retatrutide',
        name: 'Retatrutide Triple Agonist',
        chemical: 'GIP/GLP-1/GCGR Co-Agonist',
        purity: '99.7%',
        image: '/r2/product/RT.webp?v=2',
        specs: [
            { qty: '10mg/vial x 10 vials', price: 880.00 },
            { qty: '20mg/vial x 10 vials', price: 1560.00 }
        ]
    },
    {
        id: 'semaglutide',
        slug: 'semaglutide',
        name: 'Semaglutide GLP-1 Kit',
        chemical: 'GLP-1 Receptor Agonist',
        purity: '99.5%',
        image: '/r2/product/SM.webp?v=2',
        specs: [
            { qty: '5mg/vial x 10 vials', price: 340.00 },
            { qty: '10mg/vial x 10 vials', price: 590.00 }
        ]
    },
    {
        id: 'tirzepatide',
        slug: 'tirzepatide',
        name: 'Tirzepatide',
        chemical: 'GIP/GLP-1 Receptor Agonist',
        purity: '>99.0%',
        image: '/r2/product/TR.webp?v=3',
        specs: [
            { qty: '5mg*10vials', price: 144 },
            { qty: '10mg*10vials', price: 198 }
        ]
    }
];

export default function Home({ addToCart, showToast, checkoutNow }) {
    const { t, lang } = useI18n();
    const localized = (path) => localePath(lang, path);
    // Feedback copy is plain English; legacy { en, es } rows still fall back cleanly.
    const pick = (field) => pickFeedbackText(field, lang);
    const [batchIndex, setBatchIndex] = useState(0);
    const [batchImages, setBatchImages] = useState(fallbackBatchImages);
    const [failedBatches, setFailedBatches] = useState(() => new Set());
    const markBatchFailed = (i) => setFailedBatches((prev) => {
        if (prev.has(i)) return prev;
        const next = new Set(prev);
        next.add(i);
        return next;
    });

    // Populate the COA preview carousel with real, live certificate images
    // from the manifest. Bundled local webps remain the offline fallback.
    useEffect(() => {
        let mounted = true;
        fetch('/api/coa-manifest')
            .then(res => res.json())
            .then(data => {
                if (!mounted || !data.success || !Array.isArray(data.coas)) return;
                const images = data.coas
                    .filter(c => c.lab === 'Janoshik' && c.source !== 'pdf' && c.url)
                    .slice(0, fallbackBatchImages.length)
                    .map(c => c.url);
                if (images.length > 0) setBatchImages(images);
            })
            .catch(() => {});
        return () => { mounted = false; };
    }, []);
    const [certificate, setCertificate] = useState(null);

    useEffect(() => {
        const controller = new AbortController();
        fetch('/api/coa-manifest', { signal: controller.signal })
            .then((response) => response.ok ? response.json() : null)
            .then((data) => {
                const first = data?.success && data.coas?.find(c => c.lab === 'Janoshik' && c.source !== 'pdf');
                if (first?.url?.startsWith('/r2/coa/')) setCertificate({ name: first.title || first.productName, id: first.id });
            })
            .catch(() => {});
        return () => controller.abort();
    }, []);
    const navigate = useNavigate();
    const heroCardRef = useRef(null);
    const heroRectRef = useRef(null);
    const [realProducts, setRealProducts] = useState(hotProductsData);
    const [hotSelectedSpecs, setHotSelectedSpecs] = useState({});

    useEffect(() => {
        fetch(`/api/products?locale=${lang}`)
            .then(res => res.json())
            .then(data => {
                if (data && data.success && Array.isArray(data.products) && data.products.length > 0) {
                    const fallback = hotProductsData.filter(product => !data.products.some(
                        item => item.id === product.id || item.slug === product.slug
                    ));
                    setRealProducts([...data.products, ...fallback].slice(0, 4));
                }
            })
            .catch(err => {
                console.warn("Failed to fetch real DB products for Home, using fallback:", err);
            });
    }, [lang]);

    const handleHeroMouseMove = (e) => {
        if (!heroCardRef.current) return;
        // Cache the rect on mouse-enter (set in the JSX onMouseEnter below) instead of
        // forcing a synchronous layout read on every mousemove (Lighthouse: forced reflow).
        let rect = heroRectRef.current;
        if (!rect) {
            rect = heroCardRef.current.getBoundingClientRect();
            heroRectRef.current = rect;
        }
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        const rotateX = (-y / rect.height) * 12;
        const rotateY = (x / rect.width) * 12;
        heroCardRef.current.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale(1.02)`;
        heroCardRef.current.style.transition = 'transform 0.1s ease-out';
    };

    const handleHeroMouseLeave = () => {
        if (!heroCardRef.current) return;
        heroRectRef.current = null;
        heroCardRef.current.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)';
        heroCardRef.current.style.transition = 'transform 0.5s ease-out';
    };

    const handleHotSpecChange = (prodId, index) => {
        setHotSelectedSpecs(prev => ({ ...prev, [prodId]: index }));
    };

    useEffect(() => {
        if (window.location.hash.includes('assurance')) {
            setTimeout(() => {
                const element = document.getElementById('assurance');
                if (element) {
                    element.scrollIntoView({ behavior: 'smooth' });
                }
            }, 100);
        }
    }, []);

    return (
        <>
            <Helmet>
                <title>{t('seo.homeTitle')}</title>
                <meta property="og:title" content={t('seo.homeTitle')} />
                <meta name="twitter:title" content={t('seo.homeTitle')} />
                {/* Meta description is intentionally separate from the on-page hero
                    subtitle: the hero line is short by design, the meta description
                    carries the buy-intent keywords (purity, HPLC, COA, top compounds). */}
                <meta name="description" content={t('seo.homeDesc')} />
                <meta property="og:description" content={t('seo.homeDesc')} />
                <meta name="twitter:description" content={t('seo.homeDesc')} />
            </Helmet>
            {/* Hero Section */}
            <section className="hero">
                <div className="hero-bg-shapes">
                    <div className="shape shape-1"></div>
                    <div className="shape shape-2"></div>
                </div>
                <div className="hero-container-wide">
                    <div className="hero-grid">
                        <div className="hero-content">
                            <span className="badge">RESEARCH-GRADE PEPTIDE SYNTHESIS</span>
                            <h1 className="hero-title">
                                {t('home.heroTitle1')}<br />
                                <span className="text-accent">{t('home.heroTitle2')}</span>
                            </h1>
                            <p className="hero-subtitle">
                                {t('home.heroSubtitle')}
                            </p>
                            <div className="hero-actions">
                                <Link to={localized("/products")} className="btn btn-primary">{t('home.heroCta1')}</Link>
                                <Link to={localized("/custom")} className="btn btn-secondary">{t('home.heroCta2')}</Link>
                                <Link to={localized("/quality#batch-certificates")} className="btn btn-secondary">{t('home.heroCoa')}</Link>
                            </div>
                            <div className="hero-features">
                                <div className="hero-feature-item">
                                    <span className="feature-num">99%+</span>
                                    <span className="feature-label">{t('home.heroFeat1')}</span>
                                </div>
                                <div className="hero-feature-item">
                                    <span className="feature-num">24h</span>
                                    <span className="feature-label">{t('home.heroFeat3')}</span>
                                </div>
                                <div className="hero-feature-item">
                                    <span className="feature-num">100%</span>
                                    <span className="feature-label">{t('home.heroFeat4')}</span>
                                </div>
                            </div>
                        </div>

                        {/* Right Column: Research Kit Photo + Static Spec Plate with 3D Tilt Effect */}
                        <div className="hero-visual">
                            <div 
                                ref={heroCardRef}
                                className="hero-3d-card"
                                onMouseEnter={() => { if (heroCardRef.current) heroRectRef.current = heroCardRef.current.getBoundingClientRect(); }}
                                onMouseMove={handleHeroMouseMove}
                                onMouseLeave={handleHeroMouseLeave}
                                style={{
                                    cursor: 'pointer',
                                    transformStyle: 'preserve-3d',
                                    transition: 'transform 0.5s ease-out'
                                }}
                            >
                                <picture>
                                    <source srcSet="/images/hero_pepmake_lab_kit.webp 600w, /images/hero_pepmake_lab_kit.webp 1200w" sizes="(max-width: 900px) 92vw, 600px" type="image/webp" />
                                    <img
                                        src="/images/hero_pepmake_lab_kit.webp"
                                        srcSet="/images/hero_pepmake_lab_kit.webp 600w, /images/hero_pepmake_lab_kit.webp 1200w"
                                        sizes="(max-width: 900px) 92vw, 600px"
                                        alt="Representative image of PEPMAKE research peptide kit packaging"
                                        className="hero-3d-img"
                                        width="600"
                                        height="600"
                                        fetchPriority="high"
                                        loading="eager"
                                        decoding="async"
                                    />
                                </picture>

                                {/* Static spec plate — one line, replaces the three floating badges */}
                                <div className="hero-spec-bar">
                                    <span>99.82% HPLC</span>
                                    <span className="spec-dot" aria-hidden="true"></span>
                                    <span>10 vials / kit</span>
                                    <span className="spec-dot" aria-hidden="true"></span>
                                    <span>&lt;0.05 EU/mg</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <section id="assurance" className="home-evidence">
                <div className="section-container home-evidence-grid">
                    <div>
                        <h2 className="section-title">{t('home.evidenceTitle')}</h2>
                        <p>{t('home.evidenceDesc')}</p>
                        {certificate && (
                            <div className="home-certificate">
                                <span>{t('home.certAvailable')}</span>
                                <strong>{certificate.name}</strong>
                                <Link to={localized(`/quality?report=${encodeURIComponent(certificate.id)}#batch-certificates`)}>View Janoshik report</Link>
                            </div>
                        )}
                        <div className="home-section-links">
                            <Link className="btn btn-primary" to={localized('/quality#batch-certificates')}>
                                {t('home.certBrowse')}
                            </Link>
                            <Link to={localized('/quality#production-process')} onClick={(event) => {
                                // The walkthrough now lives on this page; jump in place instead of leaving for COAs.
                                const target = document.getElementById('production-process');
                                if (target) {
                                    event.preventDefault();
                                    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                }
                            }}>
                                {t('home.certProcess')}
                            </Link>
                        </div>
                    </div>
                    <figure className="home-batch-preview">
                        {failedBatches.has(batchIndex) ? (
                            <img src="/images/placeholder.svg" loading="lazy" decoding="async"
                                alt={t('home.batchAlt')} />
                        ) : (
                            <a href={batchImages[batchIndex]} target="_blank" rel="noreferrer">
                                <img src={batchImages[batchIndex]} loading="lazy" decoding="async"
                                    alt={t('home.batchAlt')}
                                    onError={() => markBatchFailed(batchIndex)} />
                            </a>
                        )}
                        <figcaption>
                            <button type="button" aria-label={t('home.prevReport')}
                                onClick={() => setBatchIndex(index => (index + batchImages.length - 1) % batchImages.length)}>←</button>
                            <span aria-live="polite">{batchIndex + 1} / {batchImages.length}</span>
                            <button type="button" aria-label={t('home.nextReport')}
                                onClick={() => setBatchIndex(index => (index + 1) % batchImages.length)}>→</button>
                        </figcaption>
                    </figure>
                </div>
            </section>

            <section id="hot-peptides" className="hot-peptides-section">
                <div className="section-container">
                    <div className="hot-peptides-header" style={{ textAlign: 'center', maxWidth: '720px', margin: '0 auto 36px auto' }}>
                        <h2 className="section-title">{t('home.hotTitle')}</h2>
                        <p className="section-desc">{t('home.hotDesc')}</p>
                    </div>

                    {/* 4 Featured Hot Product Cards Grid (Real DB Products from /api/products) */}
                    <div className="products-grid compact-grid hot-peptides-grid">
                        {realProducts.map((prod) => {
                            const activeSpecIndex = hotSelectedSpecs[prod.id] || 0;
                            const activeSpec = (prod.specs && prod.specs[activeSpecIndex]) ? prod.specs[activeSpecIndex] : (prod.specs ? prod.specs[0] : { qty: '10vials', price: 0 });
                            const detailUrl = localized("/products/" + (prod.slug || prod.id));
                            const rawPhoto = productPhotoSources(prod, activeSpec);
                            const photo = rawPhoto.src ? {
                                ...rawPhoto,
                                src: rawPhoto.src.replace('/r2/product/catalog-', '/r2/product/'),
                                srcSet: rawPhoto.srcSet?.replaceAll('/r2/product/catalog-', '/r2/product/'),
                                full: rawPhoto.full?.replace('/r2/product/catalog-', '/r2/product/'),
                            } : rawPhoto;

                            return (
                                <div key={prod.id} className="product-card compact-card">
                                    <Link className="product-image-wrapper compact-image-wrapper" to={detailUrl}>
                                        <img
                                            src={photo.src || prod.image} srcSet={photo.srcSet} sizes="240px"
                                            alt={`${prod.name} ${prod.chemical}`}
                                            className="product-card-image"
                                            width="300"
                                            height="300"
                                            loading="lazy"
                                            decoding="async"
                                            onError={(e) => { e.currentTarget.src = '/images/placeholder.svg'; e.currentTarget.removeAttribute('srcset'); }}
                                        />
                                    </Link>
                                    <div className="compact-card-body">
                                        <div className="product-header">
                                            <span className="product-purity">{prod.purity}</span>
                                            <Link to={localized("/quality#batch-certificates")} className="coa-passed-badge">{t('home.viewCoas')}</Link>
                                        </div>
                                        <h3 className="product-name compact-title">
                                            <Link to={detailUrl}>{prod.name.replace(/[\u4e00-\u9fa5]/g, '').trim()}</Link>
                                        </h3>
                                        
                                        {/* Custom Spec Selector Dropdown */}
                                        <div className="product-actions-block compact-actions" style={{ marginTop: '10px' }}>
                                            <div className="spec-selector-wrapper" style={{ width: '100%' }}>
                                                <select
                                                    aria-label={`${prod.name} quantity`}
                                                    className="form-input spec-dropdown-select"
                                                    value={activeSpecIndex}
                                                    onChange={(e) => handleHotSpecChange(prod.id, Number(e.target.value))}
                                                    style={{ 
                                                        height: '38px', 
                                                        fontSize: '0.82rem', 
                                                        padding: '0 12px', 
                                                        borderRadius: '8px',
                                                        backgroundColor: 'var(--bg-primary)',
                                                        border: '1px solid var(--border-color)',
                                                        color: 'var(--text-primary)',
                                                        cursor: 'pointer',
                                                        fontWeight: 700,
                                                        width: '100%',
                                                        boxShadow: '0 2px 8px rgba(13, 148, 136, 0.08)',
                                                        outline: 'none',
                                                        transition: 'all 0.2s ease'
                                                    }}
                                                >
                                                    {prod.specs && prod.specs.map((spec, idx) => (
                                                        <option key={idx} value={idx}>
                                                            {spec.qty} — {money(spec.price)}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>

                                        {/* High-Hierarchy Enlarged Teal Price Display */}
                                        <div className="product-price-row compact-price" style={{ marginTop: 'auto', marginBottom: '10px', paddingTop: '8px', display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                                            <span className="price-label" style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{t('hot.price')}:</span>
                                            <span className="price-val" style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-heading)' }}>
                                                {money2(activeSpec.price)}
                                            </span>
                                            <small className="price-unit" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                                                / {activeSpec.qty && activeSpec.qty.split('x')[1] ? activeSpec.qty.split('x')[1].trim() : activeSpec.qty}
                                            </small>
                                        </div>
                                        
                                        <div className="product-footer compact-footer" style={{ display: 'flex', gap: '8px' }}>
                                            <button 
                                                type="button"
                                                className="btn btn-primary" 
                                                style={{ flex: 1, padding: '6px 10px', fontSize: '0.8rem', textDecoration: 'none', textAlign: 'center', cursor: 'pointer' }}
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    if (addToCart && activeSpec) addToCart(prod, activeSpec);
                                                    navigate(localized('/products'));
                                                }}
> {t('home.hotOrder')}</button>
                                            <Link to={detailUrl} className="btn btn-secondary"
                                                style={{ flex: 1, padding: '6px 10px', fontSize: '0.8rem', textDecoration: 'none', textAlign: 'center', cursor: 'pointer' }}>
                                                {t('home.hotDetails')}
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Bottom Center View All Peptides Action Button */}
                    <div className="hot-peptides-bottom-action">
                        <Link to={localized("/products")} className="btn btn-primary view-all-main-btn">
                            {t('home.hotViewAll')} &rarr;
                        </Link>
                    </div>
                </div>
            </section>

            {/* Visualized Process — the five-step synthesis walkthrough, shown right
                after the trending catalogue. */}
            <ProductionProcess />

            <section className="home-inquiry">
                <div className="section-container home-inquiry-row">
                    <div>
                        <h2>{t('home.heroCta2')}</h2>
                        <p>{t('home.inquiryDesc')}</p>
                    </div>
                    <div className="home-section-links">
                        <Link className="btn btn-primary" to={localized('/custom')}>{t('home.inquiryQuote')}</Link>
                        <Link to={localized('/contact?tab=partner')}>{t('home.inquiryPartner')}</Link>
                    </div>
                </div>
            </section>

            <CustomerMap lang={lang} />

            <section className="home-feedback" aria-labelledby="home-feedback-title">
                <div className="section-container">
                    <h2 id="home-feedback-title" className="section-title">{t('feedback.h1')}</h2>
                    <div className="home-feedback-grid">
                        {featuredFeedback.map((entry) => (
                            <article className="home-feedback-card" key={entry.id}>
                                <div>
                                    <h3>{pick(entry.heading)}</h3>
                                    {pick(entry.quote) && <blockquote>{pick(entry.quote)}</blockquote>}
                                    <p>{pick(entry.body)?.[0]}</p>
                                    {entry.gallery && (
                                        <Link to={localized('/feedback#' + entry.id)}>
                                            {t('feedback.readCase')}
                                        </Link>
                                    )}
                                </div>
                                <img
                                    src={'/images/feedback/' + entry.base + '-480.webp'}
                                    alt={pick(entry.alt)}
                                    width={entry.w}
                                    height={entry.h}
                                    loading="lazy"
                                    decoding="async"
                                />
                            </article>
                        ))}
                    </div>
                    <Link className="home-feedback-more" to={localized('/feedback')}>
                        {t('feedback.viewAll')} <span aria-hidden="true">→</span>
                    </Link>
                </div>
            </section>
        </>
    );
}
