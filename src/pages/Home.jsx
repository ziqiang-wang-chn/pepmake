import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';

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

const standardCards = [
    { image: "/r2/chejian/chejian-2.webp" },
    { image: "/r2/chejian/chejian-3.webp" },
    { image: "/r2/chejian/chejian-4.webp" }
];

export default function Home() {
    const [activeStep, setActiveStep] = useState(0);
    const [activeSlide, setActiveSlide] = useState(0);
    const chartRef = useRef(null);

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
                            <span className="badge">PEPTIDE SALES & CUSTOM SYNTHESIS</span>
                            <h1 className="hero-title">
                                Unlock Cellular Potential,<br />
                                <span className="text-accent">Accelerate R&D</span>
                            </h1>
                            <p className="hero-subtitle">
                                Premium peptides of uncompromised purity (99%+). Engineered for health preservation and breakthrough R&D.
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
                            </div>
                        </div>

                        {/* Right Column: 3D Orbit SVG Molecule */}
                        <div className="hero-visual">
                            <svg className="floating-peptide" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <defs>
                                    <filter id="glow-teal" x="-20%" y="-20%" width="140%" height="140%">
                                        <feGaussianBlur stdDeviation="4" result="blur" />
                                        <feComposite in="SourceGraphic" in2="blur" operator="over" />
                                    </filter>
                                    <filter id="glow-blue" x="-20%" y="-20%" width="140%" height="140%">
                                        <feGaussianBlur stdDeviation="4" result="blur" />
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

                        <div ref={chartRef} className="assurance-chart-container">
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
                    <div className="section-header">
                        <span className="section-tag">WORKFLOW</span>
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
                                        onMouseEnter={() => setActiveStep(idx)}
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
                    <div className="section-header">
                        <span className="section-tag">STANDARDS</span>
                        <h2 className="section-title">Sterile Cleanroom & Standards</h2>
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

                    {/* Mobile Carousel (visible on Mobile) */}
                    <div className="standards-mobile-carousel">
                        <div className="carousel-slide-wrapper">
                            <div className="standard-card">
                                <div className="standard-card-image-wrapper">
                                    <img
                                        src={standardCards[activeSlide].image}
                                        alt="Cleanroom Facility"
                                        className="standard-card-image"
                                        loading="lazy"
                                    />
                                </div>
                            </div>
                        </div>
                        <div className="carousel-dots">
                            {standardCards.map((_, idx) => (
                                <button
                                    key={idx}
                                    type="button"
                                    className={`carousel-dot ${activeSlide === idx ? 'active' : ''}`}
                                    onClick={() => setActiveSlide(idx)}
                                ></button>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* Local Trust Network / Regional Partners */}
            <section className="agents-section">
                <div className="section-container">
                    <div className="section-header">
                        <span className="section-tag">PARTNERS</span>
                        <h2 className="section-title">Regional Partners Network</h2>
                        <p className="section-desc">
                            Direct connection with regional partners to guarantee safe customs, technical usage support, and seamless B2B procurement.
                        </p>
                    </div>

                    <div className="agents-grid">
                        
                        {/* Carlos Ortiz */}
                        <div className="agent-card">
                            <div className="agent-header">
                                <div className="agent-meta">
                                    <div className="partner-status-row">
                                        <span className="agent-country">Paraguay / LATAM</span>
                                        <span className="partner-status-pulse" title="Active Online">
                                            <span className="pulse-dot"></span>
                                            <span className="pulse-text">Online</span>
                                        </span>
                                    </div>
                                    <h4 className="agent-name">
                                        Ing. Carlos Ortiz
                                        <span className="verified-badge-icon" title="PEPMAKE Official Partner">✓</span>
                                    </h4>
                                    <span className="agent-title">Latin America Regional Partner</span>
                                </div>
                                <div className="agent-avatar">
                                    <img src="/images/carlos_avatar.webp" alt="Ing. Carlos Ortiz" className="partner-img" loading="lazy" />
                                </div>
                            </div>
                            
                            <p className="agent-desc">
                                Securing zero-tariff customs routes, handling local logistics, and providing direct Spanish scientific advisory.
                            </p>
                            
                            <div className="partner-capabilities">
                                <span className="cap-badge">🛡️ Customs Guarantee</span>
                                <span className="cap-badge">📦 Local Dispatch</span>
                                <span className="cap-badge">💬 Spanish Advisor</span>
                            </div>
                            
                            <div className="agent-contacts">
                                {/* TODO: Add real WhatsApp number for Paraguay/LATAM partner */}
                                <a href="/contact" className="btn-agent-whatsapp" onClick={(e) => { e.preventDefault(); window.location.href = '/contact'; }}>
                                    <svg className="whatsapp-icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.503-5.733-1.464L0 24zm6.59-4.846c1.6.95 3.198 1.451 4.797 1.453 5.485.002 9.948-4.412 9.95-9.833.001-2.627-1.02-5.1-2.875-6.958C16.602 1.957 14.135.938 11.999.937A9.873 9.873 0 0 0 2.155 10.77c-.002 1.637.426 3.238 1.242 4.673l-.997 3.645 3.746-.981.18-.108c.001 0 0 0 0 0z" />
                                    </svg>
                                    <span>Contact</span>
                                </a>
                                <a href="mailto:paraguay@pepmake.com" className="btn-agent-email" title="Send Email">📧</a>
                            </div>
                        </div>

                        {/* Sarah Jenkins */}
                        <div className="agent-card">
                            <div className="agent-header">
                                <div className="agent-meta">
                                    <div className="partner-status-row">
                                        <span className="agent-country">United States / NA</span>
                                        <span className="partner-status-pulse" title="Active Online">
                                            <span className="pulse-dot"></span>
                                            <span className="pulse-text">Online</span>
                                        </span>
                                    </div>
                                    <h4 className="agent-name">
                                        Dr. Sarah Jenkins
                                        <span className="verified-badge-icon" title="PEPMAKE Official Partner">✓</span>
                                    </h4>
                                    <span className="agent-title">North America Partner</span>
                                </div>
                                <div className="agent-avatar">
                                    <img src="/images/sarah_avatar.webp" alt="Dr. Sarah Jenkins" className="partner-img" loading="lazy" />
                                </div>
                            </div>
                            
                            <p className="agent-desc">
                                Advising on FDA customs import declarations, managing corporate B2B procurement, and cold-chain transport setup.
                            </p>
                            
                            <div className="partner-capabilities">
                                <span className="cap-badge">📄 FDA Compliance</span>
                                <span className="cap-badge">💼 Corporate B2B</span>
                                <span className="cap-badge">❄️ Cold-chain Lead</span>
                            </div>
                            
                            <div className="agent-contacts">
{/* TODO: Add real WhatsApp number for USA/NA partner */}
                                <a href="/contact" className="btn-agent-whatsapp" onClick={(e) => { e.preventDefault(); window.location.href = '/contact'; }}>
                                    <svg className="whatsapp-icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.503-5.733-1.464L0 24zm6.59-4.846c1.6.95 3.198 1.451 4.797 1.453 5.485.002 9.948-4.412 9.95-9.833.001-2.627-1.02-5.1-2.875-6.958C16.602 1.957 14.135.938 11.999.937A9.873 9.873 0 0 0 2.155 10.77c-.002 1.637.426 3.238 1.242 4.673l-.997 3.645 3.746-.981.18-.108c.001 0 0 0 0 0z" />
                                    </svg>
                                    <span>Contact</span>
                                </a>
                                <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="btn-agent-social" title="LinkedIn">
                                    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                                        <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                                    </svg>
                                </a>
                            </div>
                        </div>

                        {/* Oliver Brooks */}
                        <div className="agent-card">
                            <div className="agent-header">
                                <div className="agent-meta">
                                    <div className="partner-status-row">
                                        <span className="agent-country">United Kingdom / EU</span>
                                        <span className="partner-status-pulse" title="Active Online">
                                            <span className="pulse-dot"></span>
                                            <span className="pulse-text">Online</span>
                                        </span>
                                    </div>
                                    <h4 className="agent-name">
                                        Dr. Oliver Brooks
                                        <span className="verified-badge-icon" title="PEPMAKE Official Partner">✓</span>
                                    </h4>
                                    <span className="agent-title">Europe Regional Partner</span>
                                </div>
                                <div className="agent-avatar">
                                    <img src="/images/oliver_avatar.webp" alt="Dr. Oliver Brooks" className="partner-img" loading="lazy" />
                                </div>
                            </div>
                            
                            <p className="agent-desc">
                                Guiding custom peptide reconstitution and solubility, and direct regional after-sales dispute resolution.
                            </p>
                            
                            <div className="partner-capabilities">
                                <span className="cap-badge">📖 Reconstitution Guide</span>
                                <span className="cap-badge">🤝 Direct After-sales</span>
                                <span className="cap-badge">🇪🇺 GDPR Secured</span>
                            </div>
                            
                            <div className="agent-contacts">
{/* TODO: Add real WhatsApp number for UK/EU partner */}
                                <a href="/contact" className="btn-agent-whatsapp" onClick={(e) => { e.preventDefault(); window.location.href = '/contact'; }}>
                                    <svg className="whatsapp-icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.503-5.733-1.464L0 24zm6.59-4.846c1.6.95 3.198 1.451 4.797 1.453 5.485.002 9.948-4.412 9.95-9.833.001-2.627-1.02-5.1-2.875-6.958C16.602 1.957 14.135.938 11.999.937A9.873 9.873 0 0 0 2.155 10.77c-.002 1.637.426 3.238 1.242 4.673l-.997 3.645 3.746-.981.18-.108c.001 0 0 0 0 0z" />
                                    </svg>
                                    <span>Contact</span>
                                </a>
                                <a href="mailto:europe@pepmake.com" className="btn-agent-email" title="Send Email">📧</a>
                            </div>
                        </div>

                    </div>
                </div>
            </section>
        </>
    );
}
