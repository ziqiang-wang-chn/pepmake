import React, { useState } from 'react';

const aaWeights = {
    'A': 71.08, 'R': 156.19, 'N': 114.10, 'D': 115.09, 'C': 103.14,
    'Q': 128.13, 'E': 129.12, 'G': 57.05,  'H': 137.14, 'I': 113.16,
    'L': 113.16, 'K': 128.17, 'M': 131.19, 'F': 147.18, 'P': 97.12,
    'S': 87.08,  'T': 101.10, 'W': 186.21, 'Y': 163.18, 'V': 99.13
};

const purityOptions = [
    { label: '98%+', desc: 'R&D Recommended', val: '98%+ (High-Purity)' },
    { label: '99%+', desc: 'Ultra-pure', val: '99%+ (Precision Grade)' },
    { label: '95%', desc: 'Routine Grade', val: '95%+ (Routine Grade)' },
    { label: '90%', desc: 'Crude Grade', val: '90%+ (Crude Grade)' }
];

const quantityOptions = [
    { label: '1-4 mg', val: '1-4 mg' },
    { label: '5-9 mg', val: '5-9 mg' },
    { label: '10-14 mg', val: '10-14 mg' },
    { label: '15-19 mg', val: '15-19 mg' },
    { label: 'Custom Bulk', val: 'Custom Bulk (20mg+ / gram scales)' }
];

const modOptions = [
    { id: 'acet', label: 'N-Terminal Acetylation', val: 'N-Terminal Acetylation (Acetylation)' },
    { id: 'amid', label: 'C-Terminal Amidation', val: 'C-Terminal Amidation (Amidation)' },
    { id: 'biot', label: 'Biotinylation', val: 'Biotinylation (Biotin Tag)' },
    { id: 'disu', label: 'Disulfide Bond Cyclic', val: 'Disulfide Bond (Disulfide Ring)' },
    { id: 'fitc', label: 'FITC Fluorescent Labeling', val: 'FITC Labeling (FITC)' },
    { id: 'isot', label: 'Stable Isotope Labeling', val: 'Stable Isotope Labeling' }
];

