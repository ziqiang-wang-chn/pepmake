import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import CountryFlagSVG from '../components/CountryFlagSVG';
import '../styles/pages/home.css';

/** Renders children only when scrolled near the viewport (300px threshold). */
function LazySection({ children, minHeight = '400px' }) {
    const [visible, setVisible] = useState(false);
    const sentinelRef = useRef(null);

    useEffect(() => {
        const el = sentinelRef.current;
        if (!el) return;
        const obs = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setVisible(true);
                    obs.disconnect();
                }
            },
            { rootMargin: '300px' }
        );
        obs.observe(el);
        return () => obs.disconnect();
    }, []);

    if (visible) return children;
    return <div ref={sentinelRef} style={{ minHeight, width: '100%' }} aria-hidden="true" />;
}

const processSteps = [
    {
        title: "Solid-phase Synthesis",
        subtitle: "Fmoc chain assembly & cleavage",
        desc: "Fmoc synthesis → TFA cleavage → Crude washing → Analytical HPLC check.",
        features: ["Fmoc solid-phase synthesis", "TFA cleavage & crude washing"]
    },
    {
        title: "Prep-HPLC Purification",
        subtitle: "Preparative column separation",
        desc: "C18 column separation → Pure fraction collection → Purity re-test → Desalting concentration.",
        features: ["C18 RP chromatography", "High-purity fractions collection"]
    },
    {
        title: "Sterile Filtration & Filling",
        subtitle: "0.22μm filtration & laminar filling",
        desc: "Lyoprotectant reconstitution → 0.1μm endotoxin filtration + 0.22μm sterile filtration → Class 100 filling.",
        features: ["0.22μm sterile membrane", "Class 100 laminar flow filling"]
    },
    {
        title: "Vacuum Lyophilization",
        subtitle: "Cryogenic freeze-drying & stoppering",
        desc: "Cryogenic pre-freezing → Primary sublimation drying → Secondary desorption drying → Vacuum nitrogen stoppering.",
        features: ["Cryogenic sublimation drying", "Vacuum in-situ stoppering"]
    },
    {
        title: "Final QC & Sealing",
        subtitle: "Aluminum sealing & QC release",
        desc: "Aluminum cap crimping → Full QC testing (Purity / Moisture / Endotoxin / Bio-burden) → Sterile light inspection.",
        features: ["Aluminum cap crimping", "Full endotoxin & purity check"]
    }
];

const partnerData = [
    {
        id: 'carlos',
        name: 'Ing. Carlos Ortiz',
        title: 'Latin America Regional Partner',
        code: 'PY',
        country: 'Paraguay',
        region: 'Latin America (LATAM)',
        avatar: '/images/carlos_avatar.webp',
        desc: 'Securing zero-tariff customs routes, handling local logistics, and providing direct Spanish scientific advisory.',
        caps: ['🛡️ Customs Guarantee', '📦 Local Dispatch', '💬 Spanish Advisor'],
        email: 'paraguay@pepmake.com',
        linkedin: 'https://linkedin.com'
    },
    {
        id: 'sarah',
        name: 'Dr. Sarah Jenkins',
        title: 'North America Partner',
        code: 'US',
        country: 'United States',
        region: 'North America (NA)',
        avatar: '/images/sarah_avatar.webp',
        desc: 'Advising on FDA customs import declarations, managing corporate B2B procurement, and cold-chain transport setup.',
        caps: ['📄 FDA Compliance', '💼 Corporate B2B', '❄️ Cold-chain Lead'],
        email: 'sarah.j@pepmake.com',
        linkedin: 'https://linkedin.com'
    },
    {
        id: 'oliver',
        name: 'Dr. Oliver Brooks',
        title: 'Europe Regional Partner',
        code: 'GB',
        country: 'United Kingdom',
        region: 'Europe (UK & EU)',
        avatar: '/images/oliver_avatar.webp',
        desc: 'Guiding custom peptide reconstitution and solubility, and direct regional after-sales dispute resolution.',
        caps: ['📖 Reconstitution Guide', '🤝 Direct After-sales', '🇪🇺 GDPR Secured'],
        email: 'europe@pepmake.com',
        linkedin: 'https://linkedin.com'
    },
    {
        id: 'hiroshi',
        name: 'Dr. Hiroshi Tanaka',
        title: 'Asia-Pacific Partner',
        code: 'JP',
        country: 'Japan',
        region: 'Asia-Pacific (APAC)',
        avatar: '/images/carlos_avatar.webp',
        desc: 'PMDA clearance guidance, Tokyo cold-chain warehousing, and direct Japanese B2B procurement support.',
        caps: ['🇯🇵 PMDA Clearance', '⚡ APAC Logistics', '💬 Japanese Advisor'],
        email: 'japan@pepmake.com',
        linkedin: 'https://linkedin.com'
    },
    {
        id: 'elena',
        name: 'Dr. Elena Rostova',
        title: 'Central Europe Partner',
        code: 'DE',
        country: 'Germany',
        region: 'Central Europe (DE/AT/CH)',
        avatar: '/images/sarah_avatar.webp',
        desc: 'Managing EU REACH regulatory documentation, Frankfurt laboratory dispatch, and German technical support.',
        caps: ['🇪🇺 REACH Compliance', '🔬 Lab Grade Dispatch', '🇩🇪 German Advisory'],
        email: 'germany@pepmake.com',
        linkedin: 'https://linkedin.com'
    },
    {
        id: 'mateo',
        name: 'Dr. Mateo Rossi',
        title: 'Southern Europe Partner',
        code: 'IT',
        country: 'Italy',
        region: 'Southern Europe (IT/ES/GR)',
        avatar: '/images/oliver_avatar.webp',
        desc: 'Custom peptide HPLC analytical review, Italian customs clearance, and Mediterranean logistics coordination.',
        caps: ['📊 HPLC Review', '🛃 Customs Transit', '🇮🇹 Italian Support'],
        email: 'italy@pepmake.com',
        linkedin: 'https://linkedin.com'
    },
    {
        id: 'chen',
        name: 'Dr. Chen Wei',
        title: 'Southeast Asia Partner',
        code: 'SG',
        country: 'Singapore',
        region: 'Southeast Asia (SEA)',
        avatar: '/images/carlos_avatar.webp',
        desc: 'Managing HSA import permits, Singapore hub logistics, and bio-tech research team procurement.',
        caps: ['🇸🇬 HSA Clearance', '✈️ SEA Hub Delivery', '🔬 R&D Support'],
        email: 'singapore@pepmake.com',
        linkedin: 'https://linkedin.com'
    },
    {
        id: 'amara',
        name: 'Dr. Amara Diallo',
        title: 'Middle East Partner',
        code: 'AE',
        country: 'United Arab Emirates',
        region: 'Middle East (GCC)',
        avatar: '/images/sarah_avatar.webp',
        desc: 'Dubai freezone customs clearance, temperature-controlled transit, and Arabic scientific consultation.',
        caps: ['🇦🇪 Dubai Freezone', '❄️ Thermal Transit', '💬 Arabic Support'],
        email: 'uae@pepmake.com',
        linkedin: 'https://linkedin.com'
    }
];

