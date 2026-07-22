import React, { useState } from 'react';

const faqList = [
    {
        q: "How is the purity of custom peptides verified?",
        a: "Every peptide batch synthesized in our labs undergoes rigorous validation via High-Performance Chromatography (HPLC) for purity checking and Mass Spectrometry (MS) for identity mass verification. A certified Certificate of Analysis (COA) is shipped with each order and can also be queried online on our Quality page."
    },
    {
        q: "What temperature control standard is used for cold-chain shipping?",
        a: "Peptides are shipped as highly stable lyophilized (freeze-dried) powder in air-tight vials with cooling packs inside vacuum aluminum foil bags. We use international express (FedEx/DHL) for fast delivery. Upon arrival, store at -20°C (or -80°C for long-term stability)."
    },
    {
        q: "Can you synthesize custom salts (e.g., TFA-free)?",
        a: "Yes. Most peptides are synthesized as TFA salts by default. We offer high-efficiency TFA-to-acetate or TFA-to-hydrochloride salt exchange services to match your specific in-vitro or in-vivo biological assay safety constraints."
    },
    {
        q: "How do I request a custom sequence quote and feasibility assessment?",
        a: "Simply navigate to our Customization page, and submit your desired sequence length, purity, scale, and modifications in the Inquiry form. Our lab synthesis director will review the sequence complexity and send a formal PDF quote with lead times within 24 hours."
    },
    {
        q: "What payment methods do you accept for peptide orders?",
        a: "We accept bank wire transfers (SWIFT/TT), major credit cards (Visa, MasterCard), and cryptocurrency (BTC, ETH, USDT) for international orders. Institutional purchase orders are available for accredited universities and research organizations upon account approval. All payments are processed via encrypted payment gateways to ensure transaction security."
    },
    {
        q: "How long does shipping take and which carriers do you use?",
        a: "Standard international shipping via FedEx or DHL typically takes 3-7 business days after synthesis completion and quality release. Domestic shipping within North America and Europe takes 1-3 business days. Express overnight options are available for time-sensitive research projects at an additional surcharge."
    },
    {
        q: "How are customs clearance and import duties handled?",
        a: "All shipments are labeled as 'Research Peptides — Not for Human Consumption' with full HS customs codes and commercial invoices included. Import duties, taxes, and any customs clearance fees are the responsibility of the buyer. We recommend checking your country's import regulations for lyophilized peptide research compounds before placing an order."
    },
    {
        q: "How should I store peptides upon arrival?",
        a: "Lyophilized peptides should be stored at -20°C upon arrival for short-to-medium term use, or at -80°C for long-term preservation. Once reconstituted in solution, peptides should be aliquoted into single-use vials to avoid repeated freeze-thaw cycles, which can degrade sensitive peptide chains. Store reconstituted aliquots at -20°C and protect from light."
    },
    {
        q: "How do I properly reconstitute lyophilized peptides?",
        a: "Reconstitution protocols depend on peptide solubility characteristics: most peptides dissolve readily in sterile water, while hydrophobic sequences may require DMSO, DMF, or acetic acid as a co-solvent. We provide a peptide-specific solubilization datasheet with each shipment. Always use sterile, pyrogen-free solvents and allow the lyophilized powder to reach room temperature before opening the vial."
    },
    {
        q: "What is your return and refund policy?",
        a: "Due to the temperature-sensitive and analytical nature of our products, we do not accept returns of shipped peptides. However, if a quality discrepancy is identified and verified through independent third-party HPLC or MS analysis, we will issue a full refund or re-synthesize the batch at no cost. Claims must be submitted within 14 days of delivery with supporting analytical evidence."
    },
    {
        q: "Are there minimum order quantities and what bulk pricing discounts are available?",
        a: "Our minimum order is typically 5 mg for standard peptides, though some complex sequences may require a 10 mg minimum due to synthesis yield constraints. Bulk discounts of 10-30% are available for gram-scale and kilogram-scale orders. Contact our commercial team for a bulk quotation tailored to your volume requirements and annual procurement forecast."
    },
    {
        q: "How stable are peptides in long-term storage?",
        a: "Lyophilized peptides are highly stable and can maintain >95% purity for 2+ years when stored properly at -20°C to -80°C in airtight, moisture-free conditions. Oxidation-prone sequences (those containing Met, Cys, or Trp residues) benefit from storage under inert gas such as argon or nitrogen. We include a stability guidance sheet specific to each sequence with every order."
    },
    {
        q: "Do you offer academic or institutional discounts?",
        a: "Yes, we provide 5-15% academic discounts for verified university, hospital, and non-profit research institutions. Eligibility requires submission of a valid institutional email address and PI (Principal Investigator) confirmation. Multi-year research partnership agreements with preferred pricing are also available for ongoing collaborative research programs."
    },
    {
        q: "What is the safety disclaimer for PepMake peptide products?",
        a: "All PepMake peptides are sold strictly as research-grade compounds for in-vitro laboratory experimentation and analytical reference standards only. Our products are NOT intended for human or animal therapeutic, diagnostic, or nutritional use. Buyers assume full responsibility for compliance with their institutional safety protocols, biosafety guidelines, and local regulatory requirements."
    },
    {
        q: "How can I verify the authenticity of a Certificate of Analysis?",
        a: "Every COA includes a unique batch identifier (format: PM-XXX-YYYYMM) that can be cross-referenced on our Quality Assurance page at pepmake.com/quality. Simply enter the batch number in the batch verification search bar to view the corresponding HPLC chromatogram, mass spectrometry data, and full analytical test results. For additional verification, contact our QA team directly at support@pepmake.com."
    }
];

