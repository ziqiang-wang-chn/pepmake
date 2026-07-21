import React, { useState } from 'react';

export default function Custom() {
    const [userName, setUserName] = useState('');
    const [userEmail, setUserEmail] = useState('');
    const [userOrg, setUserOrg] = useState('');
    const [specifications, setSpecifications] = useState('');
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [submittedEmail, setSubmittedEmail] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        setSubmittedEmail(userEmail);
        setIsSubmitted(true);
    };

    const handleReset = () => {
        setUserName('');
        setUserEmail('');
        setUserOrg('');
        setSpecifications('');
        setIsSubmitted(false);
    };

    return (
        <>
            <section className="page-hero">
                <div className="section-container">
                    <span className="badge">CUSTOM SYNTHESIS</span>
                    <h1 className="page-title">Peptide Customization</h1>
                    <p className="page-subtitle">
                        Sterile, GMP-compliant custom peptide synthesis tailored to your exact experimental or commercial specifications.
                    </p>
                </div>
            </section>

            <section className="customizer-section">
                <div className="section-container">
                    <div className="customizer-grid">
                        
                        {/* Left Column: Custom Synthesis Capabilities */}
                        <div className="customizer-builder" style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
                            <h2 className="block-title">Synthesis Capabilities & Standards</h2>
                            <p className="capabilities-intro" style={{ color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                                PepMake operates state-of-the-art cleanroom laboratories equipped with automated solid-phase and liquid-phase peptide synthesizers. Our professional synthesis team handles complex modifications and large-scale manufacturing requests.
                            </p>

                            <div className="capabilities-list" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                <div className="capability-card" style={{ padding: '16px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-secondary)' }}>
                                    <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>✓ Purity & Scaling Options</h4>
                                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                                        Purity grades ranging from 90%, 95%, 98%+ up to 99%+ (precision chromatographic grade). Quantities available from milligram (mg) research scale to kilogram (kg) commercial scale.
                                    </p>
                                </div>

                                <div className="capability-card" style={{ padding: '16px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-secondary)' }}>
                                    <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>✓ Modifications & Labeling</h4>
                                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                                        N-Terminal Acetylation, C-Terminal Amidation, Biotinylation, Phosphorylation, Stable Isotope Labeling, FITC/FAM Dye labeling, and Disulfide Bond Cycling.
                                    </p>
                                </div>

                                <div className="capability-card" style={{ padding: '16px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-secondary)' }}>
                                    <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>✓ Validation & QC Documentation</h4>
                                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                                        Every custom batch is verified by analytical HPLC chromatography and Mass Spectrometry (MS) mass verification. Full certificate of analysis (COA) is shipped with each order.
                                    </p>
                                </div>
                            </div>

                            {/* Direct Social Channels Card */}
                            <div className="direct-expert-card" style={{ border: '1px solid var(--accent-color)', borderRadius: 'var(--border-radius-md)', padding: '20px', backgroundColor: 'rgba(13, 148, 136, 0.04)', marginTop: '12px' }}>
                                <h4 style={{ color: 'var(--accent-color)', fontWeight: 700, marginBottom: '6px' }}>💬 Get Instant Feasibility Assessment</h4>
                                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                                    Connect directly with our synthesis team on WhatsApp or Telegram for a quick 1-on-1 assessment of your sequence complexity and lead times.
                                </p>
                                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                                    <a href="#/contact" className="btn btn-sm btn-primary">➔ Contact Support Center</a>
                                    <a href="mailto:support@pepmake.com" className="btn btn-sm btn-secondary">Email Spec-Sheet</a>
                                </div>
                            </div>
                        </div>

                        {/* Right Column: Custom Inquiry Submission Form */}
                        <div className="customizer-form-card">
                            <h2 className="block-title">Submit Custom Quote Request</h2>
                            
                            {!isSubmitted ? (
                                <>
                                    <p className="form-intro" style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '20px' }}>
                                        Submit your target sequence or specifications. Our synthesis lab director will review feasibility and email your quote within 24 hours.
                                    </p>

                                    <form className="inquiry-form" onSubmit={handleSubmit}>
                                        <div className="form-group" style={{ marginBottom: '16px' }}>
                                            <label className="form-label">Full Name</label>
                                            <input 
                                                type="text" 
                                                className="form-input" 
                                                placeholder="Dr. Recipient Name" 
                                                value={userName}
                                                onChange={(e) => setUserName(e.target.value)}
                                                required 
                                            />
                                        </div>

                                        <div className="form-group" style={{ marginBottom: '16px' }}>
                                            <label className="form-label">Email Address</label>
                                            <input 
                                                type="email" 
                                                className="form-input" 
                                                placeholder="name@institution.com" 
                                                value={userEmail}
                                                onChange={(e) => setUserEmail(e.target.value)}
                                                required 
                                            />
                                        </div>

                                        <div className="form-group" style={{ marginBottom: '16px' }}>
                                            <label className="form-label">Institution / Company (Optional)</label>
                                            <input 
                                                type="text" 
                                                className="form-input" 
                                                placeholder="University or Bio-tech Corp" 
                                                value={userOrg}
                                                onChange={(e) => setUserOrg(e.target.value)}
                                            />
                                        </div>

                                        <div className="form-group" style={{ marginBottom: '24px' }}>
                                            <label className="form-label">Synthesis Specifications</label>
                                            <textarea 
                                                className="form-textarea" 
                                                rows="6" 
                                                placeholder="Paste sequence here (e.g. ACDEF-NH2), specify purity requirements (e.g. 98%), modifications, and scale (e.g. 5mg)." 
                                                value={specifications}
                                                onChange={(e) => setSpecifications(e.target.value)}
                                                required
                                                style={{ fontSize: '0.9rem', lineHeight: '1.5' }}
                                            />
                                        </div>

                                        <div className="form-footer">
                                            <button type="submit" className="btn btn-primary" style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                                                <span>Request Feasibility & Quote</span>
                                                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                    <path d="M1 8H15M15 8L8 1M15 8L8 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                                </svg>
                                            </button>
                                        </div>
                                    </form>
                                </>
                            ) : (
                                <div className="submit-success-message" style={{ textAlign: 'center', padding: '40px 20px' }}>
                                    <div className="success-icon" style={{ fontSize: '3rem', color: 'var(--accent-color)', marginBottom: '16px' }}>✓</div>
                                    <h3 className="success-title" style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary)' }}>Inquiry Request Received</h3>
                                    <p className="success-desc" style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                                        Our synthesis expert team has received your specifications. A formal feasibility report and commercial quote will be sent to <span className="text-semibold" style={{ fontWeight: 600, color: 'var(--accent-color)' }}>{submittedEmail}</span> within 24 hours.
                                    </p>
                                    <button 
                                        type="button" 
                                        className="btn btn-secondary btn-sm" 
                                        style={{ width: '100%', marginTop: '24px' }} 
                                        onClick={handleReset}
                                    >
                                        Submit Another Inquiry
                                    </button>
                                </div>
                            )}
                        </div>

                    </div>
                </div>
            </section>
        </>
    );
}
