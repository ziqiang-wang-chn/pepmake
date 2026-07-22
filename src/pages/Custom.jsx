import React, { useState } from 'react';
import { Link } from 'react-router-dom';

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
            {/* Reduced height page hero without badge (Request 6) */}
            <section className="page-hero" style={{ padding: '20px 20px 10px 20px' }}>
                <div className="section-container">
                    <h1 className="page-title" style={{ fontSize: '1.75rem', marginBottom: '6px' }}>Peptide Customization</h1>
                    <p className="page-subtitle" style={{ marginBottom: '10px' }}>
                        Sterile, GMP-compliant custom peptide synthesis tailored to your exact experimental or commercial specifications.
                    </p>
                </div>
            </section>

            <section className="customizer-section" style={{ paddingTop: '10px' }}>
                <div className="section-container">
                    {/* TOP SECTION: Custom Quote Request Form (Request 8: 放到最上面) */}
                    <div className="customizer-form-card" style={{ maxWidth: '800px', margin: '0 auto 40px auto', padding: '24px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-primary)' }}>
                        <h2 className="block-title" style={{ fontSize: '1.4rem', marginBottom: '8px' }}>Submit Custom Quote Request</h2>
                        
                        {!isSubmitted ? (
                            <>
                                <p className="form-intro" style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '20px' }}>
                                    Submit your target sequence or specifications. Our synthesis lab director will review feasibility and email your quote within 24 hours.
                                </p>

                                <form className="inquiry-form" onSubmit={handleSubmit}>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                                        <div className="form-group">
                                            <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem' }}>Full Name *</label>
                                            <input 
                                                type="text" 
                                                className="form-input" 
                                                placeholder="Dr. Recipient Name" 
                                                value={userName}
                                                onChange={(e) => setUserName(e.target.value)}
                                                required 
                                            />
                                        </div>

                                        <div className="form-group">
                                            <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem' }}>Email Address *</label>
                                            <input 
                                                type="email" 
                                                className="form-input" 
                                                placeholder="name@institution.com" 
                                                value={userEmail}
                                                onChange={(e) => setUserEmail(e.target.value)}
                                                required 
                                            />
                                        </div>

                                        <div className="form-group">
                                            <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem' }}>Institution / Organization</label>
                                            <input 
                                                type="text" 
                                                className="form-input" 
                                                placeholder="University / Biotech Lab" 
                                                value={userOrg}
                                                onChange={(e) => setUserOrg(e.target.value)}
                                            />
                                        </div>
                                    </div>

                                    <div className="form-group" style={{ marginBottom: '20px' }}>
                                        <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem' }}>Amino Acid Sequence & Specifications *</label>
                                        <textarea 
                                            className="form-textarea" 
                                            rows="4" 
                                            placeholder="Example: Ac-HGEGTFTSDVSSYLEGQAAKEFIAWLVKGR-NH2, Purity >98%, Quantity: 50mg"
                                            value={specifications}
                                            onChange={(e) => setSpecifications(e.target.value)}
                                            required
                                        ></textarea>
                                    </div>

                                    <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '14px', fontWeight: 700 }}>
                                        🚀 Submit Synthesis Quote Request
                                    </button>
                                </form>
                            </>
                        ) : (
                            <div className="submission-success" style={{ textAlign: 'center', padding: '30px 10px' }}>
                                <div className="success-icon" style={{ fontSize: '2.5rem', marginBottom: '12px' }}>✓</div>
                                <h3 className="success-title" style={{ color: 'var(--accent-color)', fontWeight: 700, marginBottom: '8px' }}>Quote Request Received</h3>
                                <p className="success-desc" style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '20px' }}>
                                    Thank you, <span style={{ fontWeight: 700 }}>{userName}</span>. Our synthesis lab director has received your specifications and will reply to <span style={{ fontWeight: 700 }}>{submittedEmail}</span> within 24 hours.
                                </p>
                                <button type="button" className="btn btn-secondary" onClick={handleReset}>
                                    Submit Another Request
                                </button>
                            </div>
                        )}
                    </div>

                    {/* BOTTOM SECTION: Explanatory & Descriptive Capabilities (Request 8: 说明性内容放到下方) */}
                    <div style={{ maxWidth: '1000px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '28px' }}>
                        <h2 className="block-title" style={{ fontSize: '1.4rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>Synthesis Capabilities & Standards</h2>
                        <p className="capabilities-intro" style={{ color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                            PepMake operates state-of-the-art cleanroom laboratories equipped with automated solid-phase and liquid-phase peptide synthesizers. Our professional synthesis team handles complex modifications and large-scale manufacturing requests.
                        </p>

                        <div className="capabilities-list" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
                            <div className="capability-card" style={{ padding: '20px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-secondary)' }}>
                                <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>✓ Purity & Scaling Options</h4>
                                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.5' }}>
                                    Purity grades ranging from 90%, 95%, 98%+ up to 99%+ (precision chromatographic grade). Quantities available from milligram (mg) research scale to kilogram (kg) commercial scale.
                                </p>
                            </div>

                            <div className="capability-card" style={{ padding: '20px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-secondary)' }}>
                                <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>✓ Modifications & Labeling</h4>
                                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.5' }}>
                                    N-Terminal Acetylation, C-Terminal Amidation, Biotinylation, Phosphorylation, Stable Isotope Labeling, FITC/FAM Dye labeling, and Disulfide Bond Cycling.
                                </p>
                            </div>

                            <div className="capability-card" style={{ padding: '20px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-secondary)' }}>
                                <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>✓ Validation & QC Documentation</h4>
                                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.5' }}>
                                    Every custom batch is verified by analytical HPLC chromatography and Mass Spectrometry (MS) mass verification. Full certificate of analysis (COA) is shipped with each order.
                                </p>
                            </div>
                        </div>

                        {/* Direct Support Card */}
                        <div className="direct-expert-card" style={{ border: '1px solid var(--accent-color)', borderRadius: 'var(--border-radius-md)', padding: '20px', backgroundColor: 'rgba(13, 148, 136, 0.04)' }}>
                            <h4 style={{ color: 'var(--accent-color)', fontWeight: 700, marginBottom: '6px' }}>💬 Get Instant Feasibility Assessment</h4>
                            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                                Connect directly with our synthesis team on WhatsApp or Telegram for a quick 1-on-1 assessment of your sequence complexity and lead times.
                            </p>
                            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                                <Link to="/contact" className="btn btn-sm btn-primary">➔ Contact Support Center</Link>
                                <a href="mailto:support@pepmake.com" className="btn btn-sm btn-secondary">Email Spec-Sheet</a>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </>
    );
}
