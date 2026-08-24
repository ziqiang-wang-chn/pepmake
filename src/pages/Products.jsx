import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import InquiryModal from '../components/InquiryModal';
import ShareLink from '../components/ShareLink';
import '../styles/pages/products.css';
import { useI18n } from '../i18n';

export default function Products({ addToCart, showToast, checkoutNow }) {
    const { t } = useI18n();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { productId: productIdParam } = useParams();
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedSpecs, setSelectedSpecs] = useState({
        epitalon: 0,
        bpc157: 0,
        ghkcu: 0,
        research: 0
    });
    const [relatedArticles, setRelatedArticles] = useState([]);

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
    }, []);

    const [searchTerm, setSearchTerm] = useState(searchParams.get('q') || searchParams.get('search') || '');
    const [lightboxImage, setLightboxImage] = useState(null);

    useEffect(() => {
        const query = searchParams.get('q') || searchParams.get('search');
        if (query !== null) {
            setSearchTerm(query);
        }
    }, [searchParams]);

    const [activeDetailId, setActiveDetailId] = useState(null);
    const savedScrollY = useRef(0);  // Saves scroll position before entering detail view
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalProduct, setModalProduct] = useState('');
    const [modalQty, setModalQty] = useState('');

    // Restore scroll position after catalog re-renders when closing detail view
    useEffect(() => {
        if (activeDetailId === null && savedScrollY.current > 0) {
            const y = savedScrollY.current;
            const timer = setTimeout(() => {
                window.scrollTo({ top: y, behavior: 'instant' });
            }, 0);
            return () => clearTimeout(timer);
        }
    }, [activeDetailId]);

    // Imperative SEO updates (title/description) - avoids duplicate <title> tags
    // that occur when multiple Helmet instances manage the same tag.
    useEffect(() => {
        const ap = products.find(p => p.id === activeDetailId);
        let md = document.querySelector('meta[name="description"]');
        if (!md) {
            md = document.createElement('meta');
            md.setAttribute('name', 'description');
            document.head.appendChild(md);
        }
        if (activeDetailId && ap) {
            const purity = ap.purity || '>99%';
            document.title = `${ap.name} Research Peptide (${purity} HPLC) | PEPMAKE`;
            if (md) md.setAttribute('content', `${ap.name} lyophilized research compound ${purity} purity, HPLC & Mass Spectrometry batch-verified. For laboratory research use only.`);
            let og = document.querySelector('meta[property="og:image"]');
            if (!og) {
                og = document.createElement('meta');
                og.setAttribute('property', 'og:image');
                document.head.appendChild(og);
            }
            og.setAttribute('content', 'https://pepmake.com' + (ap.image || ''));
        } else {
            document.title = t('products.catalogTitle');
            if (md) md.setAttribute('content', t('products.catalogDesc'));
        }
    }, [activeDetailId, products]);


    const handleSpecChange = (productId, index) => {
        setSelectedSpecs(prev => ({
            ...prev,
            [productId]: index
        }));
    };

    // Open detail view, saving current scroll position first
    const openDetail = (productId) => {
        savedScrollY.current = window.scrollY;
        setActiveDetailId(productId);
        window.scrollTo({ top: 0, behavior: 'instant' });

    };

    // Close detail view — scroll restore handled by useEffect above
    const closeDetail = () => {
        setActiveDetailId(null);
    };


    const handleInquiryClick = (product, selectedQty) => {
        setModalProduct(`${product.name} (${product.chemical})`);
        setModalQty(selectedQty);
        setIsModalOpen(true);
    };

    useEffect(() => {
        const productQuery = searchParams.get('detail') || searchParams.get('product') || searchParams.get('id') || productIdParam;
        if (productQuery && products.length > 0) {
            const match = products.find(
                p => (p.slug && p.slug.toLowerCase() === productQuery.toLowerCase()) ||
                     p.id.toLowerCase() === productQuery.toLowerCase() ||
                     p.name.toLowerCase() === productQuery.toLowerCase()
            );
            if (match) {
                setActiveDetailId(match.id);
                window.scrollTo({ top: 0, behavior: 'instant' });
            }
        }
    }, [searchParams, products, productIdParam]);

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
            (prod.badge && prod.badge.toLowerCase().includes(query)) ||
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

    // Fetch research articles related to the active product (research archive block)
    useEffect(() => {
        if (!activeDetailId) {
            setRelatedArticles([]);
            return;
        }
        const product = products.find(p => p.id === activeDetailId);
        if (!product) return;
        let cancelled = false;
        fetch(`/api/articles?related=${encodeURIComponent(product.name)}&limit=8`)
            .then(res => res.json())
            .then(data => {
                if (!cancelled && data.success && Array.isArray(data.articles)) {
                    setRelatedArticles(data.articles);
                }
            })
            .catch(() => {});
        return () => { cancelled = true; };
    }, [activeDetailId, products]);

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

    const activeProduct = products.find(p => p.id === activeDetailId);

    const visibleProducts = filteredProducts.slice(0, visibleCount);

    if (activeProduct) {
        const activeSpecIndex = selectedSpecs[activeProduct.id] || 0;
        const activeSpec = activeProduct.specs[activeSpecIndex];

        return (
            <>
                <Helmet>
                    
                    
                    <script type="application/ld+json">
                        {JSON.stringify({
                            "@context": "https://schema.org",
                            "@type": "ImageObject",
                            "contentUrl": `https://pepmake.com${activeSpec?.image || activeProduct?.image || ''}`,
                            "name": activeProduct?.name || '',
                            "description": activeProduct?.desc || '',
                            "caption": `${activeProduct?.name} — ${activeProduct?.purity || '>99%'} purity, HPLC & MS verified research peptide from PEPMAKE`
                        })}
                    </script>
                    <script type="application/ld+json">
                        {JSON.stringify({
                            "@context": "https://schema.org",
                            "@type": "Product",
                            "name": activeProduct?.name || '',
                            "description": activeProduct?.desc || '',
                            "image": `https://pepmake.com${activeSpec?.image || activeProduct?.image || ''}`,
                            "sku": activeProduct?.abbreviation || activeProduct?.id || '',
                            "brand": { "@type": "Brand", "name": "PEPMAKE" },
                            "offers": (() => {
                                const prices = (activeProduct?.specs || []).map(s => Number(s.price)).filter(n => Number.isFinite(n));
                                const base = {
                                    "priceCurrency": "USD",
                                    "availability": "https://schema.org/InStock",
                                    "url": `https://pepmake.com/products/${activeProduct?.slug || activeProduct?.id || ''}`,
                                };
                                if (!prices.length) return { "@type": "Offer", "price": String(activeSpec?.price || 0), ...base };
                                return { "@type": "AggregateOffer", "lowPrice": String(Math.min(...prices)), "highPrice": String(Math.max(...prices)), "offerCount": prices.length, ...base };
                            })(),
                        })}
                    </script>
                                    <script type="application/ld+json">
                        {JSON.stringify({
                            "@context": "https://schema.org",
                            "@type": "BreadcrumbList",
                            "itemListElement": [
                                { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://pepmake.com/" },
                                { "@type": "ListItem", "position": 2, "name": "Research Peptides", "item": "https://pepmake.com/products" },
                                { "@type": "ListItem", "position": 3, "name": activeProduct?.name || '', "item": `https://pepmake.com/products/${activeProduct?.slug || activeProduct?.id || ''}` }
                            ]
                        })}
                    </script>
                </Helmet>
                <section className="product-detail-section">
                    <div className="section-container">
                        <button 
                            type="button" 
                            className="btn btn-secondary btn-back"
                            onClick={() => closeDetail()}
                        >
                            ← {t('products.backToCatalog')}
                        </button>
                        
                        <div className="detail-layout">
                            {/* Left Image Column with Visual COA / HPLC Spectrum Proof Badges */}
                            <div className="detail-image-box" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                                <img
                                    src={activeSpec.image || activeProduct.image}
                                    alt={activeProduct.name}
                                    className="detail-main-image"
                                    loading="eager"
                                    fetchPriority="high"
                                    width="1200"
                                    height="1200"
                                    onClick={() => setLightboxImage(activeSpec.image || activeProduct.image)}
                                    style={{ cursor: 'zoom-in' }}
                                />
                                
                                {/* Visual QC Evidence & COA Download Card */}
                                <div style={{ padding: '14px 16px', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                        <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>📊 Analytical HPLC &amp; MS Evidence</span>
                                        <span style={{ fontSize: '0.72rem', backgroundColor: 'var(--accent-color)', color: '#fff', padding: '2px 8px', borderRadius: '10px', fontWeight: 700 }}>Purity {activeProduct.purity}</span>
                                    </div>
                                    <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.4 }}>
                                        Batch PM-2026 analytical certificate verified by High-Performance Liquid Chromatography.
                                    </p>
                                    <Link 
                                        to="/quality" 
                                        style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: '6px',
                                            padding: '8px 12px',
                                            fontSize: '0.8rem',
                                            fontWeight: 700,
                                            borderRadius: 'var(--border-radius-sm)',
                                            backgroundColor: 'var(--bg-primary)',
                                            border: '1px solid var(--accent-color)',
                                            color: 'var(--accent-color)',
                                            textDecoration: 'none',
                                            boxShadow: '0 2px 6px rgba(13, 148, 136, 0.1)'
                                        }}
                                    >
                                        📄 Preview &amp; Download Official COA (PDF) &rarr;
                                    </Link>
                                </div>
                            </div>
                            
                            <div className="detail-content-box">
                                <div className="detail-header-meta">
                                    <span className="product-purity">{activeProduct.purity}</span>
                                    <span className="product-badge">{activeProduct.badge}</span>
                                </div>
                                
                                <h1 className="detail-product-title">
                                    {activeProduct.name} <span className="detail-chemical-sub">{activeProduct.chemical}</span>
                                </h1>

                                <div style={{ margin: '0 0 14px 0' }}>
                                    <ShareLink />
                                </div>

                                <blockquote className="detail-quote-slogan">{activeProduct.slogan}</blockquote>
                                <p className="detail-full-description">{activeProduct.desc}</p>
                                
                                <div className="detail-tags-row">
                                    {activeProduct.tags.map((tag, idx) => (
                                        <span key={idx} className="effect-tag">{tag}</span>
                                    ))}
                                </div>

                                {/* Requirement 1: Specification Selector Dropdown + Per-mg Math Breakdown */}
                                <div className="detail-options-block" style={{ marginTop: '18px', marginBottom: '18px' }}>
                                    <label style={{ display: 'block', fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-primary)', marginBottom: '8px' }}>
                                        Select Specification Package:
                                    </label>
                                    <select 
                                        value={activeSpecIndex}
                                        onChange={(e) => handleSpecChange(activeProduct.id, Number(e.target.value))}
                                        style={{
                                            width: '100%',
                                            height: '44px',
                                            padding: '0 14px',
                                            fontSize: '0.92rem',
                                            fontWeight: 700,
                                            borderRadius: 'var(--border-radius-sm)',
                                            border: '1px solid var(--accent-color)',
                                            backgroundColor: 'var(--bg-primary)',
                                            color: 'var(--text-primary)',
                                            cursor: 'pointer',
                                            boxShadow: '0 2px 8px rgba(13, 148, 136, 0.12)'
                                        }}
                                    >
                                        {activeProduct.specs.map((spec, idx) => {
                                            const mgMatch = spec.qty.match(/(\d+(\.\d+)?)\s*mg/i);
                                            const vialsMatch = spec.qty.match(/(\d+)\s*vial/i);
                                            let unitPriceHint = '';
                                            if (mgMatch && vialsMatch) {
                                                const totalMg = parseFloat(mgMatch[1]) * parseInt(vialsMatch[1], 10);
                                                if (totalMg > 0) {
                                                    const perMg = (spec.price / totalMg).toFixed(2);
                                                    unitPriceHint = ` (~$${perMg}/mg)`;
                                                }
                                            }
                                            return (
                                                <option key={idx} value={idx}>
                                                    {spec.qty} — ${spec.price.toFixed(2)}{unitPriceHint}
                                                </option>
                                            );
                                        })}
                                    </select>
                                    
                                    {/* Unit Price Breakdown Indicator */}
                                    {(() => {
                                        const mgMatch = activeSpec.qty.match(/(\d+(\.\d+)?)\s*mg/i);
                                        const vialsMatch = activeSpec.qty.match(/(\d+)\s*vial/i);
                                        if (mgMatch && vialsMatch) {
                                            const totalMg = parseFloat(mgMatch[1]) * parseInt(vialsMatch[1], 10);
                                            const perMg = (activeSpec.price / totalMg).toFixed(2);
                                            const perVial = (activeSpec.price / parseInt(vialsMatch[1], 10)).toFixed(2);
                                            return (
                                                <div style={{ marginTop: '8px', fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', gap: '14px' }}>
                                                    <span>💡 <strong>${perVial}</strong> / vial</span>
                                                    <span>⚖️ <strong>${perMg}</strong> / mg</span>
                                                </div>
                                            );
                                        }
                                        return null;
                                    })()}
                                </div>

                                {/* Requirement 2: High Hierarchy Price Display */}
                                <div className="detail-price-panel" style={{ marginBottom: '18px', display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                                    <span className="price-label" style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>Package Price:</span>
                                    <span className="price-val" style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--accent-color)', fontFamily: 'var(--font-heading)' }}>
                                        ${activeSpec.price.toFixed(2)}
                                    </span>
                                    <small className="price-unit" style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>/ {activeSpec.qty}</small>
                                </div>

                                {/* Requirement 3: RUO Compliance Disclaimer Card */}
                                <div style={{ padding: '10px 14px', backgroundColor: 'rgba(239, 68, 68, 0.06)', borderRadius: 'var(--border-radius-sm)', border: '1px solid rgba(239, 68, 68, 0.2)', marginBottom: '20px', fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <span style={{ fontSize: '1.1rem', flexShrink: 0 }}>⚠️</span>
                                    <span><strong>Research Use Only (RUO):</strong> Compound sold strictly for laboratory R&amp;D experimentation. Not intended for human or animal therapeutic use.</span>
                                </div>

                                {/* Quality Refund Guarantee */}
                                <div style={{
                                    marginTop: '14px',
                                    padding: '10px 14px',
                                    borderRadius: 'var(--border-radius-sm)',
                                    backgroundColor: 'rgba(13, 148, 136, 0.06)',
                                    border: '1px solid rgba(13, 148, 136, 0.2)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    fontSize: '0.82rem',
                                    fontWeight: 700,
                                    color: 'var(--accent-color)',
                                    textAlign: 'center',
                                    justifyContent: 'center'
                                }}>
                                    🛡️ Not 99%+ Pure? Full Refund. Instantly.
                                </div>

                                {/* Requirement 2: Clear CTA Hierarchy (Primary: {t('products.addToCart')}, Secondary: {t('products.buyNow')}) */}
                                <div className="detail-action-buttons" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', width: '100%', marginTop: '16px' }}>
                                    <button 
                                        type="button" 
                                        className="btn btn-primary"
                                        style={{ 
                                            width: '100%',
                                            height: '42px', 
                                            maxHeight: '42px',
                                            minHeight: '42px',
                                            padding: '0 12px',
                                            fontSize: '0.88rem', 
                                            fontWeight: 700, 
                                            borderRadius: 'var(--border-radius-sm)', 
                                            boxShadow: '0 4px 12px rgba(13, 148, 136, 0.25)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            textAlign: 'center',
                                            boxSizing: 'border-box',
                                            margin: 0
                                        }}
                                        onClick={() => addToCart(activeProduct, activeSpec)}
                                    >
                                        🛒 {t('products.addToCart')}
                                    </button>
                                    <button 
                                        type="button" 
                                        className="btn btn-secondary"
                                        style={{ 
                                            width: '100%',
                                            height: '42px', 
                                            maxHeight: '42px',
                                            minHeight: '42px',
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
                                        ⚡ {t('products.buyNow')}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {relatedArticles.length > 0 && (
                    <section style={{ background: 'var(--bg-primary)', padding: '40px 0 56px 0' }}>
                        <div className="section-container">
                            <div style={{ marginBottom: '22px' }}>
                                <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.4rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>
                                    Research Archive
                                </h2>
                                <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                                    Peer-reviewed context and lab guides related to {activeProduct.name}.
                                </p>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
                                {relatedArticles.map(art => (
                                    <Link
                                        key={art.slug}
                                        to={`/blog/${art.slug}`}
                                        style={{
                                            display: 'block',
                                            background: 'var(--bg-secondary)',
                                            border: '1px solid var(--border-color)',
                                            borderRadius: 'var(--border-radius-md)',
                                            overflow: 'hidden',
                                            textDecoration: 'none',
                                            transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                                            boxShadow: 'var(--shadow-sm)'
                                        }}
                                    >
                                        {art.cover_image && (
                                            <div style={{ height: '150px', overflow: 'hidden', background: 'var(--bg-tertiary)' }}>
                                                <img
                                                    src={art.cover_image}
                                                    alt={art.title}
                                                    loading="lazy"
                                                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                                                />
                                            </div>
                                        )}
                                        <div style={{ padding: '14px 16px' }}>
                                            <div style={{ fontSize: '0.72rem', color: 'var(--accent-color)', fontWeight: 700, marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                                                {art.category}
                                            </div>
                                            <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.4, marginBottom: '8px' }}>
                                                {art.title}
                                            </div>
                                            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                                                {art.excerpt}
                                            </div>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    </section>
                )}
                
                <InquiryModal 
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    productName={`${activeProduct.name} (${activeProduct.chemical})`}
                    selectedQty={activeSpec.qty}
                />
            </>
        );
    }

    return (
        <>
            <Helmet>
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
            <section className="products-showcase" style={{ paddingTop: '80px' }}>
                <div className="section-container">

                    <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '2rem', fontWeight: 700, color: 'var(--text-primary)', textAlign: 'center', margin: '0 0 6px 0' }}>{t('products.catalogH1')}</h1>
                    <p style={{ textAlign: 'center', color: 'var(--text-muted)', marginBottom: '20px' }}>{t('products.catalogDesc')}</p>

                    {/* Browse by research category (internal SEO links) */}
                    <nav aria-label="Research categories" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center', marginBottom: '20px' }}>
                        {[
                            ['glp-1-research', t('products.catGlp1')],
                            ['tissue-repair-research', t('products.catTissue')],
                            ['longevity-research', t('products.catLongevity')],
                            ['metabolic-research', t('products.catMetabolic')],
                            ['neuropeptide-research', t('products.catNeuropeptide')],
                            ['nootropic-research', t('products.catNootropic')],
                            ['growth-hormone-research', t('products.catGrowth')],
                            ['copper-peptide-research', t('products.catCopper')],
                            ['mitochondrial-research', t('products.catMitochondrial')],
                            ['antioxidant-research', t('products.catAntioxidant')],
                            ['research-blends', t('products.catBlends')],
                            ['lab-supplies', t('products.catSupplies')],
                        ].map(([slug, label]) => (
                            <Link key={slug} to={`/category/${slug}`} style={{ fontSize: '0.78rem', fontWeight: 600, padding: '6px 12px', borderRadius: '999px', border: '1px solid var(--border-color)', color: 'var(--text-secondary)', background: 'var(--bg-secondary)' }}>
                                {label}
                            </Link>
                        ))}
                    </nav>

                    {/* Vial Cap Color Notice */}
                    <div style={{
                        padding: '10px 16px',
                        marginBottom: '16px',
                        borderRadius: 'var(--border-radius-sm)',
                        backgroundColor: 'rgba(245, 158, 11, 0.08)',
                        border: '1px solid rgba(245, 158, 11, 0.2)',
                        fontSize: '0.82rem',
                        color: 'var(--text-secondary)',
                        textAlign: 'center',
                        lineHeight: 1.5
                    }}>
                        💊 {t('products.vialNote')}{' '}
                        For custom cap color requests, please{' '}
                        <Link to="/contact" style={{ fontWeight: 700, color: 'var(--accent-color)', textDecoration: 'underline' }}>contact our team</Link>.
                    </div>

                    {/* Catalog Search Toolbar (Unified Search Bar System) */}
                    <div className="unified-search-wrapper">
                        <span className="unified-search-icon">🔍</span>
                        <input
                            type="text"
                            className="unified-search-input"
                            placeholder={t('products.searchPlaceholder')}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        {searchTerm && (
                            <button
                                type="button"
                                className="unified-search-clear"
                                onClick={() => setSearchTerm('')}
                                aria-label="Clear search"
                            >
                                ✕
                            </button>
                        )}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                            {searchTerm ? t('products.found', { count: filteredProducts.length, query: searchTerm }) : t('products.count', { count: filteredProducts.length })}
                        </span>
                        {searchTerm && (
                            <button type="button" onClick={() => setSearchTerm('')} className="btn btn-sm btn-outline" style={{ fontSize: '0.78rem' }}>
                                ✕ Clear Search
                            </button>
                        )}
                    </div>

                    {filteredProducts.length === 0 ? (
                        <div className="catalog-empty-search">
                            <p>No products match your search details.</p>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSearchTerm('')}>Clear Filter</button>
                        </div>
                    ) : (
                        <>
                            <div className="products-grid compact-grid">
                                {visibleProducts.map((prod) => {
                                    const activeSpecIndex = selectedSpecs[prod.id] || 0;
                                    const activeSpec = prod.specs ? (prod.specs[activeSpecIndex] || prod.specs[0]) : { qty: '', price: 0 };
                                    if (!activeSpec) return null;

                                    return (
                                        <div key={prod.id} className="product-card compact-card">
                                            <div
                                                className="product-image-wrapper compact-image-wrapper"
                                                style={{ cursor: 'zoom-in' }}
                                                title="Click image to enlarge • Click card to view details"
                                            >
                                                <img
                                                    src={activeSpec.image || prod.image}
                                                    alt={`${prod.name} ${prod.chemical || ''}`}
                                                    className="product-card-image"
                                                    width="300"
                                                    height="300"
                                                    loading="lazy"
                                                    decoding="async"
                                                    onClick={(e) => { e.stopPropagation(); setLightboxImage(activeSpec.image || prod.image); }}
                                                />
                                            </div>
                                            <div className="product-header">
                                                <span className="product-purity">{prod.purity}</span>
                                                <Link to="/quality" className="coa-passed-badge" title="Click to verify Batch COA">✓ Passed COA</Link>
                                            </div>
                                            <Link
                                                to={`/products/${prod.slug || prod.id}`}
                                                className="product-name compact-title"
                                                style={{ cursor: 'pointer', textAlign: 'center', display: 'block', textDecoration: 'none', color: 'inherit' }}
                                            >
                                                {prod.name.replace(/[\u4e00-\u9fa5]/g, '').trim()}
                                            </Link>
                                            
                                            {/* Custom Spec Selector Dropdown */}
                                            <div className="product-actions-block compact-actions" style={{ marginTop: '10px' }}>
                                                 <div className="spec-selector-wrapper" style={{ width: '100%' }}>
                                                     <select 
                                                         className="form-input spec-dropdown-select"
                                                         value={activeSpecIndex}
                                                         onChange={(e) => handleSpecChange(prod.id, Number(e.target.value))}
                                                         style={{ 
                                                             height: '38px', 
                                                             fontSize: '0.82rem', 
                                                             padding: '0 12px', 
                                                             borderRadius: '8px',
                                                             backgroundColor: 'var(--bg-primary)',
                                                             border: '1px solid var(--accent-color)',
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
                                                                 {spec.qty} — ${spec.price}
                                                             </option>
                                                         ))}
                                                     </select>
                                                 </div>
                                             </div>

                                             {/* High-Hierarchy Enlarged Teal Price Display */}
                                             <div className="product-price-row compact-price" style={{ marginTop: 'auto', marginBottom: '10px', paddingTop: '8px', display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                                                 <span className="price-label" style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Price:</span>
                                                 <span className="price-val" style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--accent-color)', fontFamily: 'var(--font-heading)' }}>
                                                     ${activeSpec.price}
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
                                                 <button 
                                                     type="button"
                                                     className="btn btn-secondary" 
                                                     style={{ flex: 1, padding: '6px 10px', fontSize: '0.8rem' }}
                                                     onClick={() => openDetail(prod.id)}
                                                 >
                                                     Details
                                                 </button>
                                             </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Infinite Scroll Sentinel Indicator (Scroll-to-load-more) */}
                            {visibleCount < filteredProducts.length ? (
                                <div 
                                    ref={sentinelRef} 
                                    style={{ 
                                        textAlign: 'center', 
                                        padding: '36px 0', 
                                        color: 'var(--text-muted)', 
                                        fontSize: '0.88rem', 
                                        fontWeight: 600,
                                        display: 'flex', 
                                        alignItems: 'center', 
                                        justifyContent: 'center', 
                                        gap: '10px' 
                                    }}
                                >
                                    <div className="pulse-dot" style={{ width: '10px', height: '10px' }}></div>
                                    <span>Loading more products as you scroll… ({visibleProducts.length} of {filteredProducts.length})</span>
                                </div>
                            ) : (
                                filteredProducts.length > 0 && (
                                    <div style={{ textAlign: 'center', padding: '28px 0', color: 'var(--text-muted)', fontSize: '0.82rem', fontWeight: 500 }}>
                                        ✓ All {filteredProducts.length} products loaded
                                    </div>
                                )
                            )}
                        </>
                    )}

                    <div className="product-bottom-cta">
                        <p>Need a custom peptide sequence?</p>
                        <Link to="/custom" className="btn btn-secondary">Custom Synthesis</Link>
                    </div>
                </div>
            </section>


            {/* Image Preview Modal */}
            {lightboxImage && createPortal(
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
            )}

            <InquiryModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                productName={modalProduct}
                selectedQty={modalQty}
            />
        </>
    );
}
