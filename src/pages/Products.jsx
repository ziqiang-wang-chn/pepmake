import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import InquiryModal from '../components/InquiryModal';

export default function Products({ addToCart, showToast, checkoutNow }) {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedSpecs, setSelectedSpecs] = useState({
        epitalon: 0,
        bpc157: 0,
        ghkcu: 0,
        research: 0
    });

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
        const productQuery = searchParams.get('product');
        if (productQuery) {
            const match = products.find(
                p => p.name.toLowerCase() === productQuery.toLowerCase() ||
                     p.id.toLowerCase() === productQuery.toLowerCase()
            );
            if (match) {
                const currentSpecIndex = selectedSpecs[match.id] || 0;
                const defaultQty = match.specs[currentSpecIndex].qty;
                handleInquiryClick(match, defaultQty);
            }
        }
    }, [searchParams, selectedSpecs, products]);

    if (loading) {
        return (
            <div style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px' }}>
                <div className="pulse-dot" style={{ width: '12px', height: '12px' }}></div>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Loading catalog database…</span>
            </div>
        );
    }

    const activeProduct = products.find(p => p.id === activeDetailId);

    // Fuzzy filtering for products based on search term
    const filteredProducts = products.filter(prod => {
        const query = searchTerm.toLowerCase().trim();
        if (!query) return true;
        return (
            prod.name.toLowerCase().includes(query) ||
            (prod.abbreviation && prod.abbreviation.toLowerCase().includes(query)) ||
            prod.chemical.toLowerCase().includes(query) ||
            prod.badge.toLowerCase().includes(query) ||
            prod.tags.some(tag => tag.toLowerCase().includes(query))
        );
    });

    if (activeProduct) {
        const activeSpecIndex = selectedSpecs[activeProduct.id] || 0;
        const activeSpec = activeProduct.specs[activeSpecIndex];

        return (
            <>
                <section className="product-detail-section">
                    <div className="section-container">
                        <button 
                            type="button" 
                            className="btn btn-secondary btn-back"
                            onClick={() => closeDetail()}
                        >
                            ← Back to Catalog
                        </button>
                        
                        <div className="detail-layout">
                            <div className="detail-image-box">
                                <img src={activeSpec.image || activeProduct.image} alt={activeProduct.name} className="detail-main-image" loading="lazy" />
                            </div>
                            
                            <div className="detail-content-box">
                                <div className="detail-header-meta">
                                    <span className="product-purity">{activeProduct.purity}</span>
                                    <span className="product-badge">{activeProduct.badge}</span>
                                </div>
                                
                                <h1 className="detail-product-title">
                                    {activeProduct.name} <span className="detail-chemical-sub">{activeProduct.chemical}</span>
                                </h1>
                                
                                <blockquote className="detail-quote-slogan">{activeProduct.slogan}</blockquote>
                                <p className="detail-full-description">{activeProduct.desc}</p>
                                
                                <div className="detail-tags-row">
                                    {activeProduct.tags.map((tag, idx) => (
                                        <span key={idx} className="effect-tag">{tag}</span>
                                    ))}
                                </div>

                                <div className="detail-options-block">
                                    <div className="spec-selector-wrapper">
                                        <label className="spec-selector-label">Select specification:</label>
                                        <div className="spec-selector">
                                            {activeProduct.specs.map((spec, idx) => (
                                                <button 
                                                    key={idx}
                                                    type="button" 
                                                    className={`spec-btn ${activeSpecIndex === idx ? 'active' : ''}`}
                                                    onClick={() => handleSpecChange(activeProduct.id, idx)}
                                                >
                                                    {spec.qty}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <div className="detail-price-panel">
                                    <span className="price-label">Price:</span>
                                    <span className="price-val">
                                        $<span className="price-number">{activeSpec.price}</span> <small className="price-unit">/ {activeSpec.qty}</small>
                                    </span>
                                </div>

                                <div className="detail-action-buttons">
                                    <button 
                                        type="button" 
                                        className="btn btn-primary"
                                        onClick={() => addToCart(activeProduct, activeSpec)}
                                    >
                                        Add to Cart
                                    </button>
                                    <button 
                                        type="button" 
                                        className="btn"
                                        style={{ backgroundColor: '#0ea5e9', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                                        onClick={() => checkoutNow(activeProduct, activeSpec)}
                                    >
                                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block' }}>
                                            <circle cx="9" cy="21" r="1" />
                                            <circle cx="20" cy="21" r="1" />
                                            <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                                        </svg>
                                        Buy Now
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-secondary"
                                        onClick={() => handleInquiryClick(activeProduct, activeSpec.qty)}
                                    >
                                        Get Inquiry Quote
                                    </button>
                                </div>

                                {/* Share product with referral code */}
                                <div style={{ marginTop: '20px', padding: '16px', backgroundColor: 'rgba(16, 185, 129, 0.03)', borderRadius: 'var(--border-radius-md)', border: '1px dashed rgba(16, 185, 129, 0.2)', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#10b981' }}>🔗 Share & Earn</span>
                                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                        {localStorage.getItem('pepmake_partner_logged')
                                            ? 'Share this product with your referral code.'
                                            : 'Become a partner to earn commission.'}
                                    </span>
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-primary"
                                        style={{ marginLeft: 'auto' }}
                                        onClick={() => {
                                            const partnerCode = localStorage.getItem('pepmake_partner_logged') || '';
                                            if (partnerCode) {
                                                const link = `${window.location.origin}/products?ref=${partnerCode}&product=${activeProduct.id}`;
                                                navigator.clipboard.writeText(link);
                                                if (showToast) showToast(`Product link with your code ${partnerCode} copied!`);
                                            } else {
                                                navigate('/signup');
                                            }
                                        }}
                                    >
                                        {localStorage.getItem('pepmake_partner_logged') ? '📋 Copy Product Link' : '✨ Join & Share'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
                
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
            <section className="products-showcase" style={{ paddingTop: '80px' }}>
                <div className="section-container">
                    
                    {/* Catalog Search Toolbar (Unified Search Bar System) */}
                    <div className="unified-search-wrapper">
                        <span className="unified-search-icon">🔍</span>
                        <input
                            type="text"
                            className="unified-search-input"
                            placeholder="Search by peptide name, abbreviation, chemical, or tag (e.g. BPC-157, RET, SEMA, Epitalon)..."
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
                            {searchTerm ? `Found ${filteredProducts.length} product${filteredProducts.length !== 1 ? 's' : ''} matching "${searchTerm}"` : `${filteredProducts.length} products available`}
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
                        <div className="products-grid compact-grid">
                            {filteredProducts.map((prod) => {
                                const activeSpecIndex = selectedSpecs[prod.id] || 0;
                                const activeSpec = prod.specs[activeSpecIndex];
                                
                                return (
                                    <div key={prod.id} className="product-card compact-card">
                                        <div 
                                            className="product-image-wrapper compact-image-wrapper" 
                                            onClick={() => openDetail(prod.id)}
                                            style={{ cursor: 'pointer' }}
                                            title="Click to view details"
                                        >
                                            <img src={activeSpec.image || prod.image} alt={`${prod.name} ${prod.chemical}`} className="product-card-image" loading="lazy" />
                                        </div>
                                        <div className="product-header">
                                            <span className="product-purity">{prod.purity}</span>
                                            <Link to="/quality" className="coa-passed-badge" title="Click to verify Batch COA">✓ Passed COA</Link>
                                        </div>
                                        <h3 
                                            className="product-name compact-title"
                                            onClick={() => openDetail(prod.id)}
                                            style={{ cursor: 'pointer' }}
                                        >
                                            {prod.name} <span className="product-chemical">{prod.chemical}</span>
                                        </h3>
                                        
                                        <div className="product-actions-block compact-actions" style={{ marginTop: '10px' }}>
                                             <div className="spec-selector-wrapper" style={{ width: '100%' }}>
                                                 <select 
                                                     className="form-input spec-dropdown-select"
                                                     value={activeSpecIndex}
                                                     onChange={(e) => handleSpecChange(prod.id, Number(e.target.value))}
                                                     style={{ 
                                                         height: '36px', 
                                                         fontSize: '0.8rem', 
                                                         padding: '2px 8px', 
                                                         borderRadius: 'var(--border-radius-sm)',
                                                         backgroundColor: 'var(--bg-primary)',
                                                         border: '1px solid var(--border-color)',
                                                         color: 'var(--text-primary)',
                                                         cursor: 'pointer',
                                                         fontWeight: 600,
                                                         width: '100%'
                                                     }}
                                                 >
                                                     {prod.specs.map((spec, idx) => (
                                                         <option key={idx} value={idx}>
                                                             {spec.qty} — ${spec.price}
                                                         </option>
                                                     ))}
                                                 </select>
                                             </div>
                                         </div>
                                         <div className="product-price-row compact-price" style={{ marginTop: 'auto', marginBottom: '8px', paddingTop: '8px' }}>
                                             <span className="price-label">Price:</span>
                                             <span className="price-val">
                                                 $<span className="price-number">{activeSpec.price}</span> <small className="price-unit">/ {activeSpec.qty}</small>
                                             </span>
                                         </div>
                                         
                                         <div className="product-footer compact-footer" style={{ display: 'flex', gap: '8px' }}>
                                             <button 
                                                 type="button"
                                                 className="btn btn-primary" 
                                                 style={{ flex: 1, padding: '6px 10px', fontSize: '0.8rem' }}
                                                 onClick={() => addToCart(prod, activeSpec)}
                                             >
                                                 Add to Cart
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
                    )}
                    
                    <div className="product-bottom-cta">
                        <p>Need a custom peptide sequence?</p>
                        <Link to="/custom" className="btn btn-secondary">Custom Synthesis</Link>
                    </div>
                </div>
            </section>

            <InquiryModal 
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                productName={modalProduct}
                selectedQty={modalQty}
            />
        </>
    );
}
