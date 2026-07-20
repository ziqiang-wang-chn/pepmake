import React, { useState, useEffect } from 'react';
import InquiryModal from '../components/InquiryModal';

const productData = [
    {
        id: 'epitalon',
        name: '细胞生机多肽',
        chemical: 'Epitalon',
        purity: '99.2% Purity',
        badge: '细胞寿命与端粒',
        slogan: '“焕活你的端粒活性，重塑机体的年轻动力。”',
        desc: '通过支持你染色体端粒长度的稳定维持，帮助你延缓细胞老化进程，优化你的深层睡眠结构，并辅助提升你机体的免疫御防表现。',
        image: '/images/epitalon_vial.png',
        tags: ['端粒酶激活', '深层修护', '细胞延衰'],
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
        badge: '自愈与修护',
        slogan: '“加速你的细胞自愈，缩短你的恢复周期。”',
        desc: '专注于促进你的肌腱、韧带及组织粘膜部位的血管新生与细胞重建。无论是高强度运动后的机能复原，还是日常受损修护，它都能让你的身体快速重回巅峰。',
        image: '/images/bpc157_vial.png',
        tags: ['血管新生', '运动复原', '组织修复'],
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
        badge: '胶原唤醒',
        slogan: '“激发你的胶原新生，平滑你的肌肤岁月痕迹。”',
        desc: '调节你皮肤深层的胶原蛋白与弹性纤维合成。修复你的表皮屏障功能，增强你肌肤对抗外界自由基损伤的天然抵御力，唤醒你的光泽与弹性。',
        image: '/images/ghkcu_vial.png',
        tags: ['胶原刺激', '紧致抗皱', '屏障重建'],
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
        badge: '现货库存',
        slogan: '“加速你的前沿探索：提供包括高纯度 GLP-1 等前沿研发多肽。”',
        desc: '即时发货，保障你的实验室进度不受积压。包含 Semaglutide、Tirzepatide、Retatrutide 等热门多肽，以经过严格验证的超高纯度，助力你的项目验证。',
        image: '/images/research_vial.png',
        tags: ['前沿研发', '现货速发', '高纯对照'],
        specs: [
            { qty: '10mg', price: '680' },
            { qty: '50mg', price: '2680' },
            { qty: '100mg', price: '4680' }
        ]
    }
];

export default function Products() {
    // 存储每个多肽卡片当前选中的规格索引，默认都是第0项
    const [selectedSpecs, setSelectedSpecs] = useState({
        epitalon: 0,
        bpc157: 0,
        ghkcu: 0,
        research: 0
    });

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalProduct, setModalProduct] = useState('');
    const [modalQty, setModalQty] = useState('');

    // 点击规格按钮
    const handleSpecChange = (productId, index) => {
        setSelectedSpecs(prev => ({
            ...prev,
            [productId]: index
        }));
    };

    // 唤起询价弹窗
    const handleInquiryClick = (product, selectedQty) => {
        setModalProduct(`${product.name} (${product.chemical})`);
        setModalQty(selectedQty);
        setIsModalOpen(true);
    };

    // 监测 hash 中的查询参数，支持跨页面挑战弹窗
    useEffect(() => {
        const checkHashParams = () => {
            const hash = window.location.hash;
            if (hash.includes('?')) {
                const queryString = hash.split('?')[1];
                const params = new URLSearchParams(queryString);
                const productQuery = params.get('product');
                
                if (productQuery) {
                    // 模糊匹配产品 chemical 或 name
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
        // 监听 hash 改变以防在当前页重定向
        window.addEventListener('hashchange', checkHashParams);
        return () => window.removeEventListener('hashchange', checkHashParams);
    }, [selectedSpecs]);

    return (
        <>
            {/* 产品页首屏 */}
            <section className="page-hero">
                <div className="section-container">
                    <span className="badge">STANDARD CATALOG</span>
                    <h1 className="page-title">你的标准多肽产品目录</h1>
                    <p className="page-subtitle">
                        我们为你精心提炼出一系列经过HPLC验证的成熟活性多肽。纯度标准严格维持在 99% 以上，满足你从日常抗衰机能激活到实验项目精准验证的一切用途。
                    </p>
                </div>
            </section>

            {/* 产品展示网格 */}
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
                                        {/* 核心功效作用标签 */}
                                        <div className="product-effect-tags">
                                            {prod.tags.map((tag, idx) => (
                                                <span key={idx} className="effect-tag">{tag}</span>
                                            ))}
                                        </div>
                                        
                                        {/* 规格按钮选择器 */}
                                        <div className="spec-selector-wrapper">
                                            <label className="spec-selector-label">选择你的规格:</label>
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
                                        <span className="price-label">当前规格参考:</span>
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
                                            获取你的订购方案
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    
                    <div className="product-bottom-cta">
                        <p>没有找到你专属的特殊多肽序列？</p>
                        <a href="#/custom" className="btn btn-secondary">进入定制多肽页面</a>
                    </div>
                </div>
            </section>

            {/* 询价弹窗 */}
            <InquiryModal 
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                productName={modalProduct}
                selectedQty={modalQty}
            />
        </>
    );
}
