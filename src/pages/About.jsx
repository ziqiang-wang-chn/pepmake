import React from 'react';
import { Helmet } from 'react-helmet-async';
import '../styles/pages/about.css';

const processSteps = [
    {
        step: "01",
        title: "Sequence Design & Feasibility",
        desc: "Our computational chemists evaluate sequence complexity, solubility profile, and aggregation propensity before synthesis begins. We optimize Fmoc-protected amino acid coupling strategies and identify potential problematic residues to ensure successful chain assembly."
    },
    {
        step: "02",
        title: "Solid-Phase Peptide Synthesis (SPPS)",
        desc: "Automated solid-phase synthesizers assemble the peptide chain using Fmoc/tBu chemistry on pre-loaded resins. Each amino acid coupling is monitored in real-time via conductivity or UV absorption, with double-coupling applied to sterically hindered residues for maximum yield."
    },
    {
        step: "03",
        title: "TFA Cleavage & Crude Recovery",
        desc: "The completed peptide-resin is treated with a tailored TFA cleavage cocktail (containing scavengers such as TIS, EDT, and water) to release the crude peptide while preventing side-reactions. Crude peptide is precipitated in cold diethyl ether and lyophilized."
    },
    {
        step: "04",
        title: "Preparative HPLC Purification",
        desc: "Crude peptide is dissolved and loaded onto a preparative C18 reverse-phase HPLC column. Gradient elution with acetonitrile/water (0.1% TFA) separates the target peptide from deletion sequences and truncated impurities. Pure fractions are pooled, concentrated, and re-analyzed."
    },
    {
        step: "05",
        title: "Final QC Release & Lyophilization",
        desc: "Purified peptide undergoes final analytical HPLC (purity check), ESI-MS (mass verification), Karl Fischer titration (water content), and LAL endotoxin testing. After passing all quality gates, the batch is sterile-filtered, lyophilized, and released with a signed Certificate of Analysis."
    }
];

const teamMembers = [
    {
        name: "Dr. Marcus Vance",
        role: "Chief Scientific Officer & Lab Director",
        bio: "Dr. Vance brings over 18 years of peptide chemistry experience from academic and pharmaceutical research settings. He oversees all synthesis operations, method development, and quality assurance protocols at PepMake. His expertise spans solid-phase peptide synthesis, fragment condensation strategies, and large-scale GMP manufacturing workflows."
    },
    {
        name: "Elena Rostova",
        role: "Head of Quality Control & Analytical Services",
        bio: "Elena Rostova leads our analytical chemistry division, managing a team of HPLC and mass spectrometry specialists. With a background in analytical biochemistry and pharmacopeial monograph development, she ensures every batch meets or exceeds the purity, identity, and endotoxin specifications documented in our COA program."
    },
    {
        name: "Dr. Henrik Lindqvist",
        role: "Director of Custom Synthesis & Client Relations",
        bio: "Dr. Lindqvist coordinates custom peptide synthesis projects from initial feasibility assessment through final delivery. A peptide chemist by training, he works directly with clients to translate research requirements into precise synthesis specifications, including complex modifications, labeling, and salt-exchange requirements."
    }
];

