import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import CONTACT_CONFIG from '../config/contactConfig';
import '../styles/pages/faq.css';

const faqList = [
    // ── Research Basics ──
    {
        category: "basics",
        q: "What are research peptides and what are they used for?",
        a: "Research peptides are short chains of amino acids synthesized for laboratory investigation. They are used to study receptor binding, signal transduction pathways, enzyme kinetics, and molecular interaction networks. Peptides like BPC-157, Semaglutide, and GHK-Cu are widely studied in preclinical models for wound healing, metabolic regulation, and tissue remodeling. All PEPMAKE products are sold strictly for in-vitro research purposes only."
    },
    {
        category: "basics",
        q: "What does 'Research Use Only' (RUO) mean?",
        a: "RUO means our products are exclusively intended for laboratory and scientific research — not for human or animal therapeutic, diagnostic, clinical, or nutritional applications. By purchasing, you certify that all compounds will be used strictly in controlled laboratory settings by qualified personnel, in compliance with your institution's biosafety protocols and local regulatory requirements."
    },
    {
        category: "basics",
        q: "Are peptides legal to purchase for research purposes?",
        a: "In most jurisdictions worldwide, lyophilized peptides sold for laboratory research are legal to import and possess when accompanied by proper documentation including HS customs codes, Certificates of Analysis, and commercial invoices clearly labeled 'Research Use Only — Not for Human Consumption.' However, regulations vary by country. We strongly recommend verifying your local import requirements before ordering."
    },

    // ── Quality & Testing ──
    {
        category: "quality",
        q: "How is the purity of custom peptides verified?",
        a: "Every peptide batch undergoes rigorous validation via High-Performance Liquid Chromatography (HPLC) for purity assessment and Electrospray Ionization Mass Spectrometry (ESI-MS) for molecular weight confirmation. A certified Certificate of Analysis (COA) is shipped with each order. You can also verify batch authenticity online on our Quality Assurance page."
    },
    {
        category: "quality",
        q: "How should I store peptides?",
        a: "Lyophilized (freeze-dried, unreconstituted) peptides are inherently stable and can be kept at room temperature in a dry environment. For optimal long-term preservation, we recommend storing them in a freezer at −20°C and protected from light. Once reconstituted in solution, peptides MUST be kept refrigerated at 2–8°C in a light-protected container. Do NOT freeze reconstituted peptides — freeze-thaw cycles will degrade the peptide chains. Always aliquot into single-use vials to minimize handling."
    },
    {
        category: "quality",
        q: "How do I properly reconstitute lyophilized peptides?",
        a: "Please refer to our detailed peptide reconstitution guide for step-by-step instructions, solubility tips, and solvent recommendations. This covers everything from selecting the right solvent (bacteriostatic water, acetic acid, DMSO) to proper aliquoting technique."
    },
    {
        category: "quality",
        q: "Why do vial cap colors vary between different batches?",
        a: "Vial cap colors are for reference only and may vary depending on production batch and supplier availability. The cap color does not indicate product type, concentration, or quality. For custom cap color requests on bulk orders, please contact our team."
    },
    {
        category: "quality",
        q: "How can I verify the authenticity of a Certificate of Analysis?",
        a: "Every COA includes a unique batch identifier (format: PM-XXX-YYYYMM) that can be cross-referenced on our Certificate of Analysis Portal. Simply enter the batch number to view the corresponding HPLC chromatogram, mass spectrometry data, and full analytical test results. For additional verification, contact our QA team directly."
    },

    // ── First Order Guide ──
    {
        category: "first-order",
        q: "How do I place my first order?",
        a: "Visit our Product Catalogue, select your desired peptide and specification, add to cart, and proceed to checkout. You will need to provide your shipping address and select a payment method. Orders are processed within 24 hours of payment confirmation. For bulk or institutional orders, contact our commercial team directly."
    },

    // ── Shipping & Customs ──
    {
        category: "shipping",
        q: "How long does shipping take and which carriers do you use?",
        a: "We ship via major international carriers including UPS, FedEx, DHL, and dedicated country-specific express lines. Delivery times vary significantly by destination country. Please refer to our Shipping Reference Table for estimated delivery times to your country. During checkout, you will also see real-time shipping estimates based on your selected destination."
    },
    {
        category: "shipping",
        q: "Do you ship to my country?",
        a: "We ship to most countries worldwide including the United States, Canada, United Kingdom, European Union, Australia, Japan, South Korea, Singapore, UAE, and many more. During checkout, select your country from our shipping calculator to view available delivery options and estimated costs. If your country is not listed, please contact us for a custom shipping assessment."
    },
    {
        category: "shipping",
        q: "How are customs clearance and import duties handled?",
        a: "All shipments are labeled as 'Research Peptides — Not for Human Consumption' with full HS customs codes and commercial invoices. Import duties, taxes, and customs clearance fees are the buyer's responsibility. We recommend checking your country's import regulations before placing an order. Customer in South America — especially Paraguay — please contact our support team before ordering for customs guidance. We can provide customs clearance assistance upon request."
    },

    // ── Payment & Ordering ──
    {
        category: "payment",
        q: "What payment methods do you accept?",
        a: "We accept cryptocurrency payments via OxaPay (BTC, ETH, USDT, and more), bank wire transfers via Wise, and PayPal transfers. All transactions are processed through encrypted payment gateways. Institutional purchase orders may be available for accredited universities and research organizations upon approval."
    },
    {
        category: "payment",
        q: "What is your return and refund policy?",
        a: "Due to the temperature-sensitive and analytical nature of our products, we do not accept returns of shipped peptides. However, if a quality discrepancy is identified and verified through independent third-party HPLC or MS analysis, we will issue a full refund or re-synthesize the batch at no cost. Claims must be submitted within 14 days of delivery with supporting analytical evidence."
    },
    {
        category: "payment",
        q: "Do you offer academic or institutional discounts?",
        a: "Yes, we provide 5–15% academic discounts for verified university, hospital, and non-profit research institutions. Eligibility requires submission of a valid institutional email address and Principal Investigator confirmation. Multi-year research partnership agreements with preferred pricing are also available."
    },
    {
        category: "payment",
        q: "Are there minimum order quantities and bulk pricing discounts?",
        a: "Our minimum order is typically 5 mg for standard peptides, though some complex sequences may require a 10 mg minimum due to synthesis yield constraints. Bulk discounts of 10–30% are available for gram-scale and kilogram-scale orders. Contact our commercial team for a bulk quotation."
    },

    // ── Custom Synthesis ──
    {
        category: "custom",
        q: "How do I request a custom sequence quote?",
        a: "Navigate to our Custom Synthesis page and submit your desired sequence, length, purity target, scale, and any modifications. Our synthesis director reviews each inquiry and sends a formal PDF quotation with estimated lead times within 24 hours."
    },
    {
        category: "custom",
        q: "What is the minimum order for custom peptide synthesis?",
        a: "Custom synthesis typically starts at 10–20 mg scale depending on sequence length and complexity. For research-grade purity (>95%), we recommend a minimum of 20 mg. Milligram-scale orders (5–10 mg) are available for simple sequences. Bulk synthesis from grams to kilograms is available for larger projects."
    },
    {
        category: "custom",
        q: "How long does custom peptide synthesis take?",
        a: "Standard custom peptides (10–30 amino acids) are typically synthesized within 2–3 weeks including purification and quality control. Longer sequences (>40 residues), cyclic peptides, or highly modified sequences may require 3–5 weeks. Rush synthesis options (7–10 days) are available for an additional fee."
    },

    // ── Compliance & Legal ──
    {
        category: "compliance",
        q: "How are peptide shipments labeled for customs?",
        a: "All international shipments include a commercial invoice with HS code 2933.99 (heterocyclic compounds), clearly labeled 'Research Peptides — Lyophilized Powder — Not for Human or Veterinary Use.' We provide complete documentation for customs clearance. If your institution requires specific import permits or documentation, please contact us before placing your order."
    },
    {
        category: "compliance",
        q: "What safety disclaimer applies to PEPMAKE products?",
        a: "All PEPMAKE peptides are sold strictly as research-grade compounds for in-vitro laboratory experimentation and analytical reference standards. Our products are NOT intended for human or animal therapeutic, diagnostic, or nutritional use. Buyers assume full responsibility for compliance with institutional safety protocols, biosafety guidelines, and local regulatory requirements."
    }
];

