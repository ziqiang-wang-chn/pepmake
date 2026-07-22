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
                                    <Link to="/contact" className="btn btn-sm btn-primary">➔ Contact Support Center</Link>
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

            {/* Service Capabilities — Detailed Modification Options */}
            <section className="custom-services-section" style={{ padding: '80px 0 60px 0', backgroundColor: 'var(--bg-secondary)' }}>
                <div className="section-container">
                    <span className="section-tag">SERVICE CAPABILITIES</span>
                    <h2 className="section-title" style={{ marginBottom: '16px' }}>Comprehensive Modification & Synthesis Services</h2>
                    <p style={{ textAlign: 'center', maxWidth: '750px', margin: '0 auto 48px auto', fontSize: '0.95rem', color: 'var(--text-muted)', lineHeight: '1.65' }}>
                        Beyond standard linear peptide synthesis, our laboratory offers an extensive range of chemical modifications and specialized services to support advanced research applications. Each modification is verified by HPLC and MS as part of our standard quality control protocol.
                    </p>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
                        <div style={{ padding: '24px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-primary)' }}>
                            <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '10px' }}>N-Terminal Modifications</h4>
                            <p style={{ fontSize: '0.88rem', lineHeight: '1.65', color: 'var(--text-muted)' }}>
                                Acetylation (Ac-), biotinylation, FITC and FAM fluorescent dye labeling, palmitoylation (Pal-), and pyroglutamic acid (pGlu) cyclization for stability-enhanced peptide sequences. N-terminal modifications are confirmed by MS mass shift analysis.
                            </p>
                        </div>
                        <div style={{ padding: '24px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-primary)' }}>
                            <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '10px' }}>C-Terminal Modifications</h4>
                            <p style={{ fontSize: '0.88rem', lineHeight: '1.65', color: 'var(--text-muted)' }}>
                                Amidation (-NH2), methyl ester (-OMe), and custom C-terminal conjugates including PEG linkers for improved solubility. C-terminal amidation is strongly recommended for peptides intended for biological assays to enhance metabolic stability.
                            </p>
                        </div>
                        <div style={{ padding: '24px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-primary)' }}>
                            <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '10px' }}>Side-Chain Modifications</h4>
                            <p style={{ fontSize: '0.88rem', lineHeight: '1.65', color: 'var(--text-muted)' }}>
                                Phosphorylation (pTyr, pSer, pThr), methylation (Lys/Arg), acetylation (Lys), sulfation (Tyr), and glycosylation at serine or threonine residues. These post-translational modifications are critical for generating biologically relevant peptide analogs.
                            </p>
                        </div>
                        <div style={{ padding: '24px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-primary)' }}>
                            <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '10px' }}>Cyclization & Disulfide Bridges</h4>
                            <p style={{ fontSize: '0.88rem', lineHeight: '1.65', color: 'var(--text-muted)' }}>
                                Intramolecular disulfide bond formation (Cys-Cys), head-to-tail backbone cyclization, and side-chain-to-tail lactam bridges. Cyclic peptides often exhibit enhanced receptor selectivity and proteolytic resistance compared to their linear counterparts.
                            </p>
                        </div>
                        <div style={{ padding: '24px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-primary)' }}>
                            <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '10px' }}>Isotope Labeling & Conjugation</h4>
                            <p style={{ fontSize: '0.88rem', lineHeight: '1.65', color: 'var(--text-muted)' }}>
                                Stable isotope labeling with 13C/15N-labeled amino acids for NMR structural studies and quantitative proteomics. BSA, KLH, and OVA carrier protein conjugation for antibody production and immunization protocols.
                            </p>
                        </div>
                        <div style={{ padding: '24px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-primary)' }}>
                            <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '10px' }}>Salt Exchange Services</h4>
                            <p style={{ fontSize: '0.88rem', lineHeight: '1.65', color: 'var(--text-muted)' }}>
                                TFA-to-acetate and TFA-to-hydrochloride counter-ion exchange using ion-exchange chromatography. Acetate salts are preferred for cell-based assays where residual TFA can cause cytotoxic effects or interfere with sensitive biological readouts.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Quality Control Process */}
            <section className="custom-quality-section" style={{ padding: '80px 0 60px 0', backgroundColor: 'var(--bg-primary)' }}>
                <div className="section-container" style={{ maxWidth: '900px' }}>
                    <span className="section-tag">QUALITY CONTROL</span>
                    <h2 className="section-title" style={{ marginBottom: '32px' }}>Multi-Point Quality Control Process</h2>

                    <p style={{ fontSize: '1rem', lineHeight: '1.7', color: 'var(--text-secondary)', marginBottom: '36px' }}>
                        Every custom peptide undergoes a structured QC workflow before release. Our analytical suite operates continuously to ensure that every batch identified with a PM batch number meets its specified purity target and identity confirmation. The following analytical methods are applied to every custom synthesis order at no additional cost.
                    </p>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                        <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start', padding: '20px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-secondary)' }}>
                            <span style={{ flex: '0 0 32px', height: '32px', borderRadius: '50%', backgroundColor: 'var(--accent-color)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem', fontWeight: 700 }}>1</span>
                            <div>
                                <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>Analytical HPLC (Purity Determination)</h4>
                                <p style={{ fontSize: '0.9rem', lineHeight: '1.6', color: 'var(--text-muted)' }}>
                                    Purified peptide is analyzed on a C18 reverse-phase column with a linear acetonitrile/water gradient. Purity is calculated as the percentage area of the target peak relative to total integrated peak area at 214 nm. A purity value of 98%+ means less than 2% of total detectable non-target material is present.
                                </p>
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start', padding: '20px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-secondary)' }}>
                            <span style={{ flex: '0 0 32px', height: '32px', borderRadius: '50%', backgroundColor: 'var(--accent-color)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem', fontWeight: 700 }}>2</span>
                            <div>
                                <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>ESI Mass Spectrometry (Identity Confirmation)</h4>
                                <p style={{ fontSize: '0.9rem', lineHeight: '1.6', color: 'var(--text-muted)' }}>
                                    Electrospray ionization mass spectrometry confirms that the observed molecular weight matches the theoretical mass within +/- 1 Da. The MS spectrum provides unambiguous identity verification and detects any residual protecting groups or incompletely cleaved sequences.
                                </p>
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start', padding: '20px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-secondary)' }}>
                            <span style={{ flex: '0 0 32px', height: '32px', borderRadius: '50%', backgroundColor: 'var(--accent-color)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem', fontWeight: 700 }}>3</span>
                            <div>
                                <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>Karl Fischer & Endotoxin Testing</h4>
                                <p style={{ fontSize: '0.9rem', lineHeight: '1.6', color: 'var(--text-muted)' }}>
                                    Residual water content is measured by coulometric Karl Fischer titration to ensure proper lyophilization. Endotoxin levels are quantified using the Limulus Amebocyte Lysate (LAL) assay, with pass criteria set at 0.1 EU/mg or lower depending on the intended research application.
                                </p>
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start', padding: '20px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-secondary)' }}>
                            <span style={{ flex: '0 0 32px', height: '32px', borderRadius: '50%', backgroundColor: 'var(--accent-color)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem', fontWeight: 700 }}>4</span>
                            <div>
                                <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>Certificate of Analysis (COA) Issuance</h4>
                                <p style={{ fontSize: '0.9rem', lineHeight: '1.6', color: 'var(--text-muted)' }}>
                                    All analytical data is compiled into a signed Certificate of Analysis bearing a unique batch identifier. The COA is shipped with your order and permanently archived in our batch-tracking database. You can verify any batch online through our Quality page using the batch number.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Pricing & Timeline */}
            <section className="custom-pricing-section" style={{ padding: '80px 0 60px 0', backgroundColor: 'var(--bg-secondary)' }}>
                <div className="section-container" style={{ maxWidth: '900px' }}>
                    <span className="section-tag">PRICING & TIMELINE</span>
                    <h2 className="section-title" style={{ marginBottom: '16px' }}>What Affects Cost & Turnaround Time</h2>
                    <p style={{ textAlign: 'center', maxWidth: '700px', margin: '0 auto 48px auto', fontSize: '0.95rem', color: 'var(--text-muted)', lineHeight: '1.65' }}>
                        Custom peptide pricing is not one-size-fits-all. The following factors influence your quote, and we provide full transparency on each before you commit. Typical turnaround for standard custom peptides is 2-3 weeks; complex projects may take 4-6 weeks depending on optimization requirements.
                    </p>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
                        <div style={{ padding: '24px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-primary)' }}>
                            <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>Sequence Length & Complexity</h4>
                            <p style={{ fontSize: '0.88rem', lineHeight: '1.65', color: 'var(--text-muted)' }}>
                                Peptides up to 30 amino acids are considered standard and are the most cost-effective. Longer sequences (30-50 AA) require extended synthesis cycles and intermediate purification, increasing cost. Sequences exceeding 50 residues may require fragment condensation strategies.
                            </p>
                        </div>
                        <div style={{ padding: '24px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-primary)' }}>
                            <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>Purity Grade Selection</h4>
                            <p style={{ fontSize: '0.88rem', lineHeight: '1.65', color: 'var(--text-muted)' }}>
                                Desalted grade (50-70%) is the most economical for screening. Standard grade (90-95%) suits most research applications. High-purity grade (98%+) requires additional preparative HPLC runs and is recommended for quantitative assays and publication-quality data. Reference grade (99%+) is available for pharmacopeial work.
                            </p>
                        </div>
                        <div style={{ padding: '24px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-primary)' }}>
                            <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>Quantity & Scale</h4>
                            <p style={{ fontSize: '0.88rem', lineHeight: '1.65', color: 'var(--text-muted)' }}>
                                Milligram-scale orders (5-100 mg) are priced per milligram and are ideal for research validation. Gram-scale and kilogram-scale orders benefit from significant economies of scale, with bulk pricing discounts of 10-30% depending on annual volume commitments and standing-order agreements.
                            </p>
                        </div>
                        <div style={{ padding: '24px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-primary)' }}>
                            <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>Modifications & Post-Synthesis Services</h4>
                            <p style={{ fontSize: '0.88rem', lineHeight: '1.65', color: 'var(--text-muted)' }}>
                                Standard N-terminal acetylation and C-terminal amidation add minimal cost. Complex modifications (phosphorylation, biotinylation, dye labeling, cyclization) require additional synthesis steps and purification, which increase both cost and turnaround. Salt exchange and lyophilization aliquoting are billed as separate services.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Custom Synthesis FAQ */}
            <section className="custom-faq-section" style={{ padding: '80px 0 100px 0', backgroundColor: 'var(--bg-primary)' }}>
                <div className="section-container" style={{ maxWidth: '800px' }}>
                    <span className="section-tag">CUSTOM SYNTHESIS FAQ</span>
                    <h2 className="section-title" style={{ marginBottom: '40px' }}>Frequently Asked Questions About Custom Synthesis</h2>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                        <div style={{ padding: '22px 24px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-secondary)' }}>
                            <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>How do I know if my sequence is synthesizable?</h4>
                            <p style={{ fontSize: '0.9rem', lineHeight: '1.65', color: 'var(--text-muted)' }}>
                                Most peptide sequences up to 50 amino acids are synthesizable using standard Fmoc SPPS chemistry. Challenging sequences include those with high hydrophobicity, beta-sheet propensity, or repetitive residues that promote aggregation. Submit your sequence for a free feasibility assessment — our computational chemists evaluate coupling efficiency, solubility, and purification strategy before accepting any project.
                            </p>
                        </div>
                        <div style={{ padding: '22px 24px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-secondary)' }}>
                            <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>Can you synthesize peptides with non-natural amino acids?</h4>
                            <p style={{ fontSize: '0.9rem', lineHeight: '1.65', color: 'var(--text-muted)' }}>
                                Yes. We routinely incorporate D-amino acids, beta-amino acids, N-methyl amino acids, and other non-proteinogenic building blocks into custom peptides. Please specify the exact position and identity of each non-natural residue in your inquiry. Availability of specialty Fmoc-protected building blocks may affect lead time.
                            </p>
                        </div>
                        <div style={{ padding: '22px 24px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-secondary)' }}>
                            <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>What if the purity of my custom peptide does not meet the specification?</h4>
                            <p style={{ fontSize: '0.9rem', lineHeight: '1.65', color: 'var(--text-muted)' }}>
                                If a delivered peptide fails to meet the agreed purity specification — as confirmed by independent third-party HPLC analysis — we will re-synthesize or re-purify the batch at no additional cost, or issue a full refund. We retain analytical samples of every batch for cross-verification. Claims must be submitted with supporting data within 14 days of delivery.
                            </p>
                        </div>
                        <div style={{ padding: '22px 24px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-secondary)' }}>
                            <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>Do you offer confidentiality or non-disclosure agreements for proprietary sequences?</h4>
                            <p style={{ fontSize: '0.9rem', lineHeight: '1.65', color: 'var(--text-muted)' }}>
                                Absolutely. We routinely sign NDAs and material transfer agreements with academic labs and biotech companies working on proprietary peptide sequences. Your sequence data is treated as confidential intellectual property and is never shared, published, or used for any purpose other than your specific synthesis order. Request an NDA template in your inquiry form or contact our legal liaison directly.
                            </p>
                        </div>
                    </div>
                </div>
            </section>
        </>
    );
}
