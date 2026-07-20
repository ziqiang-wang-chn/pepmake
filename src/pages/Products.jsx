import React, { useState, useEffect } from 'react';
import InquiryModal from '../components/InquiryModal';

const productData = [
    {
        id: 'epitalon',
        name: '细胞生机多肽',
        chemical: 'Epitalon',
        purity: '99.2% Purity',
        badge: 'Cellular Lifespan & Telomeres',
        slogan: '“Awaken your telomere activity, reshaping baseline cellular vitality.”',
        desc: 'By supporting the stable maintenance of your chromosome telomere lengths, it helps delay aging processes, optimize deep sleep architecture, and assist immune defense performance.',
        image: '/images/epitalon_vial.png',
        tags: ['Telomerase Activation', 'Deep Repair', 'Cellular Regeneration'],
        specs: [
            { qty: '10mg', price: '499' },
            { qty: '50mg', price: '1999' },
            { qty: '100mg', price: '3499' }
        ]
    },
    {
        id: 'bpc157',
        name: '机体自愈多肽',
        chemical: 'BPC-157',
        purity: '99.5% Purity',
        badge: 'Self-Healing & Repair',
        slogan: '“Accelerate cellular self-healing, shortening recovery cycles.”',
        desc: 'Focused on promoting angiogenesis and cellular reconstruction in your tendons, ligaments, and mucosal tissues. Whether recovering from high-intensity workouts or daily repair, it returns your body to its peak.',
        image: '/images/bpc157_vial.png',
        tags: ['Angiogenesis', 'Athletic Recovery', 'Tissue Repair'],
        specs: [
            { qty: '10mg', price: '599' },
            { qty: '50mg', price: '2399' },
            { qty: '100mg', price: '4199' }
        ]
    },
    {
        id: 'ghkcu',
        name: '蓝铜胜肽',
        chemical: 'GHK-Cu',
        purity: '99.0% Purity',
        badge: 'Collagen Awakening',
        slogan: '“Stimulate collagen synthesis, smoothing signs of aging.”',
        desc: 'Regulating collagen and elastin synthesis deep within your skin. Rebuilding epidermal barrier function, strengthening natural defenses against environmental oxidative stress, and restoring elasticity.',
        image: '/images/ghkcu_vial.png',
        tags: ['Collagen Stimulation', 'Anti-Wrinkle', 'Barrier Reconstruction'],
        specs: [
            { qty: '5g', price: '1,299' },
            { qty: '25g', price: '5,499' },
            { qty: '100g', price: '18,999' }
        ]
    },
    {
        id: 'research',
        name: '前沿研发多肽库',
        chemical: 'Research Peptides',
        purity: '99.8% Purity',
        badge: 'In Stock',
        slogan: '“Accelerate frontier discoveries: high-purity GLP-1 and reference peptides available.”',
        desc: 'Shipped instantly to guarantee your project schedules are not delayed. Featuring Semaglutide, Tirzepatide, Retatrutide, and other reference materials with strictly verified high purity.',
        image: '/images/research_vial.png',
        tags: ['Frontier R&D', 'Ready to Ship', 'High-Purity Reference'],
        specs: [
            { qty: '10mg', price: '680' },
            { qty: '50mg', price: '2680' },
            { qty: '100mg', price: '4680' }
        ]
    }
];

export default function Products() {
    const [selectedSpecs, setSelectedSpecs] = useState({
        epitalon: 0,
        bpc157: 0,
        ghkcu: 0,
        research: 0
    });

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
        // Keep Chinese product names as requested: "其中产品页的产品名称不需要翻译"
        setModalProduct(`${product.name} (${product.chemical})`);
        setModalQty(selectedQty);
        setIsModalOpen(true);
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
                        p => p.chemical.toLowerCase() === productQuery.toLowerCase() || 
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

    return (
        <>
            <section className="page-hero">
                <div className="section-container">
                    <span className="badge">STANDARD CATALOG</span>
                    <h1 className="page-title">Your Standard Peptide Catalog</h1>
                    <p className="page-subtitle">
                        We have refined a high-end catalog of HPLC-validated active peptides. Purity is strictly kept above 99%, satisfying your needs from daily longevity activation to precise experimental validations.
                    </p>
                </div>
            </section>

            <section className="products-showcase">
                <div className="section-container">
                    <div className="products-grid">
                        {productData.map((prod) => {
                            const activeSpecIndex = selectedSpecs[prod.id] || 0;
                            const activeSpec = prod.specs[activeSpecIndex];
                            
                            return (
                                <div key={prod.id} className="product-card">
                                    <div className="product-image-wrapper">
                                        <img src={prod.image} alt={`${prod.name} ${prod.chemical}`} className="product-card-image" />
                                    </div>
                                    <div className="product-header">
                                        <span className="product-purity">{prod.purity}</span>
                                        <span className="product-badge">{prod.badge}</span>
                                    </div>
                                    <h3 className="product-name">
                                        {prod.name} <span className="product-chemical">{prod.chemical}</span>
                                    </h3>
                                    <p className="product-slogan">{prod.slogan}</p>
                                    <p className="product-desc">{prod.desc}</p>
                                    
                                    <div className="product-actions-block">
                                        <div className="product-effect-tags">
                                            {prod.tags.map((tag, idx) => (
                                                <span key={idx} className="effect-tag">{tag}</span>
                                            ))}
                                        </div>
                                        
                                        <div className="spec-selector-wrapper">
                                            <label className="spec-selector-label">Select your specification:</label>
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
                                    
                                    <div className="product-price-row">
                                        <span className="price-label">Current Specification Price:</span>
                                        <span className="price-val">
                                            ￥<span className="price-number">{activeSpec.price}</span> <small className="price-unit">/ {activeSpec.qty}</small>
                                        </span>
                                    </div>
                                    
                                    <div className="product-footer">
                                        <button 
                                            type="button"
                                            className="btn btn-primary btn-card-action" 
                                            onClick={() => handleInquiryClick(prod, activeSpec.qty)}
                                        >
                                            Get Your Order Scheme
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    
                    <div className="product-bottom-cta">
                        <p>Can't find your specific custom peptide sequence?</p>
                        <a href="#/custom" className="btn btn-secondary">Go to Custom Synthesis</a>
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