const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": faqList.map(faq => ({
        "@type": "Question",
        "name": faq.q,
        "acceptedAnswer": {
            "@type": "Answer",
            "text": faq.a.replace(/<[^>]+>/g, '')
        }
    }))
};

export default function Faq() {
    const [openFaq, setOpenFaq] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeCategory, setActiveCategory] = useState('All');

    const toggleFaq = (idx) => {
        setOpenFaq(openFaq === idx ? null : idx);
    };

    const categories = [
        { id: 'All', label: 'All Questions' },
        { id: 'basics', label: '🧬 Research Basics' },
        { id: 'first-order', label: '📋 First Order' },
        { id: 'quality', label: '🧪 Quality & Storage' },
        { id: 'shipping', label: '📦 Shipping & Customs' },
        { id: 'payment', label: '💳 Payment & Ordering' },
        { id: 'custom', label: '⚙️ Custom Synthesis' },
        { id: 'compliance', label: '⚖️ Compliance' }
    ];

    const filteredFaqs = faqList.filter(item => {
        const matchesCategory = activeCategory === 'All' || item.category === activeCategory;
        const query = searchTerm.toLowerCase().trim();
        const matchesSearch = !query || item.q.toLowerCase().includes(query) || item.a.toLowerCase().includes(query);
        return matchesCategory && matchesSearch;
    });

    return (
        <>
            <Helmet>
                <title>FAQ — Research Peptides, Shipping, Quality & Ordering | PEPMAKE</title>
                <meta name="description" content="Find answers to common questions about research peptides — purity testing, shipping, custom synthesis, payment methods, storage protocols, compliance, and more." />
                <script type="application/ld+json">{JSON.stringify(faqSchema)}</script>
            </Helmet>

            <section className="faq-section" style={{ padding: '80px 0 80px 0', backgroundColor: 'var(--bg-primary)' }}>
                <div className="section-container" style={{ maxWidth: '840px' }}>
                    <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '2.2rem', fontWeight: 700, color: 'var(--text-primary)', textAlign: 'center', margin: '0 0 8px 0' }}>
                        Frequently Asked Questions
                    </h1>
                    <p style={{ textAlign: 'center', color: 'var(--text-muted)', marginBottom: '24px' }}>
                        Research peptides, purity testing, shipping, payment, storage, and compliance.
                    </p>

                    {/* Partner Program Banner — always visible, no click needed */}
                    <div style={{
                        padding: '22px 24px',
                        marginBottom: '28px',
                        borderRadius: 'var(--border-radius-md)',
                        background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.08), rgba(13, 148, 136, 0.12))',
                        border: '1px solid rgba(13, 148, 136, 0.25)',
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '14px'
                    }}>
                        <span style={{ fontSize: '1.8rem', flexShrink: 0 }}>🤝</span>
                        <div>
                            <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--accent-color)', margin: '0 0 6px 0' }}>
                                Earn While You Research — Join the PEPMAKE Partner Program
                            </h3>
                            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
                                Share your unique referral code with colleagues and earn <strong style={{ color: '#10b981' }}>up to 20% commission</strong> on every order they place.
                                Your customers get <strong style={{ color: '#10b981' }}>discounts on their purchases</strong>, and you earn store credit that can be redeemed for products or cashed out.
                                Create custom campaign codes, track clicks and earnings in real-time from your personal dashboard.
                                <strong>Eligibility:</strong> Partner status is unlocked after your first completed order.
                            </p>
                            <p style={{ fontSize: '0.82rem', color: 'var(--accent-color)', fontWeight: 600, marginTop: '10px' }}>
                                ✉️ After your first order is confirmed, a personalized partner application link will be sent to your email inbox.
                            </p>
                        </div>
                    </div>

                    <div className="unified-search-wrapper" style={{ marginBottom: '20px' }}>
                        <span className="unified-search-icon">🔍</span>
                        <input
                            type="text"
                            className="unified-search-input"
                            placeholder="Search FAQ — e.g. storage, shipping, payment, reconstitution..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        {searchTerm && (
                            <button type="button" className="unified-search-clear"
                                onClick={() => setSearchTerm('')} aria-label="Clear search">✕</button>
                        )}
                    </div>

                    <div className="faq-category-tabs" style={{
                        display: 'flex', gap: '8px', overflowX: 'auto',
                        paddingBottom: '4px', marginBottom: '24px', WebkitOverflowScrolling: 'touch'
                    }}>
                        {categories.map(cat => {
                            const isSelected = activeCategory === cat.id;
                            return (
                                <button key={cat.id} type="button"
                                    onClick={() => { setActiveCategory(cat.id); setOpenFaq(null); }}
                                    style={{
                                        padding: '8px 14px', borderRadius: '20px',
                                        border: isSelected ? '1px solid var(--accent-color)' : '1px solid var(--border-color)',
                                        backgroundColor: isSelected ? 'var(--accent-color)' : 'var(--bg-secondary)',
                                        color: isSelected ? '#fff' : 'var(--text-primary)',
                                        fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer',
                                        whiteSpace: 'nowrap', flexShrink: 0,
                                        boxShadow: isSelected ? '0 4px 12px rgba(13, 148, 136, 0.25)' : 'none',
                                        transition: 'all 0.2s ease'
                                    }}>
                                    {cat.label}
                                </button>
                            );
                        })}
                    </div>

                    {(searchTerm || activeCategory !== 'All') && (
                        <div style={{ marginBottom: '16px', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                            Showing {filteredFaqs.length} answer{filteredFaqs.length !== 1 ? 's' : ''}
                            {activeCategory !== 'All' ? ` in "${categories.find(c => c.id === activeCategory)?.label.replace(/^[^\s]+\s/, '')}"` : ''}
                            {searchTerm ? ` for "${searchTerm}"` : ''}
                        </div>
                    )}

                    {filteredFaqs.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '50px 20px', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)' }}>
                            <p style={{ fontSize: '1.05rem', color: 'var(--text-primary)', marginBottom: '12px' }}>
                                No FAQ found matching your filter criteria.
                            </p>
                            <button type="button" className="btn btn-secondary btn-sm"
                                onClick={() => { setSearchTerm(''); setActiveCategory('All'); }}>
                                Reset Filters
                            </button>
                        </div>
                    ) : (
                        <div className="faq-accordion" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                            {filteredFaqs.map((faq, idx) => {
                                const isOpen = openFaq === idx || searchTerm.length > 0;
                                return (
                                    <div key={idx} className="faq-item" style={{
                                        border: isOpen ? '1px solid var(--accent-color)' : '1px solid var(--border-color)',
                                        borderRadius: 'var(--border-radius-md)',
                                        backgroundColor: isOpen ? 'var(--bg-primary)' : 'var(--bg-secondary)',
                                        overflow: 'hidden',
                                        boxShadow: isOpen ? '0 6px 20px rgba(13, 148, 136, 0.12)' : '0 2px 6px rgba(0, 0, 0, 0.02)',
                                        transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)'
                                    }}>
                                        <button type="button" className="faq-question-btn"
                                            onClick={() => toggleFaq(idx)}
                                            style={{
                                                width: '100%', padding: '18px 22px',
                                                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                                background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer',
                                                fontWeight: 700, fontSize: '0.98rem',
                                                color: isOpen ? 'var(--accent-color)' : 'var(--text-primary)',
                                                transition: 'color 0.2s ease'
                                            }}>
                                            <span>{faq.q}</span>
                                            <span style={{
                                                fontSize: '1.2rem', color: 'var(--accent-color)',
                                                marginLeft: '14px', flexShrink: 0,
                                                transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                                                transition: 'transform 0.25s ease', display: 'inline-block'
                                            }}>{isOpen ? '−' : '+'}</span>
                                        </button>
                                        {isOpen && (
                                            <div className="faq-answer-body" style={{
                                                padding: '0 22px 20px 22px',
                                                color: 'var(--text-secondary)',
                                                fontSize: '0.9rem', lineHeight: '1.65',
                                                borderTop: '1px solid var(--border-light)'
                                            }}>
                                                {faq.a}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    <div style={{
                        marginTop: '60px', padding: '36px 28px',
                        borderRadius: 'var(--border-radius-md)',
                        backgroundColor: 'var(--bg-secondary)',
                        border: '2px solid var(--accent-color)',
                        textAlign: 'center',
                        boxShadow: '0 12px 32px rgba(13, 148, 136, 0.08)'
                    }}>
                        <span style={{ fontSize: '2.4rem', display: 'block', marginBottom: '10px' }}>💬</span>
                        <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
                            Didn't find what you were looking for?
                        </h3>
                        <p style={{ fontSize: '0.92rem', color: 'var(--text-muted)', maxWidth: '580px', margin: '0 auto 24px auto', lineHeight: 1.6 }}>
                            Our PhD-level technical support team is available 24/7 to answer your questions.
                        </p>
                        <div style={{ display: 'inline-flex', gap: '14px', flexWrap: 'wrap', justifyContent: 'center' }}>
                            <a href={CONTACT_CONFIG.whatsapp.getChatUrl('Hi PEPMAKE, I have a question regarding FAQ / synthesis...')}
                                target="_blank" rel="noopener noreferrer"
                                style={{
                                    display: 'inline-flex', alignItems: 'center', gap: '8px',
                                    padding: '12px 22px', backgroundColor: '#25D366', color: '#fff',
                                    borderRadius: 'var(--border-radius-sm)', fontWeight: 700, fontSize: '0.9rem',
                                    textDecoration: 'none', boxShadow: '0 4px 14px rgba(37, 211, 102, 0.3)'
                                }}>
                                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                                    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.503-5.733-1.464L0 24zm6.59-4.846c1.6.95 3.198 1.451 4.797 1.453 5.485.002 9.948-4.412 9.95-9.833.001-2.627-1.02-5.1-2.875-6.958C16.602 1.957 14.135.938 11.999.937A9.873 9.873 0 0 0 2.155 10.77c-.002 1.637.426 3.238 1.242 4.673l-.997 3.645 3.746-.981.18-.108c.001 0 0 0 0 0z"/>
                                </svg>
                                Ask on WhatsApp
                            </a>
                            <a href={`mailto:${CONTACT_CONFIG.email.support}`}
                                style={{
                                    display: 'inline-flex', alignItems: 'center', gap: '8px',
                                    padding: '12px 22px', backgroundColor: 'var(--accent-color)', color: '#fff',
                                    borderRadius: 'var(--border-radius-sm)', fontWeight: 700, fontSize: '0.9rem',
                                    textDecoration: 'none', boxShadow: '0 4px 14px rgba(13, 148, 136, 0.35)'
                                }}>
                                ✉️ Email Technical Support
                            </a>
                        </div>
                    </div>

                </div>
            </section>
        </>
    );
}
