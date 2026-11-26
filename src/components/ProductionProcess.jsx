import { useEffect, useState } from 'react';
import { useI18n } from '../i18n';
import '../styles/pages/home.css';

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

export default function ProductionProcess() {
    const { t } = useI18n();
    const [activeStep, setActiveStep] = useState(0);

    useEffect(() => {
        const interval = setInterval(() => {
            setActiveStep((prev) => (prev + 1) % processSteps.length);
        }, 6000);
        return () => clearInterval(interval);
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
        <section id="production-process" className="synthesis-process-section">
            <div className="section-container">
                <div className="section-header" style={{ textAlign: 'center', maxWidth: '720px', margin: '0 auto 36px auto' }}>
                    <span className="section-eyebrow"><span className="eyebrow-num">04</span>Process</span>
                    <h2 className="section-title">{t('home.processTitle')}</h2>
                    <p className="section-desc">
                        {t('home.processDesc')}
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
                            <h4 className="process-card-subtitle">{processSteps[activeStep].subtitle}</h4>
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
    );
}
