import React from 'react';
import { Helmet } from 'react-helmet-async';
import { useI18n } from '../i18n';
import { SUPPORT_EMAIL } from '../config/contactConfig';
import '../styles/pages/about.css';

const processSteps = [
    {
        step: "01",
        title: "Sequence Design & Feasibility",
        desc: "Peptide chemists at our manufacturing partner's facility evaluate sequence complexity, solubility profile, and aggregation propensity before synthesis begins. Coupling strategies are optimized and potential problematic residues identified to ensure successful chain assembly."
    },
    {
        step: "02",
        title: "Solid-Phase Peptide Synthesis (SPPS)",
        desc: "Automated solid-phase synthesizers assemble the peptide chain using Fmoc/tBu chemistry on pre-loaded resins. Each amino acid coupling is monitored in real time via conductivity or UV absorption, with double-coupling applied to sterically hindered residues for maximum yield."
    },
    {
        step: "03",
        title: "TFA Cleavage & Crude Recovery",
        desc: "The completed peptide-resin is treated with a tailored TFA cleavage cocktail (containing scavengers such as TIS, EDT, and water) to release the crude peptide while preventing side reactions. Crude peptide is precipitated in cold diethyl ether and lyophilized."
    },
    {
        step: "04",
        title: "Preparative HPLC Purification",
        desc: "Crude peptide is dissolved and loaded onto a preparative C18 reverse-phase HPLC column. Gradient elution with acetonitrile/water (0.1% TFA) separates the target peptide from deletion sequences and truncated impurities. Pure fractions are pooled, concentrated, and re-analyzed."
    },
    {
        step: "05",
        title: "Final QC Release & Lyophilization",
        desc: "Purified peptide undergoes final analytical HPLC (purity check), ESI-MS (mass verification), Karl Fischer titration (water content), and LAL endotoxin testing. After passing all quality gates, the batch is lyophilized and released with a signed Certificate of Analysis."
    }
];

const teamMembers = [
    {
        name: "Dr. Marcus Vance",
        role: "Director of Supply Chain & Partner Audits",
        bio: "Dr. Vance brings over 18 years of experience in peptide chemistry and supply-chain management. He oversees supplier qualification, on-site factory audits, and ongoing performance monitoring of our manufacturing partners, ensuring that every facility we work with meets our analytical and compliance standards."
    },
    {
        name: "Elena Rostova",
        role: "Head of Quality Verification & COA",
        bio: "Elena Rostova manages quality verification across every incoming batch. She coordinates the review of manufacturer Certificates of Analysis and the independent third-party testing carried out by laboratories such as Janoshik and Freedom Diagnostics, so that the purity and identity claims on every COA are verified before material ships."
    },
    {
        name: "Dr. Henrik Lindqvist",
        role: "Director of Client Relations & Logistics",
        bio: "Dr. Lindqvist coordinates client projects from first inquiry through final delivery, working with our logistics partners to arrange packing, customs documentation, and tracked worldwide shipping. He works directly with institutional buyers to arrange factory audits and answer technical and supply-chain questions."
    }
];

