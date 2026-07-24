import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import CONTACT_CONFIG from '../config/contactConfig';
import '../styles/pages/faq.css';

const faqList = [
    {
        category: "quality",
        q: "How is the purity of custom peptides verified?",
        a: "Every peptide batch synthesized in our labs undergoes rigorous validation via High-Performance Chromatography (HPLC) for purity checking and Mass Spectrometry (MS) for identity mass verification. A certified Certificate of Analysis (COA) is shipped with each order and can also be queried online on our Quality page."
    },
    {
        category: "shipping",
        q: "What temperature control standard is used for cold-chain shipping?",
        a: "Peptides are shipped as highly stable lyophilized (freeze-dried) powder in air-tight vials with cooling packs inside vacuum aluminum foil bags. We use international express (FedEx/DHL) for fast delivery. Upon arrival, store at -20°C (or -80°C for long-term stability)."
    },
    {
        category: "custom",
        q: "Can you synthesize custom salts (e.g., TFA-free)?",
        a: "Yes. Most peptides are synthesized as TFA salts by default. We offer high-efficiency TFA-to-acetate or TFA-to-hydrochloride salt exchange services to match your specific in-vitro or in-vivo biological assay safety constraints."
    },
    {
        category: "custom",
        q: "How do I request a custom sequence quote and feasibility assessment?",
        a: "Simply navigate to our Customization page, and submit your desired sequence length, purity, scale, and modifications in the Inquiry form. Our lab synthesis director will review the sequence complexity and send a formal PDF quote with lead times within 24 hours."
    },
    {
        category: "payment",
        q: "What payment methods do you accept for peptide orders?",
        a: "We accept bank wire transfers (SWIFT/TT), major credit cards (Visa, MasterCard), and cryptocurrency (BTC, ETH, USDT) for international orders. Institutional purchase orders are available for accredited universities and research organizations upon account approval. All payments are processed via encrypted payment gateways to ensure transaction security."
    },
    {
        category: "shipping",
        q: "How long does shipping take and which carriers do you use?",
        a: "Standard international shipping via FedEx or DHL typically takes 3-7 business days after synthesis completion and quality release. Domestic shipping within North America and Europe takes 1-3 business days. Express overnight options are available for time-sensitive research projects at an additional surcharge."
    },
    {
        category: "shipping",
        q: "How are customs clearance and import duties handled?",
        a: "All shipments are labeled as 'Research Peptides — Not for Human Consumption' with full HS customs codes and commercial invoices included. Import duties, taxes, and any customs clearance fees are the responsibility of the buyer. We recommend checking your country's import regulations for lyophilized peptide research compounds before placing an order."
    },
    {
        category: "quality",
        q: "How should I store peptides upon arrival?",
        a: "Lyophilized peptides should be stored at -20°C upon arrival for short-to-medium term use, or at -80°C for long-term preservation. Once reconstituted in solution, peptides should be aliquoted into single-use vials to avoid repeated freeze-thaw cycles, which can degrade sensitive peptide chains. Store reconstituted aliquots at -20°C and protect from light."
    },
    {
        category: "quality",
        q: "How do I properly reconstitute lyophilized peptides?",
        a: "Reconstitution protocols depend on peptide solubility characteristics: most peptides dissolve readily in sterile water, while hydrophobic sequences may require DMSO, DMF, or acetic acid as a co-solvent. We provide a peptide-specific solubilization datasheet with each shipment. Always use sterile, pyrogen-free solvents and allow the lyophilized powder to reach room temperature before opening the vial."
    },
    {
        category: "payment",
        q: "What is your return and refund policy?",
        a: "Due to the temperature-sensitive and analytical nature of our products, we do not accept returns of shipped peptides. However, if a quality discrepancy is identified and verified through independent third-party HPLC or MS analysis, we will issue a full refund or re-synthesize the batch at no cost. Claims must be submitted within 14 days of delivery with supporting analytical evidence."
    },
    {
        category: "payment",
        q: "Are there minimum order quantities and what bulk pricing discounts are available?",
        a: "Our minimum order is typically 5 mg for standard peptides, though some complex sequences may require a 10 mg minimum due to synthesis yield constraints. Bulk discounts of 10-30% are available for gram-scale and kilogram-scale orders. Contact our commercial team for a bulk quotation tailored to your volume requirements and annual procurement forecast."
    },
    {
        category: "quality",
        q: "How stable are peptides in long-term storage?",
        a: "Lyophilized peptides are highly stable and can maintain >95% purity for 2+ years when stored properly at -20°C to -80°C in airtight, moisture-free conditions. Oxidation-prone sequences (those containing Met, Cys, or Trp residues) benefit from storage under inert gas such as argon or nitrogen. We include a stability guidance sheet specific to each sequence with every order."
    },
    {
        category: "payment",
        q: "Do you offer academic or institutional discounts?",
        a: "Yes, we provide 5-15% academic discounts for verified university, hospital, and non-profit research institutions. Eligibility requires submission of a valid institutional email address and PI (Principal Investigator) confirmation. Multi-year research partnership agreements with preferred pricing are also available for ongoing collaborative research programs."
    },
    {
        category: "quality",
        q: "What is the safety disclaimer for PepMake peptide products?",
        a: "All PepMake peptides are sold strictly as research-grade compounds for in-vitro laboratory experimentation and analytical reference standards only. Our products are NOT intended for human or animal therapeutic, diagnostic, or nutritional use. Buyers assume full responsibility for compliance with their institutional safety protocols, biosafety guidelines, and local regulatory requirements."
    },
    {
        category: "quality",
        q: "How can I verify the authenticity of a Certificate of Analysis?",
        a: "Every COA includes a unique batch identifier (format: PM-XXX-YYYYMM) that can be cross-referenced on our Quality Assurance page at pepmake.com/quality. Simply enter the batch number in the batch verification search bar to view the corresponding HPLC chromatogram, mass spectrometry data, and full analytical test results. For additional verification, contact our QA team directly at support@pepmake.com."
    }
];