const standardCards = [
    { image: "/r2/chejian/chejian-2.webp" },
    { image: "/r2/chejian/chejian-3.webp" },
    { image: "/r2/chejian/chejian-4.webp" }
];

const hotProductsData = [
    {
        id: 'bpc-157',
        name: 'BPC-157 Research Kit',
        chemical: 'Pentadecapeptide',
        purity: '99.2%',
        image: '/product/bpc-157.webp',
        specs: [
            { qty: '5mg/vial x 10 vials', price: 230.00 },
            { qty: '10mg/vial x 10 vials', price: 390.00 }
        ]
    },
    {
        id: 'retatrutide',
        name: 'Retatrutide Triple Agonist',
        chemical: 'GIP/GLP-1/GCGR Co-Agonist',
        purity: '99.7%',
        image: '/product/rt20.webp',
        specs: [
            { qty: '10mg/vial x 10 vials', price: 880.00 },
            { qty: '20mg/vial x 10 vials', price: 1560.00 }
        ]
    },
    {
        id: 'semaglutide',
        name: 'Semaglutide GLP-1 Kit',
        chemical: 'GLP-1 Receptor Agonist',
        purity: '99.5%',
        image: '/product/sm5.webp',
        specs: [
            { qty: '5mg/vial x 10 vials', price: 340.00 },
            { qty: '10mg/vial x 10 vials', price: 590.00 }
        ]
    }
];

const feedbackImages = [1,2,3,4,5,6,7,8,9].map(i => `/r2/feedback/${i}-watermarked.webp`);