export default function About() {
    const { t } = useI18n();
    return (
        <>
            <Helmet>
                <title>{t('about.title')}</title>
                <meta name="description" content={t('about.desc')} />
                <meta name="keywords" content="research peptide supplier, peptide supply chain, audited manufacturing partner, third-party tested peptides, Janoshik COA, lyophilized research peptides, peptide logistics" />
                <script type="application/ld+json">
                    {JSON.stringify({
                        "@context": "https://schema.org",
                        "@type": "Organization",
                        "@id": "https://pepmake.com/#organization",
                        "name": "PEPMAKE",
                        "url": "https://pepmake.com",
                        "logo": "https://pepmake.com/favicon.svg",
                        "description": "Research peptide supply-chain partner sourcing lyophilized peptides from audited manufacturing partners, with COA data verified by third-party laboratories such as Janoshik and Freedom Diagnostics.",
                        "foundingDate": "2024",
                        "slogan": "Unlock Cellular Potential, Accelerate R&D",
                        "contactPoint": {
                            "@type": "ContactPoint",
                            "email": SUPPORT_EMAIL,
                            "contactType": "customer service",
                            "availableLanguage": ["English", "Spanish"]
                        }
                    })}
                </script>
            </Helmet>

            <section className="page-hero">
                <div className="section-container">
                    <span className="badge">ABOUT PEPMAKE</span>
                    <h1 className="page-title">{t('about.h1')}</h1>
                    <p className="page-subtitle">
                        A research peptide supply-chain partner — sourcing from audited manufacturing partners, verifying every batch, and delivering worldwide through our logistics network.
                    </p>
                </div>
            </section>

            {/* Mission Statement */}
            <section className="about-mission-section" style={{ padding: '80px 0 60px 0', backgroundColor: 'var(--bg-primary)' }}>
                <div className="section-container" style={{ maxWidth: '900px' }}>
                    <span className="section-tag">OUR ROLE</span>
                    <h2 className="section-title" style={{ marginBottom: '24px' }}>A Verified Bridge Between Partner Labs and Researchers</h2>
                    <p style={{ fontSize: '1.05rem', lineHeight: '1.75', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                        PEPMAKE is a research peptide supply-chain partner. We do not manufacture in-house; instead, we source lyophilized research peptides from audited, certified manufacturing partners and stand behind every batch with independent verification. Our role is to select facilities that meet our analytical standards, verify each batch against its Certificate of Analysis, and deliver material worldwide through our logistics network.
                    </p>
                    <p style={{ fontSize: '1.05rem', lineHeight: '1.75', color: 'var(--text-secondary)' }}>
                        This model is our strength. Because we are not tied to a single production line, we can hold our manufacturing partners to demanding quality criteria and walk away from any facility that fails them. Researchers get a sourcing partner whose job is to verify, not to defend, a particular manufacturing process.
                    </p>
                </div>
            </section>

            {/* Partner Manufacturing & Audit */}
            <section className="about-credentials-section" style={{ padding: '60px 0 80px 0', backgroundColor: 'var(--bg-secondary)' }}>
                <div className="section-container">
                    <span className="section-tag">PARTNER MANUFACTURING</span>
                    <h2 className="section-title" style={{ marginBottom: '40px' }}>Audited Partner Facilities &amp; Factory Visits</h2>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
                        <div className="credential-card" style={{ padding: '28px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-primary)' }}>
                            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--accent-color)', marginBottom: '12px' }}>Tide Lab — Our Manufacturing Partner</h3>
                            <p style={{ fontSize: '0.92rem', lineHeight: '1.65', color: 'var(--text-secondary)' }}>
                                Our principal manufacturing partner, Tide Lab, operates GMP-grade synthesis facilities with documented standard operating procedures, raw material traceability, and equipment qualification. All production batches are assigned unique identifiers for full chain-of-custody tracking from raw amino acid to final vial.
                            </p>
                        </div>

                        <div className="credential-card" style={{ padding: '28px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-primary)' }}>
                            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--accent-color)', marginBottom: '12px' }}>Factory Audits for Verified Buyers</h3>
                            <p style={{ fontSize: '0.92rem', lineHeight: '1.65', color: 'var(--text-secondary)' }}>
                                Factory visits are arranged for institutional buyers with an active order or an ongoing cooperation agreement. To protect our manufacturing partner's operations and your safety, we kindly ask new buyers without an order to place an initial order first before arranging a visit.
                            </p>
                        </div>

                        <div className="credential-card" style={{ padding: '28px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-primary)' }}>
                            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--accent-color)', marginBottom: '12px' }}>Independent Third-Party Verification</h3>
                            <p style={{ fontSize: '0.92rem', lineHeight: '1.65', color: 'var(--text-secondary)' }}>
                                Every batch ships with the manufacturer's Certificate of Analysis, and purity and identity are verified by independent third-party laboratories such as <a href="https://janoshik.com" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent-color)', textDecoration: 'underline' }}>Janoshik Analytics</a> and Freedom Diagnostics (ISO/IEC 17025 accredited, Franklin, TN, USA). Traceable test IDs let you confirm a report directly with the lab.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 5-Step Manufacturing Process */}
            <section className="about-process-section" style={{ padding: '80px 0 80px 0', backgroundColor: 'var(--bg-primary)' }}>
                <div className="section-container">
                    <span className="section-tag">MANUFACTURING PIPELINE</span>
                    <h2 className="section-title" style={{ marginBottom: '16px' }}>How Our Manufacturing Partner Produces Each Batch</h2>
                    <p style={{ textAlign: 'center', fontSize: '0.95rem', color: 'var(--text-muted)', marginBottom: '48px', maxWidth: '680px', marginLeft: 'auto', marginRight: 'auto' }}>
                        The following five-step process is carried out at our partner facilities and verified against the batch Certificate of Analysis before shipment.
                    </p>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', maxWidth: '900px', margin: '0 auto' }}>
                        {processSteps.map((item, idx) => (
                            <div key={idx} style={{ display: 'flex', gap: '24px', alignItems: 'flex-start' }}>
                                <div style={{
                                    flex: '0 0 56px',
                                    height: '56px',
                                    borderRadius: '50%',
                                    backgroundColor: 'var(--accent-color)',
                                    color: '#fff',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '1.25rem',
                                    fontWeight: 800
                                }}>
                                    {item.step}
                                </div>
                                <div>
                                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>{item.title}</h3>
                                    <p style={{ fontSize: '0.92rem', lineHeight: '1.7', color: 'var(--text-secondary)' }}>{item.desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Team Leadership */}
            <section className="about-team-section" style={{ padding: '80px 0 80px 0', backgroundColor: 'var(--bg-secondary)' }}>
                <div className="section-container">
                    <span className="section-tag">OUR TEAM</span>
                    <h2 className="section-title" style={{ marginBottom: '12px' }}>Sourcing, Quality &amp; Client Relations Team</h2>
                    <p style={{ textAlign: 'center', fontSize: '0.95rem', color: 'var(--text-muted)', marginBottom: '48px', maxWidth: '650px', marginLeft: 'auto', marginRight: 'auto' }}>
                        PepMake is led by professionals in supply-chain management, quality verification, and international logistics, focused on sourcing and delivering the highest-standard research peptides.
                    </p>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '28px' }}>
                        {teamMembers.map((member, idx) => (
                            <div key={idx} style={{
                                padding: '32px',
                                border: '1px solid var(--border-color)',
                                borderRadius: 'var(--border-radius-md)',
                                backgroundColor: 'var(--bg-primary)',
                                textAlign: 'center'
                            }}>
                                <div style={{
                                    width: '72px',
                                    height: '72px',
                                    borderRadius: '50%',
                                    backgroundColor: 'rgba(13, 148, 136, 0.12)',
                                    color: 'var(--accent-color)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '1.6rem',
                                    fontWeight: 700,
                                    margin: '0 auto 16px auto'
                                }}>
                                    {member.name.split(' ').map(w => w[0]).join('')}
                                </div>
                                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>{member.name}</h3>
                                <span style={{ fontSize: '0.82rem', color: 'var(--accent-color)', fontWeight: 600, display: 'block', marginBottom: '14px' }}>{member.role}</span>
                                <p style={{ fontSize: '0.88rem', lineHeight: '1.65', color: 'var(--text-secondary)' }}>{member.bio}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Quality & Verification */}
            <section className="about-quality-section" style={{ padding: '80px 0 80px 0', backgroundColor: 'var(--bg-primary)' }}>
                <div className="section-container" style={{ maxWidth: '900px' }}>
                    <span className="section-tag">QUALITY &amp; VERIFICATION</span>
                    <h2 className="section-title" style={{ marginBottom: '32px' }}>Verified COA &amp; Batch Traceability</h2>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '24px', marginBottom: '40px' }}>
                        <div style={{ padding: '24px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-secondary)' }}>
                            <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>HPLC Purity Data</h4>
                            <p style={{ fontSize: '0.88rem', lineHeight: '1.6', color: 'var(--text-muted)' }}>
                                Each batch's purity is reported as area-percent from reversed-phase C18 HPLC analysis with UV detection at 214 nm and 280 nm. Purity values are independently verified by third-party laboratories, and chromatograms are archived with the batch record.
                            </p>
                        </div>
                        <div style={{ padding: '24px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-secondary)' }}>
                            <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>Mass Spectrometry Identity</h4>
                            <p style={{ fontSize: '0.88rem', lineHeight: '1.6', color: 'var(--text-muted)' }}>
                                Electrospray ionization mass spectrometry confirms the molecular weight of each peptide within +/- 1 Da of the theoretical mass. MS identity is verified by independent third-party testing and included in every Certificate of Analysis.
                            </p>
                        </div>
                        <div style={{ padding: '24px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-secondary)' }}>
                            <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>Full-Release Certificate of Analysis</h4>
                            <p style={{ fontSize: '0.88rem', lineHeight: '1.6', color: 'var(--text-muted)' }}>
                                Each shipment includes a signed COA documenting purity, mass identity, water content (Karl Fischer), endotoxin level (LAL assay), and residual counter-ion content. Batch numbers are permanently searchable on our public Quality verification page, and third-party test IDs can be confirmed directly with the testing laboratory.
                            </p>
                        </div>
                    </div>

                    <p style={{ fontSize: '1rem', lineHeight: '1.7', color: 'var(--text-secondary)' }}>
                        Our sourcing model is built on the principle that every peptide shipped should be analytically verified and fully traceable. The manufacturer's Certificate of Analysis accompanies every order, and purity and identity are independently verified by third-party laboratories such as <a href="https://janoshik.com" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent-color)', textDecoration: 'underline' }}>Janoshik Analytics</a> and Freedom Diagnostics. If a batch fails to meet its documented specification upon independent verification, we will replace it.
                    </p>
                </div>
            </section>

            {/* Logistics Partners */}
            <section className="about-location-section" style={{ padding: '60px 0 80px 0', backgroundColor: 'var(--bg-secondary)' }}>
                <div className="section-container" style={{ maxWidth: '900px' }}>
                    <span className="section-tag">LOGISTICS PARTNERS</span>
                    <h2 className="section-title" style={{ marginBottom: '24px' }}>Global Delivery Through Trusted Logistics Partners</h2>
                    <p style={{ fontSize: '1rem', lineHeight: '1.7', color: 'var(--text-secondary)', marginBottom: '28px', textAlign: 'center' }}>
                        Every order is packed in sealed, light-protected vials and shipped with full tracking and customs documentation. Our logistics partners:
                    </p>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
                        <div style={{ padding: '28px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-primary)' }}>
                            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--accent-color)', marginBottom: '8px' }}>Ketong International</h3>
                            <p style={{ fontSize: '0.9rem', lineHeight: '1.7', color: 'var(--text-secondary)' }}>
                                Building 6, Ma'anshan First Industrial Zone, Ma'anshan Community, Shajing Street, Bao'an District, Shenzhen, Guangdong, China
                            </p>
                        </div>
                        <div style={{ padding: '28px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-primary)' }}>
                            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--accent-color)', marginBottom: '8px' }}>Shanghai Qiaochi International Logistics</h3>
                            <p style={{ fontSize: '0.9rem', lineHeight: '1.7', color: 'var(--text-secondary)' }}>
                                Building A, No. 1, 359 Yinxi Road, Jiuting, Songjiang District, Shanghai, China
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Contact */}
            <section className="about-location-section" style={{ padding: '0 0 80px 0', backgroundColor: 'var(--bg-secondary)' }}>
                <div className="section-container" style={{ maxWidth: '900px', textAlign: 'center' }}>
                    <span className="section-tag">CONTACT</span>
                    <h2 className="section-title" style={{ marginBottom: '24px' }}>Get in Touch</h2>
                    <p style={{ fontSize: '1rem', lineHeight: '1.7', color: 'var(--text-secondary)', marginBottom: '28px' }}>
                        Researchers, institutional buyers, and commercial partners are welcome to contact us for batch documentation, third-party test reports, logistics details, or to arrange a factory visit with an active order or cooperation agreement.
                    </p>
                    <div style={{
                        padding: '24px 32px',
                        border: '1px dashed var(--border-color)',
                        borderRadius: 'var(--border-radius-md)',
                        backgroundColor: 'var(--bg-primary)',
                        display: 'inline-block'
                    }}>
                        <p style={{ fontSize: '0.95rem', color: 'var(--text-primary)', fontWeight: 600, marginBottom: '4px' }}>
                            Contact our sourcing &amp; logistics team
                        </p>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                            Email: {SUPPORT_EMAIL}
                        </p>
                    </div>
                </div>
            </section>
        </>
    );
}
