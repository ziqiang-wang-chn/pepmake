import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import ShareLink from '../components/ShareLink';
import ProductResearchDetails from '../components/ProductResearchDetails';
import { SUPPORT_EMAIL } from '../config/contactConfig';
import '../styles/pages/products.css';
import { useI18n } from '../i18n';
import { localePath } from '../config/locales';
import { CATEGORY_SLUGS, categoryName } from '../data/categoryMeta';
import { getProductDetails, coaForPack, parseSpec, formatMoney, formatRate, productPhotoSources, productPackFaqs, specSheetFaqs, specSheetProperties } from '../data/productDetails';

export default function Products({ addToCart, checkoutNow, initialProducts }) {
    const { t, lang } = useI18n();
    const catalogPath = '/products';
    const [searchParams] = useSearchParams();
    const { hash } = useLocation();
    const { productId: productIdParam } = useParams();
    const [products, setProducts] = useState(() => initialProducts || []);
    const [loading, setLoading] = useState(!initialProducts);
    const [selectedSpecs, setSelectedSpecs] = useState({});
    const [reportResult, setReportResult] = useState(null);

    useEffect(() => {
        fetch('/api/products')
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    setProducts(data.products);
                } else {
                    console.error('Failed to load products:', data.error);
                }
                setLoading(false);
            })
            .catch(err => {
                console.error("Failed to load products data:", err);
                setLoading(false);
            });
    }, [lang]);

    const [searchTerm, setSearchTerm] = useState(searchParams.get('q') || searchParams.get('search') || '');
    const [lightboxImage, setLightboxImage] = useState(null);

    useEffect(() => {
        const query = searchParams.get('q') || searchParams.get('search');
        if (query !== null) {
            setSearchTerm(query);
        }
    }, [searchParams]);

    const productQuery = productIdParam || searchParams.get('detail') || searchParams.get('product') || searchParams.get('id');
    const productKey = productQuery?.toLowerCase();
    const activeProduct = productKey && products.find((p) =>
        [p.slug, p.id, p.name].some((value) => value?.toLowerCase() === productKey));
    const productDetails = getProductDetails(activeProduct?.id);
    const description = productDetails?.description || activeProduct?.desc;
    const isLabSupply = activeProduct?.category === 'lab-supplies';
    const seoTitle = activeProduct
        ? (() => {
            const base = productDetails?.seoTitle || `${activeProduct.name} | ${t(isLabSupply ? 'products.labSupply' : 'products.researchCatalog')}`;
            return /PEPMAKE/i.test(base) ? base : `${base} | PEPMAKE`;
        })()
        : null;
    const activeSpecIndex = selectedSpecs[activeProduct?.id] || 0;
    const activeSpec = activeProduct?.specs?.[activeSpecIndex];
    const detailPhoto = activeProduct ? productPhotoSources(activeProduct, activeSpec) : null;
    const detailImage = detailPhoto?.src;
    const pageUrl = activeProduct ? 'https://pepmake.com' + catalogPath + '/' + (activeProduct.slug || activeProduct.id) : null;
    const activeProductId = activeProduct?.id;
    const activeReportResult = reportResult?.productId === activeProductId ? reportResult : null;
    const backendReports = (activeReportResult?.records || []).filter(report =>
        !activeSpec?.catalogCode || report.specSku === activeSpec.catalogCode
    );
    const reportsLoading = Boolean(activeProductId && !activeReportResult);
    const reportsState = reportsLoading ? 'loading' : activeReportResult?.state === 'error'
        ? 'error' : backendReports.length ? 'ready' : 'empty';

    useEffect(() => {
        if (!activeProductId) {
            setReportResult(null);
            return;
        }
        const controller = new AbortController();
        const timeout = setTimeout(() => {
            setReportResult({ productId: activeProductId, state: 'error' });
            controller.abort();
        }, 7000);
        fetch(`/api/coa-manifest?product=${encodeURIComponent(activeProductId)}`, { signal: controller.signal })
            .then(res => {
                if (!res.ok) throw new Error('COA request failed');
                return res.json();
            })
            .then(data => {
                if (!data?.success || !Array.isArray(data.coas)) throw new Error('Invalid COA response');
                if (!controller.signal.aborted) setReportResult({ productId: activeProductId, state: data.coas.length ? 'ready' : 'empty', records: data.coas });
            })
            .catch(() => {
                if (!controller.signal.aborted) setReportResult({ productId: activeProductId, state: 'error' });
            })
            .finally(() => clearTimeout(timeout));
        return () => {
            clearTimeout(timeout);
            controller.abort();
        };
    }, [activeProductId]);

    useEffect(() => {
        setLightboxImage(null);
        if (productQuery) window.scrollTo({ top: 0, behavior: 'instant' });
    }, [productQuery]);

    useEffect(() => {
        if (!activeProduct || !hash) return;
        const frame = requestAnimationFrame(() => {
            document.getElementById(hash.slice(1))?.scrollIntoView();
        });
        return () => cancelAnimationFrame(frame);
    }, [activeProduct, hash]);

    const handleSpecChange = (productId, index) => {
        setSelectedSpecs((prev) => ({ ...prev, [productId]: index }));
    };

    const [visibleCount, setVisibleCount] = useState(12);
    const sentinelRef = useRef(null);

    // Fuzzy filtering for products based on search term
    const filteredProducts = products.filter(prod => {
        const query = searchTerm.toLowerCase().trim();
        if (!query) return true;
        return (
            (prod.name && prod.name.toLowerCase().includes(query)) ||
            (prod.abbreviation && prod.abbreviation.toLowerCase().includes(query)) ||
            (prod.chemical && prod.chemical.toLowerCase().includes(query)) ||
            (prod.tags && prod.tags.some(tag => tag.toLowerCase().includes(query)))
        );
    });

    // Reset visible count to 12 whenever search query changes
    useEffect(() => {
        setVisibleCount(12);
    }, [searchTerm]);

    // Infinite scroll observer: Automatically load 12 more products when user reaches near bottom
    useEffect(() => {
        if (loading) return;

        const observer = new IntersectionObserver((entries) => {
            const target = entries[0];
            if (target.isIntersecting) {
                setVisibleCount(prev => prev + 12);
            }
        }, {
            root: null,
            rootMargin: '250px',
            threshold: 0.1
        });

        const currentSentinel = sentinelRef.current;
        if (currentSentinel) {
            observer.observe(currentSentinel);
        }

        return () => {
            if (currentSentinel) {
                observer.unobserve(currentSentinel);
            }
        };
    }, [loading, filteredProducts.length, visibleCount]);

    if (loading) {
        return (
            <div style={{ paddingTop: '80px', paddingLeft: '24px', paddingRight: '24px', maxWidth: '1200px', margin: '0 auto' }}>
                <div style={{ marginBottom: '24px', height: '44px', width: '100%', display: 'flex', gap: '12px' }}>
                    <div className="skeleton-box" style={{ flex: 1, height: '44px', borderRadius: 'var(--border-radius-md)' }}></div>
                </div>
                <div style={{ marginBottom: '16px', height: '16px', width: '180px' }}>
                    <div className="skeleton-box" style={{ width: '100%', height: '100%' }}></div>
                </div>
                <div className="skeleton-products-grid">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="skeleton-product-card">
                            <div className="skeleton-box skeleton-product-image"></div>
                            <div className="skeleton-box skeleton-product-title"></div>
                            <div className="skeleton-box skeleton-product-subtitle"></div>
                            <div className="skeleton-box skeleton-product-price"></div>
                            <div className="skeleton-box skeleton-product-btn"></div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    const imagePreview = lightboxImage && createPortal(
                <div
                    style={{
                        position: 'fixed',
                        inset: 0,
                        zIndex: 99999,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '20px'
                    }}
                    onClick={() => setLightboxImage(null)}
                >
                    {/* Backdrop */}
                    <div style={{
                        position: 'absolute',
                        inset: 0,
                        backgroundColor: 'rgba(15, 23, 42, 0.85)',
                        backdropFilter: 'blur(8px)',
                        WebkitBackdropFilter: 'blur(8px)'
                    }} />
                    {/* Modal card */}
                    <div
                        style={{
                            position: 'relative',
                            maxWidth: 'min(92vw, 600px)',
                            maxHeight: '90vh',
                            backgroundColor: 'var(--bg-primary)',
                            borderRadius: 'var(--border-radius-lg)',
                            boxShadow: '0 24px 64px rgba(0,0,0,0.4)',
                            overflow: 'hidden',
                            display: 'flex',
                            flexDirection: 'column'
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Close button */}
                        <button
                            type="button"
                            onClick={() => setLightboxImage(null)}
                            aria-label="Close preview"
                            style={{
                                position: 'absolute',
                                top: '10px',
                                right: '10px',
                                zIndex: 2,
                                width: '36px',
                                height: '36px',
                                borderRadius: '50%',
                                border: 'none',
                                background: 'rgba(0,0,0,0.5)',
                                color: '#fff',
                                fontSize: '1.3rem',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                lineHeight: 1
                            }}
                        >
                            &times;
                        </button>
                        <img
                            src={lightboxImage}
                            alt="Product preview"
                            style={{
                                width: '100%',
                                height: 'auto',
                                maxHeight: '85vh',
                                objectFit: 'contain',
                                display: 'block'
                            }}
                        />
                    </div>
                </div>,
                document.body
            );

    const visibleProducts = filteredProducts.slice(0, visibleCount);

    if (activeProduct) {
        const activePack = parseSpec(activeSpec);
        const faqs = [...productPackFaqs(activeProduct, activeSpec), ...specSheetFaqs(activeProduct)];
        const pdfLinkLabel = t('products.archivedReport');
        const imageCaption = productDetails?.photoPack ? t('products.photoShows', { pack: productDetails.photoPack }) : t('products.representativePhoto', { name: activeProduct.name });
        const prices = activeProduct.specs.map((spec) => parseSpec(spec).price).filter((price) => Number.isFinite(price) && price > 0);
        // Availability mirrors the catalogue's real stock flag instead of assuming
        // everything is sellable; one sellable pack keeps the aggregate in stock.
        const availableSpecs = activeProduct.specs.filter((spec) => (spec.stockStatus || 'in_stock') !== 'out_of_stock');
        const priceValidUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
        const imageUrl = detailImage && new URL(detailImage, pageUrl).href;
        const specCoa = coaForPack(productDetails, activeSpec?.qty);
        const reportCount = backendReports.length;
        const batchDocsTitle = activeProduct.id === 'DS' ? 'DSIP COA & Lot Documentation' : t('products.batchDocs');
        const qaSubject = encodeURIComponent(`Lot documentation request for ${activeProduct.name} (${activeProduct.id})`);
        const qaBody = encodeURIComponent(`Hello PEPMAKE QA,\r\n\r\nPlease confirm the available documentation for this product.\r\n\r\nProduct: ${activeProduct.name} (${activeProduct.id})\r\nPack: ${activeSpec?.qty || '[enter pack]'}\r\nLot number, if known: [enter lot]\r\n`);

        return (
            <>
                <Helmet>
                    <title>{seoTitle}</title>
                    <link rel="canonical" href={pageUrl} />
                    <meta name="description" content={productDetails?.metaDescription || description} />
                    <meta property="og:title" content={seoTitle} />
                    <meta property="og:description" content={productDetails?.metaDescription || description} />
                    <meta property="og:url" content={pageUrl} />
                    <meta property="og:type" content="product" />
                    {imageUrl && <meta property="og:image" content={imageUrl} />}
                    <meta name="twitter:title" content={seoTitle} />
                    <meta name="twitter:description" content={productDetails?.metaDescription || description} />
                    {imageUrl && <meta name="twitter:image" content={imageUrl} />}
                    <script type="application/ld+json">
                        {JSON.stringify({
                            '@context': 'https://schema.org',
                            '@type': 'Product',
                            name: activeProduct.name,
                            description,
                            image: imageUrl || undefined,
                            sku: activeProduct.id,
                            category: activeProduct.category,
                            additionalProperty: specSheetProperties(activeProduct),
                            url: pageUrl,
                            brand: { '@type': 'Brand', name: 'PEPMAKE' },
                            offers: prices.length ? {
                                '@type': 'AggregateOffer',
                                price: Math.min(...prices),
                                lowPrice: Math.min(...prices),
                                highPrice: Math.max(...prices),
                                offerCount: prices.length,
                                priceCurrency: 'USD',
                                availability: availableSpecs.length
                                    ? 'https://schema.org/InStock'
                                    : 'https://schema.org/OutOfStock',
                                priceValidUntil: priceValidUntil,
                                itemCondition: 'https://schema.org/NewCondition',
                                url: pageUrl,
                                seller: { '@type': 'Organization', name: 'PEPMAKE', url: 'https://pepmake.com' },
                            } : undefined,
                        })}
                    </script>
                    <script type="application/ld+json">
                        {JSON.stringify({
                            '@context': 'https://schema.org',
                            '@type': 'BreadcrumbList',
                            itemListElement: [
                                { '@type': 'ListItem', position: 1, name: t('category.breadcrumbHome'), item: new URL(localePath(lang, '/'), pageUrl).href },
                                { '@type': 'ListItem', position: 2, name: t('category.breadcrumbProducts'), item: new URL(catalogPath, pageUrl).href },
                                { '@type': 'ListItem', position: 3, name: activeProduct.name, item: pageUrl },
                            ],
                        })}
                    </script>
                    <script type="application/ld+json">
                        {JSON.stringify({
                            '@context': 'https://schema.org',
                            '@type': 'FAQPage',
                            mainEntity: faqs.map(({ q, a }) => ({
                                '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a },
                            })),
                        })}
                    </script>
                </Helmet>
                <section className="product-detail-section">
                    <div className="section-container">
                        <Link to={catalogPath} className="btn btn-secondary btn-back">← {t('products.backToCatalog')}</Link>

                        <div className="detail-layout">
                            <div className="detail-content-box">
                                {activeProduct.purity && activeProduct.category !== 'lab-supplies' && (
                                    <div className="detail-header-meta"><span className="product-purity">{t('products.catalogPurity', { purity: activeProduct.purity })}</span></div>
                                )}
                                <h1 className="detail-product-title">{activeProduct.name}</h1>
                                {activeSpec && (
                                    <fieldset className="detail-pack-picker">
                                        <legend>{t('products.selectPack')}</legend>
                                        {activeProduct.specs.length > 1 && (
                                            <select className="detail-pack-select" value={activeSpecIndex}
                                                aria-label={t('products.selectPack')}
                                                onChange={event => handleSpecChange(activeProduct.id, Number(event.target.value))}>
                                                {activeProduct.specs.map((spec, index) => {
                                                    const { price } = parseSpec(spec);
                                                    return <option key={spec.specId || index} value={index}>{spec.qty} — {price > 0 ? formatMoney(price) : t('products.requestPricing')}</option>;
                                                })}
                                            </select>
                                        )}
                                        {activeProduct.specs.map((spec, index) => {
                                            const pack = parseSpec(spec);
                                            const hasPrice = Number.isFinite(pack.price) && pack.price > 0;
                                            const row = (
                                                <>
                                                    <span>{spec.qty}</span>
                                                    <strong className="detail-pack-price">
                                                        {hasPrice ? formatMoney(pack.price) : t('products.requestPricing')}
                                                        {hasPrice && <small>{t('products.perBox')}</small>}
                                                    </strong>
                                                </>
                                            );

                                            return activeProduct.specs.length === 1
                                                ? <div key={index} className="detail-pack-row">{row}</div>
                                                : (
                                                    <label key={spec.specId || index} className="detail-pack-row">
                                                        <input
                                                            type="radio"
                                                            name="detail-pack"
                                                            checked={index === activeSpecIndex}
                                                            onChange={() => handleSpecChange(activeProduct.id, index)}
                                                        />
                                                        {row}
                                                    </label>
                                                );
                                        })}
                                        {activePack.perVial != null && (
                                            <p className="detail-pack-unit-price">{formatRate(activePack.perVial)} / {t('products.perVial')}{activePack.perUnit != null && ` · ${formatRate(activePack.perUnit, activePack.unit === 'IU' ? 4 : 2)} / ${activePack.unit}`}</p>
                                        )}
                                    </fieldset>
                                )}

                                {/* Requirement 3: RUO Compliance Disclaimer Card */}
                                <div style={{ padding: '10px 14px', backgroundColor: 'rgba(239, 68, 68, 0.06)', borderRadius: 'var(--border-radius-sm)', border: '1px solid rgba(239, 68, 68, 0.2)', marginBottom: '20px', fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <span><strong>{t('products.ruoNotice')}</strong></span>
                                </div>

                                {activeSpec && Number.isFinite(activePack.price) && activePack.price > 0 && (
                                <div className="detail-action-buttons" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', width: '100%', marginTop: '16px' }}>
                                    <button 
                                        type="button" 
                                        className="btn btn-primary"
                                        style={{ 
                                            width: '100%',
                                            minHeight: '44px',
                                            padding: '0 12px',
                                            fontSize: '0.88rem', 
                                            fontWeight: 700, 
                                            borderRadius: 'var(--border-radius-sm)', 
                                            boxShadow: 'var(--shadow-sm)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            textAlign: 'center',
                                            boxSizing: 'border-box',
                                            margin: 0
                                        }}
                                        onClick={() => addToCart(activeProduct, activeSpec)}
                                    >
                                        {t('products.addToCart')}
                                    </button>
                                    <button 
                                        type="button" 
                                        className="btn btn-secondary"
                                        style={{ 
                                            width: '100%',
                                            minHeight: '44px',
                                            padding: '0 12px',
                                            fontSize: '0.88rem', 
                                            fontWeight: 700, 
                                            borderRadius: 'var(--border-radius-sm)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            textAlign: 'center',
                                            boxSizing: 'border-box',
                                            margin: 0
                                        }}
                                        onClick={() => checkoutNow(activeProduct, activeSpec)}
                                    >
                                        {t('products.buyNow')}
                                    </button>
                                </div>
                                )}
                                <p className="detail-full-description">{description}</p>
                                <ShareLink url={pageUrl} />
                            </div>
                            <div className="detail-image-box" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                                {detailImage ? (
                                    <figure className="detail-product-photo">
                                        <button type="button" className="detail-photo-preview" onClick={() => setLightboxImage(detailPhoto.full)} aria-label={t('products.enlargePhoto', { name: activeProduct.name })}>
                                            <img src={detailImage} srcSet={detailPhoto.srcSet} sizes="(max-width: 480px) calc(100vw - 80px), 400px" alt={t('products.packagingAlt', { name: activeProduct.name })} className="detail-main-image" fetchPriority="high" width="1200" height="1200" onError={(e) => { e.currentTarget.src = '/images/placeholder.svg'; e.currentTarget.removeAttribute('srcset'); }} />
                                        </button>
                                        <figcaption>{imageCaption}</figcaption>
                                    </figure>
                                ) : (
                                    <p className="detail-photo-unavailable">{t('products.noPhoto')}</p>
                                )}
                                <div id="batch-documentation" className="detail-batch-documentation" data-reports-state={reportsState}>
                                    <h2>{batchDocsTitle}</h2>
                                    {reportsLoading ? (
                                        <p>Loading reports…</p>
                                    ) : reportCount > 0 ? (
                                        <p className="detail-coa-summary">
                                            {reportCount} certificate{reportCount === 1 ? '' : 's'} available in the{' '}
                                            <a href="#product-coa-reports">COA &amp; Laboratory Reports</a> section below.
                                        </p>
                                    ) : specCoa && (
                                        <p>
                                            <a href={specCoa.url} target="_blank" rel="noopener noreferrer">{pdfLinkLabel}</a>
                                            {specCoa.lot ? ' · ' + t('products.testedLot', { lot: specCoa.lot }) : ' · ' + t('products.lotUnavailable')}
                                        </p>
                                    )}
                                    <p>{t('products.askQa')}</p>
                                    <a className="btn btn-secondary btn-sm" href={`mailto:${SUPPORT_EMAIL}?subject=${qaSubject}&body=${qaBody}`}>{t('products.emailQa')}</a>
                                </div>
                            </div>

                        </div>
                    </div>
                </section>

                <ProductResearchDetails
                    product={activeProduct}
                    products={products}
                    selectedSpecIndex={activeSpecIndex}
                    backendReports={backendReports}
                    reportsLoading={reportsLoading}
                />

                {imagePreview}
            </>
        );
    }

    if (productQuery) {
        return (
            <section className="section-container product-detail-section">
                <Helmet><title>Product unavailable | PEPMAKE</title><meta name="robots" content="noindex" /></Helmet>
                <h1>{t('products.unavailableTitle')}</h1>
                <Link to={catalogPath}>{t('products.backToCatalog')}</Link>
            </section>
        );
    }

    return (
        <>
            <Helmet>
                <title>{t('products.catalogTitle')}</title>
                <meta name="description" content={(() => {
                    const full = t('products.catalogDesc');
                    return full.length <= 158 ? full : full.slice(0, 155).replace(/[\s,;:.–-]\S*$/, '') + '…';
                })()} />
                <script type="application/ld+json">
                    {JSON.stringify({
                        "@context": "https://schema.org",
                        "@type": "ItemList",
                        "name": t('products.catalogH1'),
                        "url": "https://pepmake.com/products",
                        "numberOfItems": filteredProducts.length,
                        "itemListElement": filteredProducts.slice(0, 200).map((p, i) => ({
                            "@type": "ListItem",
                            "position": i + 1,
                            "name": p.name,
                            "url": `https://pepmake.com/products/${p.slug || p.id}`,
                        })),
                        "itemListOrder": "https://schema.org/ItemListOrderAscending",
                    })}
                </script>
            </Helmet>
            <section className="page-hero catalog-hero">
                <div className="section-container">
                    <span className="page-eyebrow">{t('products.catalogEyebrow')}</span>
                    <h1 className="page-title">{t('products.catalogH1')}</h1>
                    <p className="page-subtitle">{t('products.catalogDesc')}</p>
                    <p>
                        <Link to="/quality#batch-certificates">Search the Peptide COA Library</Link>
                        {' · '}
                        <Link to="/custom#bulk-procurement">Ask About Bulk Procurement</Link>
                    </p>
                </div>
            </section>

            <section className="catalog-section section-y">
                <div className="section-container">

                    {/* Catalog Search Toolbar (Unified Search Bar System) */}
                    <div className="unified-search-wrapper">
                        <span className="unified-search-icon" aria-hidden="true">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7" /><line x1="16.5" y1="16.5" x2="21" y2="21" /></svg>
                        </span>
                        <input
                            type="text"
                            className="unified-search-input"
                            aria-label={t('products.searchPlaceholder')}
                            placeholder={t('products.searchPlaceholder')}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        {searchTerm && (
                            <button
                                type="button"
                                className="unified-search-clear"
                                onClick={() => setSearchTerm('')}
                                aria-label={t('products.clearSearch')}
                            >
                                ✕
                            </button>
                        )}
                    </div>

                    {/* Browse by research category (internal SEO links) */}
                    <nav aria-label={t('products.categoryNavLabel')} className="catalog-category-nav">
                        {CATEGORY_SLUGS.map(slug => (
                            <Link key={slug} to={localePath(lang, '/category/' + slug)} className="pill">
                                {categoryName(lang, slug)}
                            </Link>
                        ))}
                    </nav>

                    <div className="catalog-toolbar-row">
                        <span className="catalog-count">
                            {searchTerm ? t('products.found', { count: filteredProducts.length, query: searchTerm }) : t('products.count', { count: filteredProducts.length })}
                        </span>
                        {searchTerm && (
                            <button type="button" onClick={() => setSearchTerm('')} className="btn btn-sm btn-outline">
                                ✕ {t('products.clearSearch')}
                            </button>
                        )}
                    </div>

                    {filteredProducts.length === 0 ? (
                        <div className="catalog-empty-search">
                            <p>{t('products.emptySearch')}</p>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSearchTerm('')}>{t('products.clearFilter')}</button>
                        </div>
                    ) : (
                        <>
                            <div className="products-grid compact-grid">
                                {visibleProducts.map((prod) => {
                                    const activeSpecIndex = selectedSpecs[prod.id] || 0;
                                    const activeSpec = prod.specs ? (prod.specs[activeSpecIndex] || prod.specs[0]) : { qty: '', price: 0 };
                                    if (!activeSpec) return null;
                                    const { src: photo, srcSet: photoSrcSet } = productPhotoSources(prod, activeSpec);

                                    return (
                                        <div key={prod.id} className="product-card compact-card">
                                            <div
                                                className="product-image-wrapper compact-image-wrapper catalog-photo-frame"
                                                style={{ cursor: 'zoom-in' }}
                                                title="Click image to enlarge • Click card to view details"
                                            >
                                                {photo ? <img
                                                    src={photo} srcSet={photoSrcSet} sizes="240px"
                                                    alt={`${prod.name} ${prod.chemical || ''}`}
                                                    className="product-card-image"
                                                    width="300"
                                                    height="300"
                                                    loading="lazy"
                                                    decoding="async"
                                                    onError={(e) => { e.currentTarget.src = '/images/placeholder.svg'; }}
                                                    onClick={(e) => { e.stopPropagation(); setLightboxImage(photo); }}
                                                /> : <span className="muted">{t('products.noPhoto')}</span>}
                                            </div>
                                            <div className="product-header">
                                                {prod.purity && prod.category !== 'lab-supplies' && <span className="product-purity">{t('products.catalogPurity', { purity: prod.purity })}</span>}
                                            </div>
                                            <Link
                                                to={`${catalogPath}/${prod.slug || prod.id}`}
                                                className="product-name compact-title"
                                                style={{ cursor: 'pointer', textAlign: 'center', display: 'block', textDecoration: 'none', color: 'inherit' }}
                                            >
                                                {prod.name.replace(/[\u4e00-\u9fa5]/g, '').trim()}
                                            </Link>
                                            
                                            {/* Custom Spec Selector Dropdown */}
                                            <div className="product-actions-block compact-actions" style={{ marginTop: '10px' }}>
                                                 <div className="spec-selector-wrapper" style={{ width: '100%' }}>
                                                     <select
                                                         aria-label={`${prod.name} quantity`}
                                                         className="form-input spec-dropdown-select"
                                                         value={activeSpecIndex}
                                                         onChange={(e) => handleSpecChange(prod.id, Number(e.target.value))}
                                                         style={{ 
                                                             height: '38px', 
                                                             fontSize: '0.82rem', 
                                                             padding: '0 12px', 
                                                             borderRadius: '8px',
                                                             backgroundColor: 'var(--bg-primary)',
                                                             border: '1px solid var(--border-light)',
                                                             color: 'var(--text-primary)',
                                                             cursor: 'pointer',
                                                             fontWeight: 700,
                                                             width: '100%',
                                                             outline: 'none',
                                                             transition: 'all 0.2s ease'
                                                         }}
                                                     >
                                                         {prod.specs && prod.specs.map((spec, idx) => (
                                                             <option key={idx} value={idx}>
                                                                 {spec.qty} — {formatMoney(spec.price)}
                                                             </option>
                                                         ))}
                                                     </select>
                                                 </div>
                                             </div>

                                             {/* Enlarged price display */}
                                             <div className="product-price-row compact-price" style={{ marginTop: 'auto', marginBottom: '10px', paddingTop: '8px', display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                                                 <span className="price-label" style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Price:</span>
                                                 <span className="price-val" style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-heading)' }}>
                                                     {formatMoney(activeSpec.price)}
                                                 </span>
                                                 <small className="price-unit" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                                                     / {activeSpec.qty && activeSpec.qty.split('x')[1] ? activeSpec.qty.split('x')[1].trim() : activeSpec.qty}
                                                 </small>
                                             </div>
                                             
                                             <div className="product-footer compact-footer" style={{ display: 'flex', gap: '8px' }}>
                                                 <button 
                                                     type="button"
                                                     className="btn btn-primary" 
                                                     style={{ flex: 1, padding: '6px 10px', fontSize: '0.8rem' }}
                                                     onClick={() => addToCart(prod, activeSpec)}
                                                 >
                                                     {t('products.addToCart')}
                                                 </button>
                                                 <Link
                                                     className="btn btn-secondary" 
                                                     style={{ flex: 1, padding: '6px 10px', fontSize: '0.8rem' }}
                                                     to={`${catalogPath}/${prod.slug || prod.id}`}
                                                 >
                                                     Details
                                                 </Link>
                                             </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Infinite scroll sentinel + explicit control for users
                                who do not scroll (and for keyboard/screen-reader use). */}
                            {visibleCount < filteredProducts.length ? (
                                <div
                                    ref={sentinelRef}
                                    style={{
                                        textAlign: 'center',
                                        padding: '28px 0 8px',
                                        color: 'var(--text-muted)',
                                        fontSize: '0.88rem',
                                        fontWeight: 600,
                                    }}
                                >
                                    <button
                                        type="button"
                                        className="btn btn-secondary"
                                        onClick={() => setVisibleCount(prev => prev + 12)}
                                    >
                                        Load More ({visibleProducts.length} of {filteredProducts.length})
                                    </button>
                                </div>
                            ) : (
                                filteredProducts.length > 0 && (
                                    <div style={{ textAlign: 'center', padding: '28px 0', color: 'var(--text-muted)', fontSize: '0.82rem', fontWeight: 500 }}>
                                        All {filteredProducts.length} products loaded
                                    </div>
                                )
                            )}
                        </>
                    )}

                    {/* Vial Cap Color Notice */}
                    <div className="catalog-note is-bottom">
                        {t('products.vialNote')}{' '}
                        For custom cap color requests, please{' '}
                        <Link to="/contact">contact our team</Link>.
                    </div>

                    <div className="product-bottom-cta">
                        <p>Need a custom peptide sequence?</p>
                        <Link to="/custom" className="btn btn-secondary">Custom Synthesis</Link>
                    </div>
                </div>
            </section>


            {imagePreview}
        </>
    );
}