export default function Faq() {
    const [openFaq, setOpenFaq] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');

    const toggleFaq = (idx) => {
        setOpenFaq(openFaq === idx ? null : idx);
    };

    // Filter FAQs by search keyword (Request 11: faq加上搜索)
    const filteredFaqs = faqList.filter(item => {
        const query = searchTerm.toLowerCase().trim();
        if (!query) return true;
        return item.q.toLowerCase().includes(query) || item.a.toLowerCase().includes(query);
    });

    return (
        <>
            {/* Reduced height page hero without badge (Request 6) */}
            <section className="page-hero" style={{ padding: '20px 20px 10px 20px' }}>
                <div className="section-container">
                    <h1 className="page-title" style={{ fontSize: '1.75rem', marginBottom: '6px' }}>Frequently Asked Questions</h1>
                    <p className="page-subtitle" style={{ marginBottom: '10px' }}>
                        Answers to technical, logistics, and ordering questions regarding PepMake custom synthesis and delivery.
                    </p>
                </div>
            </section>

            <section className="faq-section" style={{ padding: '20px 0 80px 0', backgroundColor: 'var(--bg-primary)' }}>
                <div className="section-container" style={{ maxWidth: '800px' }}>
                    
                    {/* Live FAQ Search Input Bar (Request 11) */}
                    <div className="faq-search-wrapper" style={{ marginBottom: '24px', position: 'relative' }}>
                        <input
                            type="text"
                            className="form-input"
                            placeholder="🔍 Search FAQ by keyword, topic, or question..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            style={{
                                width: '100%',
                                padding: '14px 20px 14px 44px',
                                fontSize: '0.95rem',
                                borderRadius: 'var(--border-radius-md)',
                                border: '1px solid var(--border-color)',
                                backgroundColor: 'var(--bg-secondary)',
                                color: 'var(--text-primary)',
                                boxShadow: 'var(--shadow-sm)'
                            }}
                        />
                        <span style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', fontSize: '1.1rem', opacity: 0.6 }}>🔍</span>
                        {searchTerm && (
                            <button
                                type="button"
                                onClick={() => setSearchTerm('')}
                                style={{ position: 'absolute', right: '16px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '1.1rem' }}
                            >
                                ✕
                            </button>
                        )}
                    </div>

                    {filteredFaqs.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
                            <p style={{ fontSize: '1.1rem', marginBottom: '8px' }}>No FAQ matching "{searchTerm}"</p>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSearchTerm('')}>Clear Search Filter</button>
                        </div>
                    ) : (
                        <div className="faq-accordion" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                            {filteredFaqs.map((faq, idx) => {
                                const isOpen = openFaq === idx || searchTerm.length > 0;
                                return (
                                    <div 
                                        key={idx} 
                                        className="faq-item"
                                        style={{ 
                                            border: '1px solid var(--border-color)', 
                                            borderRadius: 'var(--border-radius-md)', 
                                            backgroundColor: 'var(--bg-secondary)', 
                                            overflow: 'hidden',
                                            transition: 'all 0.2s ease'
                                        }}
                                    >
                                        <button
                                            type="button"
                                            className="faq-question-btn"
                                            onClick={() => toggleFaq(idx)}
                                            style={{
                                                width: '100%',
                                                padding: '16px 20px',
                                                display: 'flex',
                                                justify: 'space-between',
                                                alignItems: 'center',
                                                background: 'none',
                                                border: 'none',
                                                textAlign: 'left',
                                                cursor: 'pointer',
                                                fontWeight: 700,
                                                fontSize: '0.98rem',
                                                color: 'var(--text-primary)'
                                            }}
                                        >
                                            <span>{faq.q}</span>
                                            <span style={{ fontSize: '1.2rem', color: 'var(--accent-color)', marginLeft: '12px' }}>
                                                {isOpen ? '−' : '+'}
                                            </span>
                                        </button>
                                        
                                        {isOpen && (
                                            <div 
                                                className="faq-answer-body"
                                                style={{
                                                    padding: '0 20px 18px 20px',
                                                    color: 'var(--text-secondary)',
                                                    fontSize: '0.9rem',
                                                    lineHeight: '1.6',
                                                    borderTop: '1px solid var(--border-light)'
                                                }}
                                            >
                                                {faq.a}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </section>
        </>
    );
}
