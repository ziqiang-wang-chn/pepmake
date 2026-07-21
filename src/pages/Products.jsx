import React, { useState, useEffect } from 'react';
import InquiryModal from '../components/InquiryModal';

const productData = [
    {
        id: 'epitalon',
        name: 'Epitalon',
        chemical: 'Cellular Vitality Peptide',
        purity: '99.2% Purity',
        badge: 'Telomeres',
        slogan: '“Awaken your telomere activity.”',
        desc: 'Supports telomere length stability, optimizes sleep cycles, and promotes cellular longevity.',
        image: '/images/epitalon_vial.webp',
        tags: ['Telomeres', 'Deep Repair', 'Regeneration'],
        specs: [
            { qty: '10mg', price: '499' },
            { qty: '50mg', price: '1999' },
            { qty: '100mg', price: '3499' }
        ]
    },
    {
        id: 'bpc157',
        name: 'BPC-157',
        chemical: 'Tissue Recovery Peptide',
        purity: '99.5% Purity',
        badge: 'Self-Repair',
        slogan: '“Accelerate cellular self-healing.”',
        desc: 'Promotes angiogenesis and tissue repair. Accelerates ligament, tendon, and muscle recovery.',
        image: '/images/bpc157_vial.webp',
        tags: ['Angiogenesis', 'Recovery', 'Repair'],
        specs: [
            { qty: '10mg', price: '599' },
            { qty: '50mg', price: '2399' },
            { qty: '100mg', price: '4199' }
        ]
    },
    {
        id: 'ghkcu',
        name: 'GHK-Cu',
        chemical: 'Copper Peptide',
        purity: '99.0% Purity',
        badge: 'Collagen',
        slogan: '“Stimulate collagen synthesis.”',
        desc: 'Regulates collagen and elastin synthesis. Rebuilds epidermal barrier and smooths fine lines.',
        image: '/images/ghkcu_vial.webp',
        tags: ['Collagen', 'Anti-Wrinkle', 'Barrier'],
        specs: [
            { qty: '5g', price: '1,299' },
            { qty: '25g', price: '5,499' },
            { qty: '100g', price: '18,999' }
        ]
    },
    {
        id: 'research',
        name: 'Research Peptides',
        chemical: 'Frontier Peptide Library',
        purity: '99.8% Purity',
        badge: 'In Stock',
        slogan: '“Accelerate frontier discoveries.”',
        desc: 'Ready-to-ship reference standards (Semaglutide, Tirzepatide, Retatrutide) for project validation.',
        image: '/images/research_vial.webp',
        tags: ['Frontier R&D', 'Ready to Ship', 'Reference'],
        specs: [
            { qty: '10mg', price: '680' },
            { qty: '50mg', price: '2680' },
            { qty: '100mg', price: '4680' }
        ]
    }
];