export default function Home({ addToCart, showToast, checkoutNow }) {
    const navigate = useNavigate();
    const [activeStep, setActiveStep] = useState(0);
    const [activeSlide, setActiveSlide] = useState(0);
    const [partnerIndex, setPartnerIndex] = useState(0);
    const [partnerTouchStartX, setPartnerTouchStartX] = useState(0);
    const [partnerIsDragging, setPartnerIsDragging] = useState(false);
    const [partners, setPartners] = useState(partnerData);
    const partnerDragStartX = useRef(0);
    const chartRef = useRef(null);
    const chartObserverRef = useRef(null);
    const heroCardRef = useRef(null);
    const [lightboxImage, setLightboxImage] = useState(null);

    // Callback ref: fires when the chart element mounts (including after LazySection renders it).
    // Creates an IntersectionObserver immediately on DOM attachment to trigger the draw animation.
    const onChartMount = useCallback((node) => {
        // Cleanup previous observer
        if (chartObserverRef.current) {
            chartObserverRef.current.disconnect();
            chartObserverRef.current = null;
        }
        chartRef.current = node;
        if (!node) return;

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('animate');
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.15 }
        );
        observer.observe(node);
        chartObserverRef.current = observer;
    }, []);

    // Cleanup observer on unmount
    useEffect(() => {
        return () => {
            if (chartObserverRef.current) {
                chartObserverRef.current.disconnect();
            }
        };
    }, []);

    const [realProducts, setRealProducts] = useState(hotProductsData.slice(0, 3));
    const [hotSelectedSpecs, setHotSelectedSpecs] = useState({});

    // Requirement 2: Fetch 3 real products data from D1 database table (/api/products)
    useEffect(() => {
        fetch('/api/products')
            .then(res => res.json())
            .then(data => {
                if (data && data.success && Array.isArray(data.products) && data.products.length > 0) {
                    setRealProducts(data.products.slice(0, 3));
                }
            })
            .catch(err => {
                console.warn("Failed to fetch real DB products for Home, using fallback:", err);
            });
    }, []);

    // Fetch regional partners from D1
    useEffect(() => {
        fetch('/api/regional-partners')
            .then(res => res.json())
            .then(data => {
                if (data && data.success && Array.isArray(data.partners) && data.partners.length > 0) {
                    setPartners(data.partners);
                }
            })
            .catch(err => {
                console.warn("Failed to fetch regional partners, using fallback:", err);
            });
    }, []);

    const handleHeroMouseMove = (e) => {
        if (!heroCardRef.current) return;
        const rect = heroCardRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        const rotateX = (-y / rect.height) * 12;
        const rotateY = (x / rect.width) * 12;
        heroCardRef.current.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale(1.02)`;
        heroCardRef.current.style.transition = 'transform 0.1s ease-out';
    };

    const handleHeroMouseLeave = () => {
        if (!heroCardRef.current) return;
        heroCardRef.current.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)';
        heroCardRef.current.style.transition = 'transform 0.5s ease-out';
    };

    // Auto-advance partner carousel slowly
    useEffect(() => {
        const timer = setInterval(() => {
            setPartnerIndex(prev => (prev + 1) % partners.length);
        }, 5500);
        return () => clearInterval(timer);
    }, []);

    const nextPartner = () => setPartnerIndex(prev => (prev + 1) % partners.length);
    const prevPartner = () => setPartnerIndex(prev => (prev - 1 + partners.length) % partners.length);

    const handlePartnerTouchStart = (e) => {
        setPartnerTouchStartX(e.touches[0].clientX);
    };

    const handlePartnerTouchEnd = (e) => {
        const diff = partnerTouchStartX - e.changedTouches[0].clientX;
        if (diff > 40) nextPartner();
        else if (diff < -40) prevPartner();
    };

    const handlePartnerMouseDown = (e) => {
        setPartnerIsDragging(true);
        partnerDragStartX.current = e.clientX;
    };

    const handlePartnerMouseUp = (e) => {
        if (!partnerIsDragging) return;
        setPartnerIsDragging(false);
        const diff = partnerDragStartX.current - e.clientX;
        if (diff > 40) nextPartner();
        else if (diff < -40) prevPartner();
    };

    const handleHotSpecChange = (prodId, index) => {
        setHotSelectedSpecs(prev => ({ ...prev, [prodId]: index }));
    };

    useEffect(() => {
        const interval = setInterval(() => {
            setActiveStep((prev) => (prev + 1) % processSteps.length);
        }, 6000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        const slideInterval = setInterval(() => {
            setActiveSlide((prev) => (prev + 1) % standardCards.length);
        }, 4000);
        return () => clearInterval(slideInterval);
    }, []);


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

    const renderActiveSVG = () => {
        if (activeStep === 0) {
            // Synthesis
            return (
                <svg className="process-svg" viewBox="0 0 300 200" xmlns="http://www.w3.org/2000/svg">
                    <g className="spps-animation">
                        <circle cx="70" cy="100" r="28" fill="#1e293b" stroke="#334155" strokeWidth="2" />
                        <text x="70" y="104" textAnchor="middle" fill="#94a3b8" fontSize="10" fontWeight="bold">RESIN</text>
                        <line x1="98" y1="100" x2="140" y2="100" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="3 3" />
                        <g className="chain-beads">
                            <circle cx="150" cy="100" r="12" fill="#ffffff" stroke="#0ea5e9" strokeWidth="2" />
                            <text x="150" y="104" textAnchor="middle" fill="#0ea5e9" fontSize="10" fontWeight="bold">P</text>
                            <line x1="162" y1="100" x2="188" y2="100" stroke="#cbd5e1" strokeWidth="2" />
                            <circle cx="200" cy="100" r="12" fill="#ffffff" stroke="#0d9488" strokeWidth="2" />
                            <text x="200" y="104" textAnchor="middle" fill="#0d9488" fontSize="10" fontWeight="bold">E</text>
                        </g>
                        <g className="incoming-bead">
                            <circle cx="260" cy="70" r="12" fill="#ffffff" stroke="#0ea5e9" strokeWidth="2" className="spps-incoming-circle" />
                            <text x="260" y="74" textAnchor="middle" fill="#0ea5e9" fontSize="10" fontWeight="bold" className="spps-incoming-text">P</text>
                            <line x1="248" y1="78" x2="220" y2="92" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="2 2" className="spps-incoming-line" />
                        </g>
                    </g>
                </svg>
            );
        } else if (activeStep === 1) {
            // Purification
            return (
                <svg className="process-svg" viewBox="0 0 300 200" xmlns="http://www.w3.org/2000/svg">
                    <g className="hplc-column-animation">
                        <rect x="70" y="40" width="160" height="40" rx="4" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
                        <line x1="70" y1="60" x2="230" y2="60" stroke="#f1f5f9" strokeWidth="36" strokeLinecap="round" opacity="0.3" />
                        <text x="150" y="64" textAnchor="middle" fill="#64748b" fontSize="10" fontWeight="bold" letterSpacing="0.05em">C18 STATIONARY PHASE</text>
                        <path d="M 40 60 L 70 60" stroke="#94a3b8" strokeWidth="2.5" />
                        <path d="M 230 60 L 260 60 L 260 130" fill="none" stroke="#0d9488" strokeWidth="2.5" className="hplc-outflow" />
                        <circle cx="100" cy="50" r="4" fill="#ef4444" className="hplc-impurity-1" />
                        <circle cx="130" cy="70" r="4" fill="#94a3b8" className="hplc-impurity-2" />
                        <circle cx="180" cy="55" r="5" fill="#0d9488" className="hplc-pure-1" />
                        <circle cx="210" cy="62" r="5" fill="#0d9488" className="hplc-pure-2" />
                        <rect x="240" y="130" width="40" height="45" rx="3" fill="#ffffff" stroke="#334155" strokeWidth="2" />
                        <path d="M 240 150 L 280 150 L 280 175 L 240 175 Z" fill="rgba(13, 148, 136, 0.1)" />
                        <text x="260" y="145" textAnchor="middle" fill="#0d9488" fontSize="8" fontWeight="bold">99%+</text>
                    </g>
                </svg>
            );
        } else if (activeStep === 2) {
            // Sterile filtration & filling
            return (
                <svg className="process-svg" viewBox="0 0 300 200" xmlns="http://www.w3.org/2000/svg">
                    <g className="sterile-fill-animation">
                        <line x1="80" y1="20" x2="80" y2="180" stroke="#0ea5e9" strokeWidth="1" strokeDasharray="4 4" opacity="0.3" />
                        <line x1="120" y1="20" x2="120" y2="180" stroke="#0ea5e9" strokeWidth="1" strokeDasharray="4 4" opacity="0.3" />
                        <line x1="180" y1="20" x2="180" y2="180" stroke="#0ea5e9" strokeWidth="1" strokeDasharray="4 4" opacity="0.3" />
                        <line x1="220" y1="20" x2="220" y2="180" stroke="#0ea5e9" strokeWidth="1" strokeDasharray="4 4" opacity="0.3" />

                        <rect x="142" y="30" width="16" height="40" fill="#334155" rx="1" />
                        <line x1="150" y1="70" x2="150" y2="80" stroke="#cbd5e1" strokeWidth="3" />

                        <circle cx="150" cy="85" r="4.5" fill="#0ea5e9" className="filling-droplet" />

                        <rect x="130" y="120" width="40" height="50" rx="3" fill="#ffffff" stroke="#334155" strokeWidth="2" />
                        <path d="M 131 150 L 169 150 L 169 169 L 131 169 Z" fill="rgba(14, 165, 233, 0.15)" />
                        <text x="150" y="145" textAnchor="middle" fill="#0ea5e9" fontSize="8" fontWeight="bold">STERILE</text>
                    </g>
                </svg>
            );
        } else if (activeStep === 3) {
            // Vacuum Lyophilization
            return (
                <svg className="process-svg" viewBox="0 0 300 200" xmlns="http://www.w3.org/2000/svg">
                    <g className="lyo-chamber-animation">
                        <rect x="80" y="25" width="140" height="150" rx="8" fill="none" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="4 4" />

                        <rect x="130" y="100" width="40" height="60" rx="4" fill="#ffffff" stroke="#334155" strokeWidth="2" />
                        <path d="M 132 145 C 140 142, 160 142, 168 145 L 168 158 L 132 158 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />

                        <circle cx="140" cy="122" r="2.5" fill="#0ea5e9" className="lyo-sublime-1" />
                        <circle cx="160" cy="117" r="2.5" fill="#0ea5e9" className="lyo-sublime-2" />
                        <circle cx="150" cy="100" r="2.5" fill="#0ea5e9" className="lyo-sublime-3" />

                        <rect x="134" y="65" width="32" height="12" rx="2" fill="#64748b" className="lyo-stopper" />

                        <text x="95" y="45" fill="#ef4444" fontSize="8" fontWeight="bold">VACUUM: &lt;0.05mbar</text>
                    </g>
                </svg>
            );
        } else {
            // Quality release, capped vial, and checklist
            return (
                <svg className="process-svg" viewBox="0 0 300 200" xmlns="http://www.w3.org/2000/svg">
                    <g className="final-qc-animation">
                        <rect x="90" y="80" width="40" height="70" rx="4" fill="#ffffff" stroke="#334155" strokeWidth="2" />
                        <rect x="93" y="70" width="34" height="12" rx="2" fill="#94a3b8" stroke="#64748b" strokeWidth="1" />
                        <line x1="93" y1="76" x2="127" y2="76" stroke="#475569" strokeWidth="1" />

                        <rect x="160" y="55" width="100" height="90" rx="6" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />

                        <circle cx="178" cy="75" r="5" fill="none" stroke="#cbd5e1" strokeWidth="1.5" />
                        <path d="M 174 75 L 177 78 L 182 72" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" className="qc-check-tick-1" />
                        <text x="192" y="78" fill="#64748b" fontSize="8" fontWeight="bold">Purity &gt; 99%</text>

                        <circle cx="178" cy="100" r="5" fill="none" stroke="#cbd5e1" strokeWidth="1.5" />
                        <path d="M 174 100 L 177 103 L 182 97" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" className="qc-check-tick-2" />
                        <text x="192" y="103" fill="#64748b" fontSize="8" fontWeight="bold">Endotoxin Free</text>

                        <circle cx="178" cy="125" r="5" fill="none" stroke="#cbd5e1" strokeWidth="1.5" />
                        <path d="M 174 125 L 177 128 L 182 122" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" className="qc-check-tick-3" />
                        <text x="192" y="128" fill="#64748b" fontSize="8" fontWeight="bold">Sealed Release</text>
                    </g>
                </svg>
            );
        }
    };

    return (
        <>
            <Helmet>
                <title>PEPMAKE | Premium Peptides &amp; Custom Synthesis — Research-Grade Quality</title>
                <meta name="description" content="Premium research peptides of uncompromised purity (99%+). HPLC &amp; Mass Spectrometry verified. Custom synthesis, GMP-grade lyophilized powders. Serving researchers worldwide." />
                <meta name="keywords" content="peptides, BPC-157, TB-500, Semaglutide, Tirzepatide, custom peptide synthesis, research peptides, HPLC verified" />
                <link rel="canonical" href="https://pepmake.pages.dev/" />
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
                                High-Purity Custom Peptide Synthesis<br />
                                <span className="text-accent">&amp; Research Peptides (99%+ Purity)</span>
                            </h1>
                            <p className="hero-subtitle">
                                Automated Fmoc SPPS synthesis, batch-certified by analytical HPLC &amp; ESI-MS mass spectrometry. High-purity bio-chemical compounds engineered for laboratory discovery.
                            </p>
                            <div className="hero-actions">
                                <Link to="/products" className="btn btn-primary">Browse Peptides</Link>
                                <Link to="/custom" className="btn btn-secondary">Custom Synthesis</Link>
                            </div>
                            <div className="hero-features">
                                <div className="hero-feature-item">
                                    <span className="feature-num">99%+</span>
                                    <span className="feature-label">Purity committed</span>
                                </div>
                                <div className="hero-feature-item">
                                    <span className="feature-num">HPLC</span>
                                    <span className="feature-label">Report attached</span>
                                </div>
                                <div className="hero-feature-item">
                                    <span className="feature-num">24h</span>
                                    <span className="feature-label">Assessment response</span>
                                </div>
                                <div className="hero-feature-item">
                                    <span className="feature-num">100%</span>
                                    <span className="feature-label">Refund if substandard</span>
                                </div>
                            </div>
                        </div>

                        {/* Right Column: Realistic PEPMAKE Research Kit Photo & Floating Tech Badges with 3D Tilt Effect */}
                        <div className="hero-visual">
                            <div 
                                ref={heroCardRef}
                                className="hero-3d-card"
                                onMouseMove={handleHeroMouseMove}
                                onMouseLeave={handleHeroMouseLeave}
                                style={{
                                    cursor: 'pointer',
                                    transformStyle: 'preserve-3d',
                                    transition: 'transform 0.5s ease-out'
                                }}
                            >
                                <div className="hero-3d-glow-ring"></div>
                                <picture>
                                    <source srcSet="/images/hero_pepmake_lab_kit.webp" type="image/webp" />
                                    <img
                                        src="/images/hero_pepmake_lab_kit.png"
                                        alt="PEPMAKE Authentic Research Peptide Kit Box with HPLC 99.8% Certified Vials"
                                        className="hero-3d-img"
                                        width="600"
                                        height="600"
                                        fetchPriority="high"
                                        loading="eager"
                                        decoding="async"
                                    />
                                </picture>
                                
                                {/* Floating High-Tech Badges with Cyan Glow Borders */}
                                <div 
                                    className="hero-badge badge-top-left"
                                    style={{
                                        border: '1px solid var(--accent-color)',
                                        boxShadow: '0 4px 16px rgba(13, 148, 136, 0.35)',
                                        backgroundColor: 'rgba(15, 23, 42, 0.9)',
                                        backdropFilter: 'blur(6px)'
                                    }}
                                >
                                    <span className="badge-pulse"></span>
                                    <span style={{ color: '#ffffff', fontWeight: 700 }}>🔬 PEPMAKE® Certified 99.82%</span>
                                </div>
                                <div 
                                    className="hero-badge badge-center-right"
                                    style={{
                                        border: '1px solid var(--accent-color)',
                                        boxShadow: '0 4px 16px rgba(13, 148, 136, 0.35)',
                                        backgroundColor: 'rgba(15, 23, 42, 0.9)',
                                        backdropFilter: 'blur(6px)'
                                    }}
                                >
                                    <span style={{ color: '#ffffff', fontWeight: 700 }}>🧪 10 Vials / Kit Pack</span>
                                </div>
                                <div 
                                    className="hero-badge badge-bottom-left"
                                    style={{
                                        border: '1px solid var(--accent-color)',
                                        boxShadow: '0 4px 16px rgba(13, 148, 136, 0.35)',
                                        backgroundColor: 'rgba(15, 23, 42, 0.9)',
                                        backdropFilter: 'blur(6px)'
                                    }}
                                >
                                    <span style={{ color: '#ffffff', fontWeight: 700 }}>⚡ Endotoxin Free &lt;0.05 EU/mg</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Hot Peptides Module (Top 4 Trending) */}
            <LazySection minHeight="2000px">
            <section id="hot-peptides" className="hot-peptides-section">
                <div className="section-container">
                    <div className="hot-peptides-header" style={{ textAlign: 'center', maxWidth: '720px', margin: '0 auto 36px auto' }}>
                        <h2 className="section-title">Top-Trending Research Peptides</h2>
                        <p className="section-desc">Batch-verified compounds in high demand by scientific research laboratories worldwide.</p>
                    </div>

                    {/* 4 Featured Hot Product Cards Grid (Real DB Products from /api/products) */}
                    <div className="products-grid compact-grid">
                        {realProducts.map((prod) => {
                            const activeSpecIndex = hotSelectedSpecs[prod.id] || 0;
                            const activeSpec = (prod.specs && prod.specs[activeSpecIndex]) ? prod.specs[activeSpecIndex] : (prod.specs ? prod.specs[0] : { qty: '10vials', price: 0 });

                            return (
                                <div key={prod.id} className="product-card compact-card">
                                    <div 
                                        className="product-image-wrapper compact-image-wrapper" 
                                        style={{ cursor: 'pointer' }}
                                        onClick={() => navigate(`/products?detail=${prod.id}`)}
                                        title="Click to view details"
                                    >
                                        <img 
                                            src={prod.image} 
                                            alt={`${prod.name} ${prod.chemical}`} 
                                            className="product-card-image" 
                                            width="300" 
                                            height="300" 
                                            loading="lazy" 
                                            decoding="async" 
                                        />
                                    </div>
                                    <div className="compact-card-body">
                                        <div className="product-header">
                                            <span className="product-purity">{prod.purity}</span>
                                            <Link to="/quality" className="coa-passed-badge" title="Click to verify Batch COA">✓ Passed COA</Link>
                                        </div>
                                        <h3 
                                            className="product-name compact-title"
                                            style={{ cursor: 'pointer', textAlign: 'center' }}
                                            onClick={() => navigate(`/products?detail=${prod.id}`)}
                                        >
                                            {prod.name.replace(/[\u4e00-\u9fa5]/g, '').trim()}
                                        </h3>
                                        
                                        {/* Custom Spec Selector Dropdown */}
                                        <div className="product-actions-block compact-actions" style={{ marginTop: '10px' }}>
                                            <div className="spec-selector-wrapper" style={{ width: '100%' }}>
                                                <select 
                                                    className="form-input spec-dropdown-select"
                                                    value={activeSpecIndex}
                                                    onChange={(e) => handleHotSpecChange(prod.id, Number(e.target.value))}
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
                                                            {spec.qty} — ${typeof spec.price === 'number' ? spec.price.toFixed(2) : spec.price}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>

                                        {/* High-Hierarchy Enlarged Teal Price Display */}
                                        <div className="product-price-row compact-price" style={{ marginTop: 'auto', marginBottom: '10px', paddingTop: '8px', display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                                            <span className="price-label" style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Price:</span>
                                            <span className="price-val" style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--accent-color)', fontFamily: 'var(--font-heading)' }}>
                                                ${typeof activeSpec.price === 'number' ? activeSpec.price.toFixed(2) : activeSpec.price}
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
                                                    navigate('/products');
                                                }}
                                            >
                                                Order
                                            </button>
                                            <button 
                                                type="button"
                                                className="btn btn-secondary" 
                                                style={{ flex: 1, padding: '6px 10px', fontSize: '0.8rem', textDecoration: 'none', textAlign: 'center', cursor: 'pointer' }}
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    navigate(`/products?detail=${prod.id}`);
                                                }}
                                            >
                                                Details
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Bottom Center View All Peptides Action Button */}
                    <div className="hot-peptides-bottom-action">
                        <Link to="/products" className="btn btn-primary view-all-main-btn">
                            View All Peptides &rarr;
                        </Link>
                    </div>
                </div>
            </section>

            {/* Organic Fluid SVG Wave Section Divider between Hot Peptides and Quality Assurance */}
            <div className="smooth-wave-divider">
                <svg viewBox="0 0 1440 100" preserveAspectRatio="none" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M0,32L60,42.7C120,53,240,75,360,80C480,85,600,75,720,64C840,53,960,43,1080,48C1200,53,1320,75,1380,80L1440,85L1440,100L1380,100C1320,100,1200,100,1080,100C960,100,840,100,720,100C600,100,480,100,360,100C240,100,120,100,60,100L0,100Z" fill="#0b1329" />
                </svg>
            </div>

            {/* Quality Assurance Section */}
            <section id="assurance" className="assurance-section">
                <div className="section-container">
                    <div className="assurance-grid">
                        <div className="assurance-content">
                            <span className="section-tag">QUALITY</span>
                            <h2 className="section-title">Purity Without Compromise</h2>
                            <p className="assurance-text">
                                Every batch is verified by analytical HPLC and MS, ensuring qualified release with a dedicated purity certificate.
                            </p>
                            <div className="assurance-points">
                                <div className="point-item">
                                    <span className="point-icon">✓</span>
                                    <span>Monoclonal purity check</span>
                                </div>
                                <div className="point-item">
                                    <span className="point-icon">✓</span>
                                    <span>MS mass verification</span>
                                </div>
                            </div>
                        </div>

                        <div ref={onChartMount} className="assurance-chart-container">
                            <div className="chart-header">
                                <div className="chart-title-group">
                                    <span className="chart-title">Peptide quality analysis spectrum (HPLC-UV 220nm)</span>
                                    <span className="chart-subtitle">Batch Code: PM-2026-07 (Passed)</span>
                                </div>
                                <div className="chart-status">Verified 99.82%</div>
                            </div>

                            <div className="chart-body">
                                <svg className="hplc-chart" viewBox="0 0 500 250">
                                    <line x1="40" y1="20" x2="40" y2="210" stroke="#f1f5f9" strokeWidth="1" />
                                    <line x1="40" y1="210" x2="470" y2="210" stroke="#cbd5e1" strokeWidth="1.5" />
                                    <line x1="40" y1="160" x2="470" y2="160" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="2 4" />
                                    <line x1="40" y1="110" x2="470" y2="110" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="2 4" />
                                    <line x1="40" y1="60" x2="470" y2="60" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="2 4" />

                                    <text x="30" y="214" className="axis-label" textAnchor="end">0</text>
                                    <text x="30" y="164" className="axis-label" textAnchor="end">50</text>
                                    <text x="30" y="114" className="axis-label" textAnchor="end">100</text>
                                    <text x="30" y="64" className="axis-label" textAnchor="end">150</text>
                                    <text x="15" y="120" className="axis-title" transform="rotate(-90 15 120)">Response (mAU)</text>

                                    <text x="100" y="225" className="axis-label" textAnchor="middle">5.0</text>
                                    <text x="200" y="225" className="axis-label" textAnchor="middle">10.0</text>
                                    <text x="300" y="225" className="axis-label" textAnchor="middle">15.0</text>
                                    <text x="400" y="225" className="axis-label" textAnchor="middle">20.0</text>
                                    <text x="250" y="242" className="axis-title">Retention Time (min)</text>

                                    <path className="hplc-path" d="M 40 210 L 80 210 L 100 209 L 120 210 L 180 210 L 200 209.5 L 210 208 L 220 210 L 240 210 L 245 208 L 248 190 L 252 50 L 255 185 L 258 209 L 265 210 L 310 210 L 315 207 L 320 210 L 380 210 L 400 209 L 470 210" fill="none" stroke="url(#accent-gradient)" strokeWidth="2.5" strokeLinecap="round" />
                                    <path className="hplc-fill" d="M 40 210 L 80 210 L 100 209 L 120 210 L 180 210 L 200 209.5 L 210 208 L 220 210 L 240 210 L 245 208 L 248 190 L 252 50 L 255 185 L 258 209 L 265 210 L 310 210 L 315 207 L 320 210 L 380 210 L 400 209 L 470 210 L 470 210 L 40 210 Z" fill="url(#fill-gradient)" />

                                    <g className="chart-marker" transform="translate(252, 50)">
                                        <circle cx="0" cy="0" r="6" fill="#0d9488" />
                                        <circle cx="0" cy="0" r="14" className="marker-pulse" fill="#0d9488" opacity="0.4" />
                                        <g className="chart-tooltip">
                                            <rect x="-65" y="-55" width="130" height="45" rx="4" fill="#0f172a" />
                                            <text x="0" y="-38" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="bold">Main Peak: 99.82%</text>
                                            <text x="0" y="-23" textAnchor="middle" fill="#94a3b8" fontSize="9">RT: 12.45 min</text>
                                            <polygon points="0,0 -5,-10 5,-10" fill="#0f172a" transform="translate(0, -10)" />
                                        </g>
                                    </g>

                                    <defs>
                                        <linearGradient id="accent-gradient" x1="0" y1="0" x2="1" y2="0">
                                            <stop offset="0%" stopColor="#0ea5e9" />
                                            <stop offset="50%" stopColor="#0d9488" />
                                            <stop offset="100%" stopColor="#0ea5e9" />
                                        </linearGradient>
                                        <linearGradient id="fill-gradient" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#0d9488" stopOpacity="0.18" />
                                            <stop offset="100%" stopColor="#0d9488" stopOpacity="0.0" />
                                        </linearGradient>
                                    </defs>
                                </svg>
                            </div>

                            <div className="chart-footer">
                                <div className="spec-detail">
                                    <span className="spec-label">Instrument:</span>
                                    <span className="spec-val">Agilent 1260</span>
                                </div>
                                <div className="spec-detail">
                                    <span className="spec-label">Column:</span>
                                    <span className="spec-val">C18 Reverse-Phase</span>
                                </div>
                                <div className="spec-detail">
                                    <span className="spec-label">Batch:</span>
                                    <span className="spec-val text-success">Qualified</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Visualized Synthesis & QC Process Section */}
            <section className="synthesis-process-section">
                <div className="section-container">
                    <div className="section-header" style={{ textAlign: 'center', maxWidth: '720px', margin: '0 auto 36px auto' }}>
                        <h2 className="section-title">Visualized Process</h2>
                        <p className="section-desc">
                            Scientific freeze-dried powder production workflow.
                        </p>
                    </div>

                    <div className="process-interactive-box">
                        <div className="process-stepper-scrubber">
                            <div className="scrubber-track-line">
                                <div
                                    className="scrubber-active-line"
                                    style={{ width: `${(activeStep / (processSteps.length - 1)) * 100}%` }}
                                ></div>
                            </div>
                            <div className="scrubber-nodes-row">
                                {processSteps.map((step, idx) => (
                                    <button
                                        key={idx}
                                        type="button"
                                        className={`scrubber-node-btn ${activeStep === idx ? 'active' : ''}`}
                                        onClick={() => setActiveStep(idx)}
                                        onMouseEnter={() => setActiveStep(idx)} onTouchStart={() => setActiveStep(idx)} onFocus={() => setActiveStep(idx)}
                                    >
                                        <span className="node-index-number">{idx + 1}</span>
                                        <span className="node-bubble-title">{step.title}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="process-details-panel">
                            <div className="process-info-card">
                                <span className="process-card-step">PHASE 0{activeStep + 1}</span>
                                <h3 className="process-card-title">{processSteps[activeStep].title}</h3>
                                <h5 className="process-card-subtitle">{processSteps[activeStep].subtitle}</h5>
                                <p className="process-card-desc">{processSteps[activeStep].desc}</p>

                                <div className="process-card-features">
                                    {processSteps[activeStep].features.map((f, idx) => (
                                        <span key={idx} className="proc-feat-tag">✓ {f}</span>
                                    ))}
                                </div>
                            </div>

                            <div className="process-graphics-card">
                                <div className="graphic-canvas-wrapper">
                                    {renderActiveSVG()}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Sterile Cleanroom & Quality Standards Grid - Display ONLY images */}
            <section className="cleanroom-standards-section">
                <div className="section-container">
                    <div className="section-header" style={{ textAlign: 'center', maxWidth: '720px', margin: '0 auto 36px auto' }}>
                        <h2 className="section-title">Sterile Cleanroom &amp; Standards</h2>
                    </div>

                    {/* Desktop Grid (visible on PC) */}
                    <div className="standards-grid desktop-only-grid">
                        {standardCards.map((card, idx) => (
                            <div key={idx} className="standard-card">
                                <div className="standard-card-image-wrapper">
                                    <img src={card.image} alt="Cleanroom Facility" className="standard-card-image" loading="lazy" />
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Mobile Horizontal Swipeable Container (Request 4: 左右滑动) */}
                    <div className="standards-mobile-carousel">
                        <div className="carousel-swipe-container" style={{ display: 'flex', overflowX: 'auto', scrollSnapType: 'x mandatory', gap: '14px', paddingBottom: '12px', WebkitOverflowScrolling: 'touch' }}>
                            {standardCards.map((card, idx) => (
                                <div key={idx} className="standard-card" style={{ flex: '0 0 85%', scrollSnapAlign: 'center' }}>
                                    <div className="standard-card-image-wrapper">
                                        <img
                                            src={card.image}
                                            alt="Cleanroom Facility"
                                            className="standard-card-image"
                                            loading="lazy"
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* Local Trust Network / Regional Partners Slider */}
            <section className="agents-section">
                <div className="section-container">
                    <div className="section-header-partner-row" style={{ textAlign: 'center', maxWidth: '720px', margin: '0 auto 36px auto', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <h2 className="section-title">Regional Partners Network</h2>
                        <p className="section-desc">
                            Direct connection with regional partners to guarantee safe customs, technical usage support, and seamless B2B procurement. Drag to explore global partners.
                        </p>
                    </div>

                    <div 
                        className="partner-carousel-wrapper"
                        style={{ position: 'relative', width: '100%' }}
                    >
                        {/* Floating Left Arrow Navigation Button */}
                        <button
                            type="button"
                            onClick={prevPartner}
                            aria-label="Previous partner slide"
                            style={{
                                position: 'absolute',
                                left: '-16px',
                                top: '50%',
                                transform: 'translateY(-50%)',
                                zIndex: 12,
                                width: '42px',
                                height: '42px',
                                borderRadius: '50%',
                                backgroundColor: 'var(--bg-primary)',
                                border: '1px solid var(--accent-color)',
                                color: 'var(--accent-color)',
                                fontSize: '1.6rem',
                                fontWeight: 800,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                boxShadow: '0 6px 20px rgba(0, 0, 0, 0.15)',
                                transition: 'all 0.2s ease'
                            }}
                            title="Previous partner"
                        >
                            ‹
                        </button>

                        {/* Floating Right Arrow Navigation Button */}
                        <button
                            type="button"
                            onClick={nextPartner}
                            aria-label="Next partner slide"
                            style={{
                                position: 'absolute',
                                right: '-16px',
                                top: '50%',
                                transform: 'translateY(-50%)',
                                zIndex: 12,
                                width: '42px',
                                height: '42px',
                                borderRadius: '50%',
                                backgroundColor: 'var(--bg-primary)',
                                border: '1px solid var(--accent-color)',
                                color: 'var(--accent-color)',
                                fontSize: '1.6rem',
                                fontWeight: 800,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                boxShadow: '0 6px 20px rgba(0, 0, 0, 0.15)',
                                transition: 'all 0.2s ease'
                            }}
                            title="Next partner"
                        >
                            ›
                        </button>

                        {/* Left & Right Gradient Swipe Cue Overlays */}
                        <div style={{ position: 'absolute', top: 0, left: 0, width: '40px', height: '100%', background: 'linear-gradient(to right, var(--bg-primary), transparent)', zIndex: 5, pointerEvents: 'none', borderRadius: '12px 0 0 12px' }} />
                        <div style={{ position: 'absolute', top: 0, right: 0, width: '40px', height: '100%', background: 'linear-gradient(to left, var(--bg-primary), transparent)', zIndex: 5, pointerEvents: 'none', borderRadius: '0 12px 12px 0' }} />

                        <div 
                            className="partner-carousel-viewport"
                            onTouchStart={handlePartnerTouchStart}
                            onTouchEnd={handlePartnerTouchEnd}
                            onMouseDown={handlePartnerMouseDown}
                            onMouseUp={handlePartnerMouseUp}
                        >
                            <div 
                                className="partner-carousel-track"
                                style={{ 
                                    transform: `translateX(-${partnerIndex * (100 / (window.innerWidth <= 600 ? 1 : (window.innerWidth <= 992 ? 2 : 3)))}%)`
                                }}
                            >
                            {partners.map((partner, idx) => {
                                const dist = idx - partnerIndex;
                                const isMobile = window.innerWidth <= 600;
                                const isTablet = window.innerWidth <= 992;
                                const visibleCount = isMobile ? 1 : (isTablet ? 2 : 3);

                                let cardOpacity = 1;
                                if (dist < 0) {
                                    cardOpacity = Math.max(0.05, 1 + dist * 0.85);
                                } else if (dist >= visibleCount) {
                                    cardOpacity = Math.max(0.05, 1 - (dist - visibleCount + 1) * 0.85);
                                } else {
                                    cardOpacity = 1;
                                }

                                return (
                                    <div 
                                        key={partner.id} 
                                        className="partner-card-slide"
                                        style={{ 
                                            opacity: cardOpacity,
                                            transition: 'opacity 0.6s cubic-bezier(0.25, 1, 0.5, 1), transform 0.6s cubic-bezier(0.25, 1, 0.5, 1)'
                                        }}
                                    >
                                        <div className="agent-card">
                                            <div className="agent-header">
                                                <div className="agent-meta">
                                                    <h4 className="agent-name">
                                                        {partner.name}
                                                        <span className="verified-badge-icon" title="PEPMAKE Official Partner">✓</span>
                                                    </h4>
                                                    <span className="agent-title">{partner.title}</span>
                                                </div>
                                                <div className="agent-avatar">
                                                    <img src={partner.avatar} alt={partner.name} className="partner-img" loading="lazy" />
                                                </div>
                                            </div>
                                            
                                            <p className="agent-desc">{partner.desc}</p>
                                            
                                            <div className="partner-capabilities">
                                                {partner.caps.map((cap, cIdx) => (
                                                    <span key={cIdx} className="cap-badge">{cap}</span>
                                                ))}
                                            </div>
                                            
                                            {/* Country Flag & Country Name Footer */}
                                            <div className="partner-country-footer">
                                                <CountryFlagSVG code={partner.code} width={26} height={18} />
                                                <div className="partner-country-info">
                                                    <strong className="country-name-title">{partner.country}</strong>
                                                    <span className="region-sub-title">{partner.region}</span>
                                                </div>
                                            </div>
                                            
                                            <div className="agent-contacts" style={{ marginTop: '16px' }}>
                                                <Link to="/contact" className="btn-agent-whatsapp" title="Contact Partner">
                                                    <svg className="whatsapp-icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                                                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.503-5.733-1.464L0 24zm6.59-4.846c1.6.95 3.198 1.451 4.797 1.453 5.485.002 9.948-4.412 9.95-9.833.001-2.627-1.02-5.1-2.875-6.958C16.602 1.957 14.135.938 11.999.937A9.873 9.873 0 0 0 2.155 10.77c-.002 1.637.426 3.238 1.242 4.673l-.997 3.645 3.746-.981.18-.108c.001 0 0 0 0 0z" />
                                                    </svg>
                                                    <span>Contact</span>
                                                </Link>
                                                <a href={`mailto:${partner.email}`} className="btn-agent-social" title="Send Email">
                                                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                        <rect x="2" y="4" width="20" height="16" rx="2" />
                                                        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                                                    </svg>
                                                </a>
                                                <a href={partner.linkedin} target="_blank" rel="noopener noreferrer" className="btn-agent-social" title="LinkedIn Profile">
                                                    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                                                        <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                                                    </svg>
                                                </a>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                    </div>

                    {/* Navigation Dots */}
                    <div className="partner-dots-nav">
                        {partners.map((_, idx) => (
                            <button 
                                key={idx} 
                                type="button" 
                                className={`partner-dot ${partnerIndex === idx ? 'active' : ''}`}
                                onClick={() => setPartnerIndex(idx)}
                                aria-label={`Go to slide ${idx + 1}`}
                            />
                        ))}
                    </div>
                </div>
            </section>

            {/* GAP #51: Verified Deliveries & Customer Feedback */}
            <section className="customer-proof-section" style={{ padding: '100px 0', backgroundColor: 'var(--bg-primary)', borderTop: '1px solid var(--border-light)' }}>
                <div className="section-container">
                    <div className="section-header">
                        <span className="section-tag">TRUST</span>
                        <h2 className="section-title">Verified Deliveries &amp; Customer Feedback</h2>
                        <p className="section-desc">
                            Real shipments. Real feedback. Researchers worldwide trust PEPMAKE for quality-assured peptide delivery.
                        </p>
                    </div>

                    <div style={{
                        marginTop: '48px',
                        overflow: 'hidden',
                        position: 'relative',
                        maskImage: 'linear-gradient(to right, transparent 0%, black 5%, black 95%, transparent 100%)',
                        WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 5%, black 95%, transparent 100%)'
                    }}>
                        <div style={{
                            display: 'flex',
                            gap: '24px',
                            animation: 'scrollProof 60s linear infinite',
                            width: 'max-content'
                        }}>
                            {/* Double the items for seamless loop */}
                            {[...feedbackImages, ...feedbackImages].map((item, idx) => (
                                <div
                                    key={idx}
                                    style={{
                                        minWidth: '300px',
                                        maxWidth: '300px',
                                        backgroundColor: 'var(--bg-secondary)',
                                        border: '1px solid var(--border-color)',
                                        borderRadius: 'var(--border-radius-md)',
                                        overflow: 'hidden',
                                        flexShrink: 0,
                                        transition: 'transform 0.3s ease, box-shadow 0.3s ease'
                                    }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.transform = 'translateY(-4px)';
                                        e.currentTarget.style.boxShadow = '0 10px 30px rgba(13, 148, 136, 0.08)';
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.transform = 'translateY(0)';
                                        e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                                    }}
                                >
                                    <div style={{ height: '280px', overflow: 'hidden', backgroundColor: 'var(--bg-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'zoom-in' }}
                                        onClick={() => setLightboxImage(item)}>
                                        <img
                                            src={item}
                                            alt="Customer Feedback"
                                            loading="lazy"
                                            style={{ width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' }}
                                            onError={(e) => {
                                                e.target.style.display = 'none';
                                                e.target.parentElement.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:var(--text-muted);font-size:0.85rem;padding:20px">📸</div>';
                                            }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                    <style>{`
                        @keyframes scrollProof {
                            0% { transform: translateX(0); }
                            100% { transform: translateX(-50%); }
                        }
                        @media (prefers-reduced-motion: reduce) {
                            .customer-proof-section [style*="animation: scrollProof"] {
                                animation: none !important;
                            }
                        }
                    `}</style>
                </div>
            </section>
            </LazySection>

            {/* Feedback image lightbox */}
            {lightboxImage && (
                <div
                    onClick={() => setLightboxImage(null)}
                    style={{
                        position: 'fixed', inset: 0, zIndex: 99999,
                        backgroundColor: 'rgba(15,23,42,0.9)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        cursor: 'zoom-out', padding: '20px'
                    }}>
                    <button onClick={() => setLightboxImage(null)}
                        style={{
                            position: 'absolute', top: '20px', right: '24px',
                            width: '40px', height: '40px', borderRadius: '50%',
                            background: 'rgba(255,255,255,0.15)', border: 'none',
                            color: '#fff', fontSize: '1.5rem', cursor: 'pointer', zIndex: 2
                        }}>&times;</button>
                    <img src={lightboxImage} alt="Feedback"
                        onClick={e => e.stopPropagation()}
                        style={{ maxWidth: '92vw', maxHeight: '90vh', objectFit: 'contain', borderRadius: '8px' }} />
                </div>
            )}

        </>
    );
}