export default function Custom() {
    const [sequence, setSequence] = useState('');
    const [purity, setPurity] = useState(purityOptions[0].val);
    const [quantity, setQuantity] = useState(quantityOptions[0].val);
    const [mods, setMods] = useState([]);
    
    const [userName, setUserName] = useState('');
    const [userEmail, setUserEmail] = useState('');
    const [userOrg, setUserOrg] = useState('');
    const [instructions, setInstructions] = useState('');
    
    const [submittedEmail, setSubmittedEmail] = useState('');
    const [isSubmitted, setIsSubmitted] = useState(false);

    const handleSeqChange = (e) => {
        const cleaned = e.target.value.toUpperCase().replace(/[^A-Z]/g, '');
        setSequence(cleaned);
    };

    const handleModChange = (val) => {
        setMods(prev => 
            prev.includes(val) ? prev.filter(m => m !== val) : [...prev, val]
        );
    };

    const len = sequence.length;
    const weight = len === 0 ? 0.00 : (18.02 + sequence.split('').reduce((sum, char) => sum + (aaWeights[char] || 110.00), 0));

    const handleSubmit = (e) => {
        e.preventDefault();
        setSubmittedEmail(userEmail);
        setIsSubmitted(true);
    };

    const handleReset = () => {
        setSequence('');
        setPurity(purityOptions[0].val);
        setQuantity(quantityOptions[0].val);
        setMods([]);
        setUserName('');
        setUserEmail('');
        setUserOrg('');
        setInstructions('');
        setIsSubmitted(false);
    };

    const maxNodes = 12;
    const renderVisualNodes = () => {
        if (len === 0) {
            return <span className="visual-placeholder">Please enter amino acid sequence above to inspect your molecular structure...</span>;
        }

        const nodesCount = Math.min(len, maxNodes);
        const elements = [];

        for (let i = 0; i < nodesCount; i++) {
            const char = sequence[i];
            const isColored = ['C', 'K', 'H', 'Y'].includes(char);
            
            elements.push(
                <div key={`node-${i}`} className={`peptide-node ${isColored ? 'peptide-node-colored' : ''}`}>
                    {char}
                </div>
            );

            if (i < nodesCount - 1) {
                elements.push(<div key={`bond-${i}`} className="peptide-bond"></div>);
            }
        }

        if (len > maxNodes) {
            elements.push(<div key="bond-extra" className="peptide-bond"></div>);
            elements.push(
                <div key="node-extra" className="peptide-node node-extra">
                    +{len - maxNodes}
                </div>
            );
        }

        return elements;
    };

    return (
        <>
            <section className="page-hero">
                <div className="section-container">
                    <span className="badge">CUSTOM SYNTHESIS</span>
                    <h1 className="page-title">Customize Your Dedicated Peptide Sequence</h1>
                    <p className="page-subtitle">
                        Your innovative designs deserve to be synthesized with extreme precision under sterile cleanroom standards. Input and build your sequence here; we will deliver matching your specific purity, modification, and scale needs.
                    </p>
                </div>
            </section>

            <section className="customizer-section">
                <div className="section-container">
                    <div className="customizer-grid">
                        
                        <div className="customizer-builder">
                            <h2 className="block-title">1. Design Your Sequence & Parameters</h2>
                            
                            <div className="form-group">
                                <label htmlFor="peptideSeq" className="form-label">Enter your single-letter sequence (A-Z)</label>
                                <textarea 
                                    id="peptideSeq" 
                                    className="form-textarea sequence-input" 
                                    rows="3" 
                                    placeholder="e.g., ACDEFGHIKLMNPQRSTVWY..." 
                                    style={{ textTransform: 'uppercase', fontFamily: 'monospace', letterSpacing: '0.1em', fontSize: '1.1rem', fontWeight: 600 }}
                                    value={sequence}
                                    onChange={handleSeqChange}
                                />
                            </div>

                            <div className="peptide-visual-wrapper">
                                <span className="visual-label">Your Peptide Chain Molecular Graphic (Real-time)</span>
                                <div id="peptideVisualChain" className="peptide-visual-chain">
                                    {renderVisualNodes()}
                                </div>
                                <div className="sequence-stats">
                                    <div className="stat-item">
                                        <span className="stat-lbl">Amino Acid Length:</span>
                                        <span id="seqLen" className="stat-val">{len}</span>
                                    </div>
                                    <div className="stat-item">
                                        <span className="stat-lbl">Estimated Molecular Weight:</span>
                                        <span id="seqWeight" className="stat-val">{weight.toFixed(2)} M.W.</span>
                                    </div>
                                </div>
                            </div>

                            <div className="parameters-group">
                                <div className="parameter-item">
                                    <label className="form-label">Your Required Purity Standard</label>
                                    <div className="btn-group-selector" id="puritySelector">
                                        {purityOptions.map((opt) => (
                                            <button 
                                                key={opt.val}
                                                type="button" 
                                                className={`btn-selector ${purity === opt.val ? 'active' : ''}`}
                                                onClick={() => setPurity(opt.val)}
                                            >
                                                {opt.label} <small>{opt.desc}</small>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="parameter-item">
                                    <label className="form-label">Your Desired Finished Quantity</label>
                                    <div className="btn-group-selector" id="quantitySelector">
                                        {quantityOptions.map((opt) => (
                                            <button 
                                                key={opt.val}
                                                type="button" 
                                                className={`btn-selector ${quantity === opt.val ? 'active' : ''}`}
                                                onClick={() => setQuantity(opt.val)}
                                            >
                                                {opt.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="parameter-item">
                                    <label className="form-label">Your Molecular Modifications & Labels (Multi-select)</label>
                                    <div className="checkbox-grid">
                                        {modOptions.map((opt) => (
                                            <label key={opt.id} className="checkbox-container">
                                                <input 
                                                    type="checkbox" 
                                                    name="modification" 
                                                    value={opt.val}
                                                    checked={mods.includes(opt.val)}
                                                    onChange={() => handleModChange(opt.val)}
                                                />
                                                <span className="checkmark"></span>
                                                {opt.label}
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="customizer-form-card">
                            <h2 className="block-title">2. Submit Your Custom Scheme</h2>
                            
                            {!isSubmitted ? (
                                <>
                                    <p className="form-intro">
                                        Once you finish designing the parameters, leave your contact details here. Your project manager and technical consultant will conduct a feasibility study of your sequence within 24 hours, sending the routing and quote to your inbox.
                                    </p>

                                    <form id="customInquiryForm" className="inquiry-form" onSubmit={handleSubmit}>
                                        <div className="form-group">
                                            <label htmlFor="customUserName" className="form-label">How should we address you?</label>
                                            <input 
                                                type="text" 
                                                id="customUserName" 
                                                className="form-input" 
                                                placeholder="Name / Contact Person" 
                                                value={userName}
                                                onChange={(e) => setUserName(e.target.value)}
                                                required 
                                            />
                                        </div>

                                        <div className="form-group">
                                            <label htmlFor="customUserEmail" className="form-label">Your contact email?</label>
                                            <input 
                                                type="email" 
                                                id="customUserEmail" 
                                                className="form-input" 
                                                placeholder="name@domain.com" 
                                                value={userEmail}
                                                onChange={(e) => setUserEmail(e.target.value)}
                                                required 
                                            />
                                        </div>

                                        <div className="form-group">
                                            <label htmlFor="customUserOrg" className="form-label">Your organization or company (Optional)</label>
                                            <input 
                                                type="text" 
                                                id="customUserOrg" 
                                                className="form-input" 
                                                placeholder="R&D Institute / Enterprise / Personal Project" 
                                                value={userOrg}
                                                onChange={(e) => setUserOrg(e.target.value)}
                                            />
                                        </div>

                                        <div className="form-group">
                                            <label htmlFor="customNotes" className="form-label">Your special preparation request and project context description</label>
                                            <textarea 
                                                id="customNotes" 
                                                className="form-textarea" 
                                                rows="3" 
                                                placeholder="Solubility preferences, specific counter-ion limits (e.g. TFA-free), or specific concentration requirements in in-vitro models, etc..." 
                                                value={instructions}
                                                onChange={(e) => setInstructions(e.target.value)}
                                            />
                                        </div>

                                        <div className="form-footer">
                                            <button type="submit" className="btn btn-primary btn-submit" style={{ width: '100%' }}>
                                                <span>Submit Your Custom Peptide Sequence</span>
                                                <svg className="submit-icon" width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                    <path d="M1 8H15M15 8L8 1M15 8L8 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                                </svg>
                                            </button>
                                        </div>
                                    </form>
                                </>
                            ) : (
                                <div className="submit-success-message">
                                    <div className="success-icon">✓</div>
                                    <h3 className="success-title">Your Custom Sequence Has Been Submitted for Assessment</h3>
                                    <p className="success-desc">
                                        Our laboratory has received your custom sequence specifications. Your dedicated project consultant will evaluate synthesis routes and counter-ion options, delivering the assessment and quote to your email within 24 hours: <span className="text-semibold">{submittedEmail}</span>.
                                    </p>
                                    <button type="button" className="btn btn-secondary btn-sm" style={{ width: '100%', marginTop: '20px' }} onClick={handleReset}>Design and Submit Another Sequence</button>
                                </div>
                            )}
                        </div>

                    </div>
                </div>
            </section>
        </>
    );
}