export default function Products({ addToCart, showToast, checkoutNow }) {
    const [selectedSpecs, setSelectedSpecs] = useState({
        epitalon: 0,
        bpc157: 0,
        ghkcu: 0,
        research: 0
    });

    const [searchTerm, setSearchTerm] = useState('');
    const [activeDetailId, setActiveDetailId] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalProduct, setModalProduct] = useState('');
    const [modalQty, setModalQty] = useState('');

    const handleSpecChange = (productId, index) => {
        setSelectedSpecs(prev => ({
            ...prev,
            [productId]: index
        }));
    };

    const handleInquiryClick = (product, selectedQty) => {
        setModalProduct(`${product.name} (${product.chemical})`);
        setModalQty(selectedQty);
        setIsModalOpen(true);
    };

    const handleGenerateInvite = () => {
        const mockRefCode = `REF${Math.floor(10000 + Math.random() * 90000)}`;
        const referralUrl = `${window.location.origin}/#/products?ref=${mockRefCode}`;
        
        navigator.clipboard.writeText(referralUrl)
            .then(() => {
                if (showToast) {
                    showToast(`Invite link copied to clipboard! Code: ${mockRefCode}`);
                }
            })
            .catch(() => {
                alert(`Invite URL: ${referralUrl}`);
            });
    };

    useEffect(() => {
        const checkHashParams = () => {
            const hash = window.location.hash;
            if (hash.includes('?')) {
                const queryString = hash.split('?')[1];
                const params = new URLSearchParams(queryString);
                const productQuery = params.get('product');
                
                if (productQuery) {
                    const match = productData.find(
                        p => p.name.toLowerCase() === productQuery.toLowerCase() || 
                             p.id.toLowerCase() === productQuery.toLowerCase()
                    );
                    if (match) {
                        const currentSpecIndex = selectedSpecs[match.id] || 0;
                        const defaultQty = match.specs[currentSpecIndex].qty;
                        handleInquiryClick(match, defaultQty);
                    }
                }
            }
        };

        checkHashParams();
        window.addEventListener('hashchange', checkHashParams);
        return () => window.removeEventListener('hashchange', checkHashParams);
    }, [selectedSpecs]);

    const activeProduct = productData.find(p => p.id === activeDetailId);

    // Fuzzy filtering for products based on search term
    const filteredProducts = productData.filter(prod => {
        const query = searchTerm.toLowerCase().trim();
        if (!query) return true;
        return (
            prod.name.toLowerCase().includes(query) ||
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
                            onClick={() => setActiveDetailId(null)}
                        >
                            ← Back to Catalog
                        </button>
                        
                        <div className="detail-layout">
                            <div className="detail-image-box">
                                <img src={activeProduct.image} alt={activeProduct.name} className="detail-main-image" loading="lazy" />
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
                                    <span className="price-label">Reference Cost:</span>
                                    <span className="price-val">
                                        ￥<span className="price-number">{activeSpec.price}</span> <small className="price-unit">/ {activeSpec.qty}</small>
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
            <section className="page-hero">
                <div className="section-container">
                    <span className="badge">CATALOG</span>
                    <h1 className="page-title">Peptide Catalog</h1>
                    <p className="page-subtitle">
                        HPLC-validated active peptides (&gt;99% purity) for R&D and health preservation.
                    </p>
                </div>
            </section>

            <section className="products-showcase">
                <div className="section-container">
                    
                    {/* Catalog Search & Referral Toolbar */}
                    <div className="catalog-toolbar">
                        <div className="search-bar-wrapper">
                            <svg className="search-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="11" cy="11" r="8"></circle>
                                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                            </svg>
                            <input 
                                type="text" 
                                className="catalog-search-input" 
                                placeholder="Search by name, code, category..." 
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <button type="button" className="btn btn-secondary btn-generate-ref" onClick={handleGenerateInvite}>
                            🔗 Generate Invite Link
                        </button>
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
                                            onClick={() => setActiveDetailId(prod.id)}
                                            style={{ cursor: 'pointer' }}
                                            title="Click to view details"
                                        >
                                            <img src={prod.image} alt={`${prod.name} ${prod.chemical}`} className="product-card-image" loading="lazy" />
                                        </div>
                                        <div className="product-header">
                                            <span className="product-purity">{prod.purity}</span>
                                            <a href="#/quality" className="coa-passed-badge" title="Click to verify Batch COA">✓ Passed COA</a>
                                        </div>
                                        <h3 
                                            className="product-name compact-title"
                                            onClick={() => setActiveDetailId(prod.id)}
                                            style={{ cursor: 'pointer' }}
                                        >
                                            {prod.name} <span className="product-chemical">{prod.chemical}</span>
                                        </h3>
                                        
                                        <div className="product-actions-block compact-actions" style={{ marginTop: '12px' }}>
                                            <div className="spec-selector-wrapper">
                                                <div className="spec-selector">
                                                    {prod.specs.map((spec, idx) => (
                                                        <button 
                                                            key={idx}
                                                            type="button" 
                                                            className={`spec-btn ${activeSpecIndex === idx ? 'active' : ''}`}
                                                            onClick={() => handleSpecChange(prod.id, idx)}
                                                        >
                                                            {spec.qty}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                        
                                        <div className="product-price-row compact-price">
                                            <span className="price-label">Price:</span>
                                            <span className="price-val">
                                                ￥<span className="price-number">{activeSpec.price}</span> <small className="price-unit">/ {activeSpec.qty}</small>
                                            </span>
                                        </div>
                                        
                                        <div className="product-footer compact-footer" style={{ display: 'flex', gap: '8px' }}>
                                            <button 
                                                type="button"
                                                className="btn btn-primary" 
                                                style={{ flex: 1, padding: '6px 10px', fontSize: '0.8rem' }}
                                                onClick={() => addToCart(prod, activeSpec)}
                                            >
                                                Add
                                            </button>
                                            <button 
                                                type="button"
                                                className="btn btn-secondary" 
                                                style={{ flex: 1, padding: '6px 10px', fontSize: '0.8rem' }}
                                                onClick={() => setActiveDetailId(prod.id)}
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
                        <a href="#/custom" className="btn btn-secondary">Custom Synthesis</a>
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
