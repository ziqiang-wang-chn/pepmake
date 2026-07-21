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
    }
];

export default function Faq() {
    const [openFaq, setOpenFaq] = useState(null);
    const toggleFaq = (idx) => {
        setOpenFaq(openFaq === idx ? null : idx);
    };

    return (
        <>
            <section className="page-hero">
                <div className="section-container">
                    <span className="badge">HELP CENTER</span>
                    <h1 className="page-title">Frequently Asked Questions</h1>
                    <p className="page-subtitle">
                        Answers to technical, logistics, and ordering questions regarding PepMake custom synthesis and delivery.
                    </p>
                </div>
            </section>

            <section className="faq-section" style={{ padding: '60px 0 120px 0', backgroundColor: 'var(--bg-primary)' }}>
                <div className="section-container" style={{ maxWidth: '800px' }}>
                    <div className="faq-accordion" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {faqList.map((faq, idx) => {
                            const isOpen = openFaq === idx;
                            return (
                                <div 
                                    key={idx} 
                                    className="faq-item"
                                    style={{ 
                                        border: '1px solid var(--border-color)', 
                                        borderRadius: 'var(--border-radius-md)', 
                                        backgroundColor: 'var(--bg-secondary)', 
                                        overflow: 'hidden',
                                        transition: 'all 0.3s ease'
                                    }}
                                >
                                    <button
                                        type="button"
                                        className="faq-question-btn"
                                        onClick={() => toggleFaq(idx)}
                                        style={{
                                            width: '100%',
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            padding: '22px 24px',
                                            background: 'none',
                                            border: 'none',
                                            textAlign: 'left',
                                            cursor: 'pointer',
                                            outline: 'none'
                                        }}
                                    >
                                        <span style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>{faq.q}</span>
                                        <span style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--accent-color)', marginLeft: '16px' }}>
                                            {isOpen ? '−' : '+'}
                                        </span>
                                    </button>
                                    
                                    <div className={`faq-answer-container ${isOpen ? 'open' : ''}`}>
                                        <div className="faq-answer-inner">
                                            <p>{faq.a}</p>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>
        </>
    );
}