export default function About() {
    return (
        <>
            <Helmet>
                <title>About Us | PEPMAKE — Premium Peptide Quality & Research Standards</title>
                <meta name="description" content="PEPMAKE is a GMP-grade peptide synthesis laboratory operating Class 100 cleanrooms with HPLC and MS verification. Learn about our mission, team leadership, quality commitment, and five-step synthesis process." />
                <meta name="keywords" content="peptide laboratory, GMP peptide synthesis, custom peptide manufacturer, Class 100 cleanroom, HPLC MS verification, peptide quality lab, peptide synthesis team" />
                <link rel="canonical" href="https://pepmake.com/about" />
                <script type="application/ld+json">
                    {JSON.stringify({
                        "@context": "https://schema.org",
                        "@type": "Organization",
                        "@id": "https://pepmake.pages.dev/#organization",
                        "name": "PEPMAKE",
                        "url": "https://pepmake.pages.dev",
                        "logo": "https://pepmake.pages.dev/favicon.svg",
                        "description": "Premium research peptides (>99% purity) with HPLC & Mass Spectrometry verification. Custom synthesis, GMP-grade lyophilized powders.",
                        "foundingDate": "2024",
                        "slogan": "Unlock Cellular Potential, Accelerate R&D",
                        "contactPoint": {
                            "@type": "ContactPoint",
                            "email": "support@pepmake.com",
                            "contactType": "customer service",
                            "availableLanguage": ["English", "Chinese"]
                        }
                    })}
                </script>
            </Helmet>

            <section className="page-hero">
                <div className="section-container">
                    <span className="badge">ABOUT PEPMAKE</span>
                    <h1 className="page-title">About Our Laboratory</h1>
                    <p className="page-subtitle">
                        Advancing peptide science through precision synthesis, rigorous quality control, and world-class research infrastructure.
                    </p>
                </div>
            </section>

            {/* Mission Statement */}
            <section className="about-mission-section" style={{ padding: '80px 0 60px 0', backgroundColor: 'var(--bg-primary)' }}>
                <div className="section-container" style={{ maxWidth: '900px' }}>
                    <span className="section-tag">OUR MISSION</span>
                    <h2 className="section-title" style={{ marginBottom: '24px' }}>Empowering Research with Precision Peptides</h2>
                    <p style={{ fontSize: '1.05rem', lineHeight: '1.75', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                        PepMake was founded on a single conviction: that researchers worldwide deserve access to pharmaceutical-grade peptides with uncompromising quality, transparent analytical documentation, and responsive technical support. We bridge the gap between bulk chemical suppliers and clinical-grade manufacturing, delivering custom peptides that meet the exacting standards of academic discovery, preclinical development, and industrial R&D.
                    </p>
                    <p style={{ fontSize: '1.05rem', lineHeight: '1.75', color: 'var(--text-secondary)' }}>
                        From milligram-scale exploratory syntheses to kilogram-scale production campaigns, our laboratory integrates automated synthesis platforms, advanced purification instrumentation, and a rigorous multi-point quality control system to ensure every shipment is analytically verified and fully traceable.
                    </p>
                </div>
            </section>

            {/* Lab Credentials */}
            <section className="about-credentials-section" style={{ padding: '60px 0 80px 0', backgroundColor: 'var(--bg-secondary)' }}>
                <div className="section-container">
                    <span className="section-tag">FACILITY</span>
                    <h2 className="section-title" style={{ marginBottom: '40px' }}>Laboratory Credentials & Infrastructure</h2>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
                        <div className="credential-card" style={{ padding: '28px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-primary)' }}>
                            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--accent-color)', marginBottom: '12px' }}>GMP-Grade Manufacturing</h3>
                            <p style={{ fontSize: '0.92rem', lineHeight: '1.65', color: 'var(--text-secondary)' }}>
                                Our synthesis facility adheres to Good Manufacturing Practice (GMP) principles, including documented standard operating procedures (SOPs), raw material traceability, equipment qualification (IQ/OQ/PQ), and environmental monitoring. All production batches are assigned unique identifiers for full chain-of-custody tracking from raw amino acid to final vial.
                            </p>
                        </div>

                        <div className="credential-card" style={{ padding: '28px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-primary)' }}>
                            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--accent-color)', marginBottom: '12px' }}>ISO Class 100 (ISO 5) Cleanroom</h3>
                            <p style={{ fontSize: '0.92rem', lineHeight: '1.65', color: 'var(--text-secondary)' }}>
                                Sterile filtration, vial filling, and lyophilization stoppering are performed inside a certified ISO Class 100 (ISO 5) laminar flow cleanroom. Continuous particle counting, HEPA filtration, and strict gowning protocols ensure aseptic processing conditions that prevent particulate and microbial contamination of research-grade products.
                            </p>
                        </div>

                        <div className="credential-card" style={{ padding: '28px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-primary)' }}>
                            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--accent-color)', marginBottom: '12px' }}>Cold-Chain Logistics Network</h3>
                            <p style={{ fontSize: '0.92rem', lineHeight: '1.65', color: 'var(--text-secondary)' }}>
                                We partner with FedEx and DHL for temperature-controlled international express shipping. Every order is packaged with validated cooling packs inside vacuum-sealed aluminum foil bags, ensuring peptides remain at optimal temperature during transit. Real-time tracking and customs documentation are provided for every shipment.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 5-Step Synthesis Process */}
            <section className="about-process-section" style={{ padding: '80px 0 80px 0', backgroundColor: 'var(--bg-primary)' }}>
                <div className="section-container">
                    <span className="section-tag">SYNTHESIS PIPELINE</span>
                    <h2 className="section-title" style={{ marginBottom: '48px' }}>Five-Step Synthesis & Quality Release Process</h2>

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
                    <span className="section-tag">LEADERSHIP</span>
                    <h2 className="section-title" style={{ marginBottom: '12px' }}>Meet Our Scientific Leadership Team</h2>
                    <p style={{ textAlign: 'center', fontSize: '0.95rem', color: 'var(--text-muted)', marginBottom: '48px', maxWidth: '650px', marginLeft: 'auto', marginRight: 'auto' }}>
                        PepMake is led by experienced peptide chemists and quality assurance professionals dedicated to producing the highest-standard research peptides.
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

            {/* Quality Commitment */}
            <section className="about-quality-section" style={{ padding: '80px 0 80px 0', backgroundColor: 'var(--bg-primary)' }}>
                <div className="section-container" style={{ maxWidth: '900px' }}>
                    <span className="section-tag">QUALITY COMMITMENT</span>
                    <h2 className="section-title" style={{ marginBottom: '32px' }}>Analytical Verification & Batch Traceability</h2>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '24px', marginBottom: '40px' }}>
                        <div style={{ padding: '24px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-secondary)' }}>
                            <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>HPLC Purity Analysis</h4>
                            <p style={{ fontSize: '0.88rem', lineHeight: '1.6', color: 'var(--text-muted)' }}>
                                Every batch is tested on a calibrated analytical C18 reverse-phase HPLC system with UV detection at 214 nm and 280 nm wavelengths. Purity is reported as area-percent, and chromatograms are archived for batch-to-batch consistency comparison.
                            </p>
                        </div>
                        <div style={{ padding: '24px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-secondary)' }}>
                            <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>Mass Spectrometry (ESI-MS)</h4>
                            <p style={{ fontSize: '0.88rem', lineHeight: '1.6', color: 'var(--text-muted)' }}>
                                Electrospray ionization mass spectrometry confirms the molecular weight of each peptide within +/- 1 Da of the theoretical mass. MS spectra are included in every Certificate of Analysis and serve as the definitive identity verification for custom sequences.
                            </p>
                        </div>
                        <div style={{ padding: '24px', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-secondary)' }}>
                            <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>Full-Release Certificate of Analysis</h4>
                            <p style={{ fontSize: '0.88rem', lineHeight: '1.6', color: 'var(--text-muted)' }}>
                                Each shipment includes a signed COA documenting purity, mass identity, water content (Karl Fischer), endotoxin level (LAL assay), and residual counter-ion content. Batch numbers are permanently searchable on our public Quality verification page.
                            </p>
                        </div>
                    </div>

                    <p style={{ fontSize: '1rem', lineHeight: '1.7', color: 'var(--text-secondary)' }}>
                        Our quality management system is built on the principle that every peptide shipped should be analytically verified and fully traceable. We maintain retention samples of every production batch for post-market stability monitoring and archival re-analysis. Customers are encouraged to independently verify our analytical data through third-party laboratories, and we stand behind every batch with a no-cost resynthesis guarantee in the event of a verified quality discrepancy.
                    </p>
                </div>
            </section>

            {/* Physical Address Placeholder */}
            <section className="about-location-section" style={{ padding: '60px 0 80px 0', backgroundColor: 'var(--bg-secondary)' }}>
                <div className="section-container" style={{ maxWidth: '900px', textAlign: 'center' }}>
                    <span className="section-tag">CONTACT & LOCATION</span>
                    <h2 className="section-title" style={{ marginBottom: '24px' }}>Get in Touch</h2>
                    <p style={{ fontSize: '1rem', lineHeight: '1.7', color: 'var(--text-secondary)', marginBottom: '28px' }}>
                        For security and operational reasons, our laboratory address is not publicly listed. Researchers, institutional buyers, and commercial partners are invited to contact us for facility details, on-site audit scheduling, and physical verification of our operations.
                    </p>
                    <div style={{
                        padding: '24px 32px',
                        border: '1px dashed var(--border-color)',
                        borderRadius: 'var(--border-radius-md)',
                        backgroundColor: 'var(--bg-primary)',
                        display: 'inline-block'
                    }}>
                        <p style={{ fontSize: '0.95rem', color: 'var(--text-primary)', fontWeight: 600, marginBottom: '4px' }}>
                            Contact us for our laboratory address
                        </p>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                            Email: support@pepmake.com
                        </p>
                    </div>
                </div>
            </section>
        </>
    );
}