export default function Faq() {
    const [openFaq, setOpenFaq] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeCategory, setActiveCategory] = useState('All');

    const toggleFaq = (idx) => {
        setOpenFaq(openFaq === idx ? null : idx);
    };

    const categories = [
        { id: 'All', label: 'All Questions' },
        { id: 'quality', label: '🧪 Quality & Testing (COA/HPLC)' },
        { id: 'shipping', label: '📦 Shipping & Customs' },
        { id: 'payment', label: '💳 Payment & Ordering' },
        { id: 'custom', label: '⚙️ Custom Synthesis & OEM' }
    ];

    // Filter FAQs by Category Tabs and Search Keyword
    const filteredFaqs = faqList.filter(item => {
        const matchesCategory = activeCategory === 'All' || item.category === activeCategory;
        const query = searchTerm.toLowerCase().trim();
        const matchesSearch = !query || item.q.toLowerCase().includes(query) || item.a.toLowerCase().includes(query);
        return matchesCategory && matchesSearch;
    });

    return (
        <>
            <Helmet>
                <title>Frequently Asked Questions | PEPMAKE — Peptide Research & Ordering Help</title>
                <meta name="description" content="Find answers to common questions about peptide purity testing, cold-chain shipping, custom synthesis, storage protocols, payment methods, and more." />
                <link rel="canonical" href="https://pepmake.pages.dev/faq" />
            </Helmet>

            <section className="faq-section" style={{ padding: '80px 0 80px 0', backgroundColor: 'var(--bg-primary)' }}>
                <div className="section-container" style={{ maxWidth: '840px' }}>

                    {/* Live FAQ Search Input Bar (Unified Search Bar System) */}
                    <div className="unified-search-wrapper" style={{ marginBottom: '20px' }}>
                        <span className="unified-search-icon">🔍</span>
                        <input
                            type="text"
                            className="unified-search-input"
                            placeholder="Search FAQ — e.g. storage, shipping, payment, purity, reconstitution..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        {searchTerm && (
                            <button
                                type="button"
                                className="unified-search-clear"
                                onClick={() => setSearchTerm('')}
                                aria-label="Clear FAQ search"
                            >
                                ✕
                            </button>
                        )}
                    </div>

                    {/* Category Tabs Filter Navigation Bar (No Scrollbar, Compact Padding & Font) */}
                    <div 
                        className="faq-category-tabs" 
                        style={{ 
                            display: 'flex', 
                            gap: '8px', 
                            overflowX: 'auto', 
                            paddingBottom: '4px', 
                            marginBottom: '24px',
                            WebkitOverflowScrolling: 'touch'
                        }}
                    >
                        {categories.map((cat) => {
                            const isSelected = activeCategory === cat.id;
                            return (
                                <button
                                    key={cat.id}
                                    type="button"
                                    onClick={() => {
                                        setActiveCategory(cat.id);
                                        setOpenFaq(null);
                                    }}
                                    style={{
                                        padding: '8px 14px',
                                        borderRadius: '20px',
                                        border: isSelected ? '1px solid var(--accent-color)' : '1px solid var(--border-color)',
                                        backgroundColor: isSelected ? 'var(--accent-color)' : 'var(--bg-secondary)',
                                        color: isSelected ? '#ffffff' : 'var(--text-primary)',
                                        fontWeight: 700,
                                        fontSize: '0.82rem',
                                        cursor: 'pointer',
                                        whiteSpace: 'nowrap',
                                        boxShadow: isSelected ? '0 4px 12px rgba(13, 148, 136, 0.25)' : 'none',
                                        transition: 'all 0.2s ease',
                                        flexShrink: 0
                                    }}
                                >
                                    {cat.label}
                                </button>
                            );
                        })}
                    </div>

                    {/* Result Counter & Search Context */}
                    {(searchTerm || activeCategory !== 'All') && (
                        <div style={{ marginBottom: '16px', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                            Showing {filteredFaqs.length} answer{filteredFaqs.length !== 1 ? 's' : ''} 
                            {activeCategory !== 'All' ? ` in category "${categories.find(c => c.id === activeCategory)?.label.replace(/^[^\s]+\s/, '')}"` : ''}
                            {searchTerm ? ` for "${searchTerm}"` : ''}
                        </div>
                    )}

                    {/* FAQ Accordion List (Elevated Shadow & Active Border Highlight) */}
                    {filteredFaqs.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '50px 20px', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)' }}>
                            <p style={{ fontSize: '1.05rem', color: 'var(--text-primary)', marginBottom: '12px' }}>
                                No FAQ found matching your current filter criteria.
                            </p>
                            <button 
                                type="button" 
                                className="btn btn-secondary btn-sm" 
                                onClick={() => { setSearchTerm(''); setActiveCategory('All'); }}
                            >
                                Reset Category &amp; Search Filter
                            </button>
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
                                            border: isOpen ? '1px solid var(--accent-color)' : '1px solid var(--border-color)', 
                                            borderRadius: 'var(--border-radius-md)', 
                                            backgroundColor: isOpen ? 'var(--bg-primary)' : 'var(--bg-secondary)', 
                                            overflow: 'hidden',
                                            boxShadow: isOpen ? '0 6px 20px rgba(13, 148, 136, 0.12)' : '0 2px 6px rgba(0, 0, 0, 0.02)',
                                            transform: isOpen ? 'translateY(-2px)' : 'none',
                                            transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)'
                                        }}
                                    >
                                        <button
                                            type="button"
                                            className="faq-question-btn"
                                            onClick={() => toggleFaq(idx)}
                                            style={{
                                                width: '100%',
                                                padding: '18px 22px',
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'center',
                                                background: 'none',
                                                border: 'none',
                                                textAlign: 'left',
                                                cursor: 'pointer',
                                                fontWeight: 700,
                                                fontSize: '0.98rem',
                                                color: isOpen ? 'var(--accent-color)' : 'var(--text-primary)',
                                                transition: 'color 0.2s ease'
                                            }}
                                        >
                                            <span>{faq.q}</span>
                                            <span 
                                                style={{ 
                                                    fontSize: '1.2rem', 
                                                    color: 'var(--accent-color)', 
                                                    marginLeft: '14px', 
                                                    flexShrink: 0,
                                                    transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                                                    transition: 'transform 0.25s ease',
                                                    display: 'inline-block'
                                                }}
                                            >
                                                {isOpen ? '−' : '+'}
                                            </span>
                                        </button>
                                        
                                        {isOpen && (
                                            <div 
                                                className="faq-answer-body"
                                                style={{
                                                    padding: '0 22px 20px 22px',
                                                    color: 'var(--text-secondary)',
                                                    fontSize: '0.9rem',
                                                    lineHeight: '1.65',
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

                    {/* CRO: Bottom "Still Have Questions?" Technical Support Card */}
                    <div 
                        className="faq-cro-support-card"
                        style={{
                            marginTop: '60px',
                            padding: '36px 28px',
                            borderRadius: 'var(--border-radius-md)',
                            backgroundColor: 'var(--bg-secondary)',
                            border: '2px solid var(--accent-color)',
                            textAlign: 'center',
                            boxShadow: '0 12px 32px rgba(13, 148, 136, 0.08)'
                        }}
                    >
                        <span style={{ fontSize: '2.4rem', display: 'block', marginBottom: '10px' }}>💬</span>
                        <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
                            Didn't find what you were looking for?
                        </h3>
                        <p style={{ fontSize: '0.92rem', color: 'var(--text-muted)', maxWidth: '580px', margin: '0 auto 24px auto', lineHeight: 1.6 }}>
                            Our PhD-level technical support team is available 24/7 to answer complex synthesis, shipping, and compliance questions.
                        </p>

                        <div style={{ display: 'inline-flex', gap: '14px', flexWrap: 'wrap', justifyContent: 'center' }}>
                            {/* WhatsApp Button */}
                            <a 
                                href={CONTACT_CONFIG.whatsapp.getChatUrl('Hi PEPMAKE, I have a question regarding FAQ / synthesis...')}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    padding: '12px 22px',
                                    backgroundColor: '#25D366',
                                    color: '#ffffff',
                                    borderRadius: 'var(--border-radius-sm)',
                                    fontWeight: 700,
                                    fontSize: '0.9rem',
                                    textDecoration: 'none',
                                    boxShadow: '0 4px 14px rgba(37, 211, 102, 0.3)',
                                    transition: 'transform 0.2s ease'
                                }}
                            >
                                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                                    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.503-5.733-1.464L0 24zm6.59-4.846c1.6.95 3.198 1.451 4.797 1.453 5.485.002 9.948-4.412 9.95-9.833.001-2.627-1.02-5.1-2.875-6.958C16.602 1.957 14.135.938 11.999.937A9.873 9.873 0 0 0 2.155 10.77c-.002 1.637.426 3.238 1.242 4.673l-.997 3.645 3.746-.981.18-.108c.001 0 0 0 0 0z"/>
                                </svg>
                                <span>Ask on WhatsApp</span>
                            </a>

                            {/* Email Support Button */}
                            <a 
                                href={`mailto:${CONTACT_CONFIG.email.support}`}
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    padding: '12px 22px',
                                    backgroundColor: 'var(--accent-color)',
                                    color: '#ffffff',
                                    borderRadius: 'var(--border-radius-sm)',
                                    fontWeight: 700,
                                    fontSize: '0.9rem',
                                    textDecoration: 'none',
                                    boxShadow: '0 4px 14px rgba(13, 148, 136, 0.35)',
                                    transition: 'transform 0.2s ease'
                                }}
                            >
                                ✉️ Email Technical Support
                            </a>
                        </div>
                    </div>

                </div>
            </section>
        </>
    );
}
