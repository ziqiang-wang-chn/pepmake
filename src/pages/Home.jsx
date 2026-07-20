import React, { useEffect, useRef } from 'react';

export default function Home() {
    const chartRef = useRef(null);

    useEffect(() => {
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

        if (chartRef.current) {
            observer.observe(chartRef.current);
        }

        return () => observer.disconnect();
    }, []);

    // Smooth scroll to #assurance if matching hash route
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
            {/* Hero Section */}
            <section className="hero">
                <div className="hero-bg-shapes">
                    <div className="shape shape-1"></div>
                    <div className="shape shape-2"></div>
                </div>
                <div className="hero-container-wide">
                    <div className="hero-grid">
                        <div className="hero-content">
                            <span className="badge">PRESCRIPTION & DISCOVERY</span>
                            <h1 className="hero-title">
                                Unlock Your Cellular Potential<br />
                                <span className="text-accent">Accelerate Your R&D and Application</span>
                            </h1>
                            <p className="hero-subtitle">
                                Whether for your vitality and health, or for your laboratory's breakthrough R&D, you deserve peptide support of uncompromised purity (99%+). PepMake starts from your objectives, providing precise peptides matching your strict standards.
                            </p>
                            <div className="hero-actions">
                                <a href="#/products" className="btn btn-primary">Browse Your Peptide Products</a>
                                <a href="#/custom" className="btn btn-secondary">Start Your Custom Synthesis</a>
                            </div>
                            <div className="hero-features">
                                <div className="hero-feature-item">
                                    <span className="feature-num">99%+</span>
                                    <span className="feature-label">Highest purity committed for you</span>
                                </div>
                                <div className="hero-feature-item">
                                    <span className="feature-num">HPLC</span>
                                    <span className="feature-label">Analysis report attached for you</span>
                                </div>
                                <div className="hero-feature-item">
                                    <span className="feature-num">24h</span>
                                    <span className="feature-label">Dedicated assessment within 24h response</span>
                                </div>
                            </div>
                        </div>

                        {/* Right Column: 3D Orbit SVG Molecule (spells out P-E-P-M-A-K-E) */}
                        <div className="hero-visual">
                            <svg className="floating-peptide" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <defs>
                                    <filter id="glow-teal" x="-30%" y="-30%" width="160%" height="160%">
                                        <feGaussianBlur stdDeviation="8" result="blur" />
                                        <feComposite in="SourceGraphic" in2="blur" operator="over" />
                                    </filter>
                                    <filter id="glow-blue" x="-30%" y="-30%" width="160%" height="160%">
                                        <feGaussianBlur stdDeviation="10" result="blur" />
                                        <feComposite in="SourceGraphic" in2="blur" operator="over" />
                                    </filter>
                                </defs>
                                <g className="peptide-group">
                                    <line x1="70" y1="110" x2="130" y2="170" className="peptide-bond-line" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3 3" />
                                    <line x1="130" y1="170" x2="210" y2="120" className="peptide-bond-line" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3 3" />
                                    <line x1="210" y1="120" x2="290" y2="170" className="peptide-bond-line" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3 3" />
                                    <line x1="290" y1="170" x2="340" y2="120" className="peptide-bond-line" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3 3" />
                                    <line x1="340" y1="120" x2="270" y2="260" className="peptide-bond-line" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3 3" />
                                    <line x1="270" y1="260" x2="160" y2="280" className="peptide-bond-line" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3 3" />

                                    <path d="M 70 110 A 150 150 0 0 1 340 120" className="peptide-fold-curve" stroke="rgba(13, 148, 136, 0.12)" strokeWidth="1" strokeDasharray="2 3" fill="none" />
                                    <path d="M 130 170 A 120 120 0 0 0 160 280" className="peptide-fold-curve" stroke="rgba(14, 165, 233, 0.12)" strokeWidth="1" strokeDasharray="2 3" fill="none" />

                                    <circle cx="70" cy="110" r="16" className="node-circle node-teal" fill="#ffffff" stroke="#0d9488" strokeWidth="2" filter="url(#glow-teal)" />
                                    <circle cx="130" cy="170" r="18" className="node-circle node-blue" fill="#ffffff" stroke="#0ea5e9" strokeWidth="2" filter="url(#glow-blue)" />
                                    <circle cx="210" cy="120" r="16" className="node-circle node-dark" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
                                    <circle cx="290" cy="170" r="20" className="node-circle node-teal" fill="#ffffff" stroke="#0d9488" strokeWidth="2.5" filter="url(#glow-teal)" />
                                    <circle cx="340" cy="120" r="17" className="node-circle node-blue" fill="#ffffff" stroke="#0ea5e9" strokeWidth="2" filter="url(#glow-blue)" />
                                    <circle cx="270" cy="260" r="19" className="node-circle node-dark" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
                                    <circle cx="160" cy="280" r="18" className="node-circle node-blue" fill="#ffffff" stroke="#0ea5e9" strokeWidth="2" filter="url(#glow-blue)" />

                                    <text x="70" y="115" className="node-text">P</text>
                                    <text x="130" y="175" className="node-text">E</text>
                                    <text x="210" y="125" className="node-text">P</text>
                                    <text x="290" y="175" className="node-text">M</text>
                                    <text x="340" y="125" className="node-text">A</text>
                                    <text x="270" y="265" className="node-text">K</text>
                                    <text x="160" y="285" className="node-text">E</text>
                                </g>
                            </svg>
                        </div>
                    </div>
                </div>
            </section>

            {/* Quality Assurance Section */}
            <section id="assurance" className="assurance-section">
                <div className="section-container">
                    <div className="assurance-grid">
                        <div className="assurance-content">
                            <span className="section-tag">QUALITY GUARANTEE</span>
                            <h2 className="section-title">Your High Standards, Deserve Zero Margins for Error</h2>
                            <p className="assurance-text">
                                Every single vial of peptide you receive must possess an indisputable guarantee of purity. This is why we match every single order of yours with a dedicated HPLC (High-Performance Liquid Chromatography) and MS (Mass Spectrometry) analysis report.
                            </p>
                            <p className="assurance-text">
                                No blind faith needed; your standards are verified by raw data. On the right-hand chromatography panel, you can hover or touch to inspect how we detect and ensure your customized peak purity performance of 99.82%.
                            </p>
                            <div className="assurance-points">
                                <div className="point-item">
                                    <span className="point-icon">✓</span>
                                    <span><strong>Your unique monoclonal purity test</strong>: ensuring no impurities interfere with your project.</span>
                                </div>
                                <div className="point-item">
                                    <span className="point-icon">✓</span>
                                    <span><strong>Your precise molecular weight calibration</strong>: mass spectrometry matching down to structural scale.</span>
                                </div>
                            </div>
                        </div>

                        <div ref={chartRef} className="assurance-chart-container">
                            <div className="chart-header">
                                <div className="chart-title-group">
                                    <span className="chart-title">Your Peptide Quality Analysis Spectrum (HPLC-UV 220nm)</span>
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
                                    <span className="spec-val">Agilent 1260 Infinity II</span>
                                </div>
                                <div className="spec-detail">
                                    <span className="spec-label">Column Type:</span>
                                    <span className="spec-val">C18 Reverse-Phase</span>
                                </div>
                                <div className="spec-detail">
                                    <span className="spec-label">Your Batch Status:</span>
                                    <span className="spec-val text-success">Qualified</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Identify Challenges Section */}
            <section className="challenges-section">
                <div className="section-container">
                    <div className="section-header">
                        <span className="section-tag">IDENTIFY YOUR CHALLENGES</span>
                        <h2 className="section-title">Identify Your R&D and Health Challenges</h2>
                        <p className="section-desc">
                            Select your current physiological state or experimental bottlenecks, hover or touch cards to unlock your custom diagnostic prescriptions.
                        </p>
                    </div>

                    <div className="challenges-grid">
                        {/* Card 1 */}
                        <div className="challenge-card">
                            <div className="card-inner">
                                <div className="card-front">
                                    <div className="card-badge">PHYSIOLOGICAL / Your Health</div>
                                    <h4 className="challenge-text">Extended Recovery Cycles</h4>
                                    <p className="challenge-sub">Delayed muscle recovery and soreness after intense work or exercise, keeping your energy from returning to its peak.</p>
                                    <span className="hover-tip">Hover for Prescription →</span>
                                </div>
                                <div className="card-back">
                                    <div className="prescription-badge">DIAGNOSIS / Your Prescription</div>
                                    <h4 className="prescription-title">BPC-157 (机体自愈多肽)</h4>
                                    <p className="prescription-text">Targeted recovery for your ligaments, tendons, and mucosal tissues. Accelerating cellular rebuilding, letting you safely regain high energy.</p>
                                    <a href="#/products?product=BPC-157" className="btn btn-sm btn-primary prescription-btn">Get Your Recovery Scheme</a>
                                </div>
                            </div>
                        </div>

                        {/* Card 2 */}
                        <div className="challenge-card">
                            <div className="card-inner">
                                <div className="card-front">
                                    <div className="card-badge">PHYSIOLOGICAL / Your Health</div>
                                    <h4 className="challenge-text">Decaying Cellular Vitality</h4>
                                    <p className="challenge-sub">Fragmented sleep and morning fatigue, indicating a drop in cellular regeneration and baseline vitality.</p>
                                    <span className="hover-tip">Hover for Prescription →</span>
                                </div>
                                <div className="card-back">
                                    <div className="prescription-badge">DIAGNOSIS / Your Prescription</div>
                                    <h4 className="prescription-title">Epitalon (细胞生机多肽)</h4>
                                    <p className="prescription-text">Support for maintaining telomere length. Restoring circadian deep sleep rhythms and awakening long-term cellular vitality.</p>
                                    <a href="#/products?product=Epitalon" className="btn btn-sm btn-primary prescription-btn">Get Your Vitality Scheme</a>
                                </div>
                            </div>
                        </div>

                        {/* Card 3 */}
                        <div className="challenge-card">
                            <div className="card-inner">
                                <div className="card-front">
                                    <div className="card-badge">PHYSIOLOGICAL / Your Health</div>
                                    <h4 className="challenge-text">Weak Skin Barrier & Aging Signs</h4>
                                    <p className="challenge-sub">Fragile epidermal barrier vulnerable to UV rays and free radical damage, leading to loss of elasticity and wrinkles.</p>
                                    <span className="hover-tip">Hover for Prescription →</span>
                                </div>
                                <div className="card-back">
                                    <div className="prescription-badge">DIAGNOSIS / Your Prescription</div>
                                    <h4 className="prescription-title">GHK-Cu (蓝铜胜肽)</h4>
                                    <p className="prescription-text">Stimulating subcutaneous collagen synthesis and elastic fibers. Smoothing wrinkles and rebuilding a firm skin barrier.</p>
                                    <a href="#/products?product=GHK-Cu" className="btn btn-sm btn-primary prescription-btn">Get Your Skin Scheme</a>
                                </div>
                            </div>
                        </div>

                        {/* Card 4 */}
                        <div className="challenge-card">
                            <div className="card-inner">
                                <div className="card-front">
                                    <div className="card-badge">ACADEMIC / Your Project</div>
                                    <h4 className="challenge-text">Academic Purity Limitations</h4>
                                    <p className="challenge-sub">Your academic papers or frontier research demand high-precision data, but standard peptide purity fluctuations compromise results.</p>
                                    <span className="hover-tip">Hover for Prescription →</span>
                                </div>
                                <div className="card-back">
                                    <div className="prescription-badge">DIAGNOSIS / Your Prescription</div>
                                    <h4 className="prescription-title">High-Purity Custom Synthesis</h4>
                                    <p className="prescription-text">Monoclonal preparative HPLC purification based on your academic specifications, delivering 99.8%+ purity to eliminate impurities.</p>
                                    <a href="#/custom" className="btn btn-sm btn-primary prescription-btn">Customize Your Peptide</a>
                                </div>
                            </div>
                        </div>

                        {/* Card 5 */}
                        <div className="challenge-card">
                            <div className="card-inner">
                                <div className="card-front">
                                    <div className="card-badge">RESEARCH / Your Assays</div>
                                    <h4 className="challenge-text">Frontier Peptide Shortages</h4>
                                    <p className="challenge-sub">Hot frontier peptides out of stock locally, causing long import lead times that delay your critical research progress.</p>
                                    <span className="hover-tip">Hover for Prescription →</span>
                                </div>
                                <div className="card-back">
                                    <div className="prescription-badge">DIAGNOSIS / Your Prescription</div>
                                    <h4 className="prescription-title">Frontier Peptide Catalog</h4>
                                    <p className="prescription-text">Instantly available high-purity stock of Semaglutide, Tirzepatide, etc., guaranteeing rapid dispatch for you.</p>
                                    <a href="#/products" className="btn btn-sm btn-primary prescription-btn">Browse Your Catalog</a>
                                </div>
                            </div>
                        </div>

                        {/* Card 6 */}
                        <div className="challenge-card">
                            <div className="card-inner">
                                <div className="card-front">
                                    <div className="card-badge">RESEARCH / Your Assays</div>
                                    <h4 className="challenge-text">Scale-Up Quality Bottlenecks</h4>
                                    <p className="challenge-sub">Transitioning from milligram to gram or kilogram scales introduces impurities and synthesis bottlenecks, lacking compliance.</p>
                                    <span className="hover-tip">Hover for Prescription →</span>
                                </div>
                                <div className="card-back">
                                    <div className="prescription-badge">DIAGNOSIS / Your Prescription</div>
                                    <h4 className="prescription-title">Bulk Raw Material Production</h4>
                                    <p className="prescription-text">One-stop scale-up development and salt conversion. Meeting your custom industrial and compliance specifications.</p>
                                    <a href="#/custom" className="btn btn-sm btn-primary prescription-btn">Start Your Scale Assessment</a>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Local Trust Network */}
            <section className="agents-section">
                <div className="section-container">
                    <div className="section-header">
                        <span className="section-tag">LOCAL TRUST</span>
                        <h2 className="section-title">Your Exclusive Local Protection & Contact Network</h2>
                        <p className="section-desc">
                            Wherever you conduct biological research or implement health management, our local representatives safeguard your delivery speed and compliance.
                        </p>
                    </div>

                    <div className="agents-grid">
                        <div className="agent-card">
                            <div className="agent-header">
                                <div className="agent-meta">
                                    <span className="agent-country">Paraguay / Latin America</span>
                                    <h4 className="agent-name">Ing. Carlos Ortiz</h4>
                                    <span className="agent-title">Latin American Channel Director</span>
                                </div>
                                <div className="agent-avatar">
                                    <span className="avatar-placeholder">CO</span>
                                </div>
                            </div>
                            <p className="agent-desc">
                                “Dedicated to securing duty-free custom clearance processes across Latin America, and providing localized technical support in Spanish.”
                            </p>
                            <div className="agent-contacts">
                                <a href="https://wa.me/595900000000" target="_blank" rel="noopener noreferrer" className="btn-agent-whatsapp">
                                    <svg className="whatsapp-icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.503-5.733-1.464L0 24zm6.59-4.846c1.6.95 3.198 1.451 4.797 1.453 5.485.002 9.948-4.412 9.95-9.833.001-2.627-1.02-5.1-2.875-6.958C16.602 1.957 14.135.938 11.999.937A9.873 9.873 0 0 0 2.155 10.77c-.002 1.637.426 3.238 1.242 4.673l-.997 3.645 3.746-.981.18-.108c.001 0 0 0 0 0z" />
                                    </svg>
                                    <span>Chat via WhatsApp</span>
                                </a>
                                <a href="mailto:paraguay@pepmake.com" className="btn-agent-email" title="Send Email">📧</a>
                            </div>
                        </div>

                        <div className="agent-card">
                            <div className="agent-header">
                                <div className="agent-meta">
                                    <span className="agent-country">United States / North America</span>
                                    <h4 className="agent-name">Dr. Sarah Jenkins</h4>
                                    <span className="agent-title">North American Project Manager</span>
                                </div>
                                <div className="agent-avatar">
                                    <span className="avatar-placeholder">SJ</span>
                                </div>
                            </div>
                            <p className="agent-desc">
                                “Handling FDA clearance protocols, USD wire transfer accounts, and cold-chain shipping logistics via FedEx for your rapid delivery.”
                            </p>
                            <div className="agent-contacts">
                                <a href="https://wa.me/15550000000" target="_blank" rel="noopener noreferrer" className="btn-agent-whatsapp">
                                    <svg className="whatsapp-icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.503-5.733-1.464L0 24zm6.59-4.846c1.6.95 3.198 1.451 4.797 1.453 5.485.002 9.948-4.412 9.95-9.833.001-2.627-1.02-5.1-2.875-6.958C16.602 1.957 14.135.938 11.999.937A9.873 9.873 0 0 0 2.155 10.77c-.002 1.637.426 3.238 1.242 4.673l-.997 3.645 3.746-.981.18-.108c.001 0 0 0 0 0z" />
                                    </svg>
                                    <span>Chat via WhatsApp</span>
                                </a>
                                <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="btn-agent-social" title="LinkedIn">
                                    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                                        <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                                    </svg>
                                </a>
                            </div>
                        </div>

                        <div className="agent-card">
                            <div className="agent-header">
                                <div className="agent-meta">
                                    <span className="agent-country">United Kingdom / Europe</span>
                                    <h4 className="agent-name">Dr. Oliver Brooks</h4>
                                    <span className="agent-title">European Regional Director</span>
                                </div>
                                <div className="agent-avatar">
                                    <span className="avatar-placeholder">OB</span>
                                </div>
                            </div>
                            <p className="agent-desc">
                                “Ensuring smooth procurement reimbursement flows matching UK/EU research universities, while keeping data security fully GDPR compliant.”
                            </p>
                            <div className="agent-contacts">
                                <a href="https://wa.me/447000000000" target="_blank" rel="noopener noreferrer" className="btn-agent-whatsapp">
                                    <svg className="whatsapp-icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.503-5.733-1.464L0 24zm6.59-4.846c1.6.95 3.198 1.451 4.797 1.453 5.485.002 9.948-4.412 9.95-9.833.001-2.627-1.02-5.1-2.875-6.958C16.602 1.957 14.135.938 11.999.937A9.873 9.873 0 0 0 2.155 10.77c-.002 1.637.426 3.238 1.242 4.673l-.997 3.645 3.746-.981.18-.108c.001 0 0 0 0 0z" />
                                    </svg>
                                    <span>Chat via WhatsApp</span>
                                </a>
                                <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="btn-agent-social" title="LinkedIn">
                                    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                                        <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                                    </svg>
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </>
    );
}
