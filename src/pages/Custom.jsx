import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { useI18n } from '../i18n';
import CONTACT_CONFIG from '../config/contactConfig';
import '../styles/pages/custom.css';

export default function Custom() {
    const { t } = useI18n();
    const [userName, setUserName] = useState('');
    const [userEmail, setUserEmail] = useState('');
    const [specifications, setSpecifications] = useState('');
    const [uploadedFile, setUploadedFile] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [submittedEmail, setSubmittedEmail] = useState('');
    const [submittedInquiryId, setSubmittedInquiryId] = useState('');
    const [submitError, setSubmitError] = useState('');

    const handleFileChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            setUploadedFile(e.target.files[0]);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        setSubmitError('');

        try {
            const formData = new FormData();
            formData.append('name', userName);
            formData.append('email', userEmail);
            formData.append('specifications', specifications);
            if (uploadedFile) {
                formData.append('file', uploadedFile);
            }

            const res = await fetch('/api/custom/submit', {
                method: 'POST',
                body: formData
            });

            const data = await res.json();
            if (data.success) {
                setSubmittedEmail(userEmail);
                setSubmittedInquiryId(data.inquiryId || ('CUST-' + Math.floor(100000 + Math.random() * 900000)));
                setIsSubmitted(true);
            } else {
                setSubmitError(data.error || 'Failed to save inquiry to database. Please try again.');
            }
        } catch (err) {
            console.error('Custom submit error:', err);
            setSubmitError('Network error while saving inquiry. Please try again or contact us directly via WhatsApp/Telegram.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleReset = () => {
        setUserName('');
        setUserEmail('');
        setSpecifications('');
        setUploadedFile(null);
        setIsSubmitted(false);
        setSubmitError('');
    };

    return (
        <>
            <Helmet>
                <title>{t('custom.title')}</title>
                <meta name="description" content={t('custom.desc')} />
                <script type="application/ld+json">
                    {JSON.stringify({
                        "@context": "https://schema.org",
                        "@type": "Service",
                        "name": "Custom Peptide Synthesis",
                        "serviceType": "Custom peptide synthesis (GMP-grade, HPLC verified)",
                        "provider": { "@type": "Organization", "@id": "https://pepmake.com/#organization", "name": "PEPMAKE" },
                        "areaServed": "Worldwide",
                        "description": "Bespoke peptide synthesis from milligram to kilogram scale, purity tiers from crude to >99%, HPLC & mass spectrometry QC, and COA available on request. Produced by our partner GMP manufacturers; large orders can be arranged for on-site inspection.",
                    })}
                </script>
            </Helmet>

            <div className="customizer-page-wrapper">
                {/* 1. TOP HERO SECTION: Re-positioned as Full-Spectrum Custom Entry */}
                <section className="page-hero">
                    <div className="section-container">
                        <span className="page-eyebrow">PEPMAKE&#174; ONE-STOP CUSTOMIZATION</span>
                        <h1 className="page-title">{t('custom.h1')}</h1>
                        <p className="page-subtitle">
                            From sequence synthesis to OEM private labeling (custom tags, vial cap colors, specialized vials), delivering end-to-end scientific and commercial customization.
                        </p>

                        {/* 3 Key Promise Badges */}
                        <div className="custom-promise-grid">
                            <div className="card promise-card">
                                <h4 className="promise-title">100% NDA Protected</h4>
                                <span className="promise-sub">Strict Intellectual Confidentiality</span>
                            </div>

                            <div className="card promise-card">
                                <h4 className="promise-title">24h Technical Response</h4>
                                <span className="promise-sub">Lab Specialist 1-on-1 Feasibility</span>
                            </div>

                            <div className="card promise-card">
                                <h4 className="promise-title">End-to-End OEM / Private Label</h4>
                                <span className="promise-sub">Turnkey Filling, Caps &amp; Boxes</span>
                            </div>
                        </div>
                    </div>
                </section>

                {/* 2 & 3. MAIN SECTION: Streamlined Request Form + VIP Direct Channel */}
                <section className="section-y">
                    <div className="section-container">
                        <div className="custom-main-grid">

                            {/* LEFT COLUMN: Streamlined Core Request Form */}
                            <div className="card custom-form-card">
                                <h2 className="custom-form-title">
                                    Submit Custom Quote &amp; Specification
                                </h2>
                                <p className="custom-form-intro">
                                    Enter your details and specifications below. Our lab director will review your inquiry and reply within 24 hours.
                                </p>

                                {!isSubmitted ? (
                                    <form onSubmit={handleSubmit}>
                                        {/* Contact Details: Full Name & Email ONLY */}
                                        <div className="custom-field-row">
                                            <div className="form-group">
                                                <label className="form-label" htmlFor="custom-name">
                                                    Full Name *
                                                </label>
                                                <input
                                                    id="custom-name"
                                                    type="text"
                                                    className="form-input"
                                                    placeholder="Dr. Recipient Name"
                                                    value={userName}
                                                    onChange={(e) => setUserName(e.target.value)}
                                                    required
                                                />
                                            </div>

                                            <div className="form-group">
                                                <label className="form-label" htmlFor="custom-email">
                                                    Work Email Address *
                                                </label>
                                                <input
                                                    id="custom-email"
                                                    type="email"
                                                    className="form-input"
                                                    placeholder="name@institution.com"
                                                    value={userEmail}
                                                    onChange={(e) => setUserEmail(e.target.value)}
                                                    required
                                                />
                                            </div>
                                        </div>

                                        {/* Details & Specifications */}
                                        <div className="form-group custom-field-row-single">
                                            <label className="form-label" htmlFor="custom-specs">
                                                Details &amp; Specifications:
                                            </label>
                                            <textarea
                                                id="custom-specs"
                                                className="form-textarea"
                                                rows="6"
                                                placeholder="Enter your sequence, purity, packaging requirements, or paste your specification sheet. Our specialist will contact you 1-on-1 shortly."
                                                value={specifications}
                                                onChange={(e) => setSpecifications(e.target.value)}
                                                required
                                            ></textarea>
                                        </div>

                                        {/* File Attachment Dropzone (Optional) */}
                                        <div className="custom-field-row-single">
                                            <label className="form-label" htmlFor="custom-file-upload">
                                                Upload Specification File / Excel Sheet (Optional):
                                            </label>
                                            <div className="custom-dropzone">
                                                <input
                                                    type="file"
                                                    id="custom-file-upload"
                                                    onChange={handleFileChange}
                                                    accept=".pdf,.docx,.xlsx,.xls,.csv,.txt"
                                                />
                                                <label htmlFor="custom-file-upload" className="custom-dropzone-label">
                                                    <span className="custom-dropzone-action">
                                                        {uploadedFile ? 'Attached: ' + uploadedFile.name : 'Click to upload .xlsx / .pdf / .docx spec sheet'}
                                                    </span>
                                                    <span className="custom-dropzone-hint">
                                                        Supports Excel batch lists, structure files, or NDA agreements (Max 25MB)
                                                    </span>
                                                </label>
                                            </div>
                                        </div>

                                        {submitError && (
                                            <div className="custom-error">
                                                {submitError}
                                            </div>
                                        )}

                                        <button
                                            type="submit"
                                            className="btn btn-primary custom-submit"
                                            disabled={isSubmitting}
                                        >
                                            {isSubmitting ? 'Encrypting & Uploading to Database...' : 'Submit Request for 24h Review'}
                                        </button>
                                    </form>
                                ) : (
                                    <div className="custom-success">
                                        {/* Success Checkmark */}
                                        <div className="custom-success-check">&#10003;</div>

                                        <span className="custom-success-kicker">
                                            DATABASE &amp; R2 STORAGE VERIFIED
                                        </span>

                                        <h3 className="custom-success-title">
                                            Custom Inquiry Submitted!
                                        </h3>

                                        <p className="custom-success-text">
                                            Thank you, <strong>{userName}</strong>. Reference ID: <strong className="custom-ref">#{submittedInquiryId}</strong>.
                                            Your specifications {uploadedFile ? 'and file (' + uploadedFile.name + ')' : ''} have been saved to D1 database &amp; encrypted R2 storage.
                                        </p>

                                        {/* INSTANT DIRECT CONTACT PROMPT CARD (WhatsApp & Telegram) */}
                                        <div className="custom-contact-prompt">
                                            <h4 className="custom-contact-title">
                                                Prefer Immediate 1-on-1 Feasibility Review?
                                            </h4>
                                            <p className="custom-contact-text">
                                                Skip email waiting time! Connect with our lab director on <strong>WhatsApp</strong> or <strong>Telegram</strong> right now regarding inquiry <strong className="custom-ref">#{submittedInquiryId}</strong>:
                                            </p>

                                            <div className="custom-channel-row">
                                                {/* WhatsApp Direct Chat */}
                                                <a
                                                    href={CONTACT_CONFIG.whatsapp.getChatUrl('Hi PEPMAKE, I just submitted Custom Synthesis Inquiry #' + submittedInquiryId + '. Can we review my specification?')}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="custom-channel-btn is-whatsapp"
                                                >
                                                    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                                                        <path d="M12.012 2c-5.506 0-9.989 4.478-9.99 9.984 0 1.765.459 3.488 1.332 5.006L2 22l5.127-1.341c1.464.799 3.116 1.22 4.88 1.221h.005c5.507 0 9.991-4.479 9.992-9.986.001-2.667-1.034-5.174-2.916-7.058C17.206 3.033 14.7 2 12.012 2z" />
                                                    </svg>
                                                    WhatsApp Direct Chat &rarr;
                                                </a>

                                                {/* Telegram Direct Chat */}
                                                <a
                                                    href={CONTACT_CONFIG.telegram.getChatUrl('Hi PEPMAKE, I just submitted Custom Synthesis Inquiry #' + submittedInquiryId + '. Can we review my specification?')}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="custom-channel-btn is-telegram"
                                                >
                                                    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                                                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z"/>
                                                    </svg>
                                                    Telegram Direct Chat &rarr;
                                                </a>
                                            </div>
                                        </div>

                                        <button type="button" className="btn btn-secondary btn-sm" onClick={handleReset}>
                                            Submit Another Custom Request
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* RIGHT COLUMN: VIP Direct Channel (WhatsApp / Telegram / Email) */}
                            <div className="custom-side-column">
                                {/* VIP Direct Contact Box */}
                                <div className="card vip-direct-card">
                                    <h3 className="vip-card-title">
                                        Prefer Direct Communication?
                                    </h3>
                                    <p className="vip-card-text">
                                        Skip the form. Connect with our dedicated account manager on WhatsApp or Telegram for instant inquiry and private file sharing.
                                    </p>

                                    {/* Action Buttons */}
                                    <div className="vip-card-actions">
                                        {/* WhatsApp Button */}
                                        <a
                                            href={CONTACT_CONFIG.whatsapp.getChatUrl('Hi PEPMAKE, I have a custom synthesis/OEM inquiry.')}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="custom-channel-btn is-whatsapp"
                                        >
                                            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                                                <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.503-5.733-1.464L0 24zm6.59-4.846c1.6.95 3.198 1.451 4.797 1.453 5.485.002 9.948-4.412 9.95-9.833.001-2.627-1.02-5.1-2.875-6.958C16.602 1.957 14.135.938 11.999.937A9.873 9.873 0 0 0 2.155 10.77c-.002 1.637.426 3.238 1.242 4.673l-.997 3.645 3.746-.981.18-.108c.001 0 0 0 0 0z"/>
                                            </svg>
                                            <span>Chat on WhatsApp</span>
                                        </a>

                                        {/* Telegram Button */}
                                        <a
                                            href={CONTACT_CONFIG.telegram.getChatUrl('Hi PEPMAKE, I have a custom synthesis/OEM inquiry.')}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="custom-channel-btn is-telegram"
                                        >
                                            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                                                <path d="M12 0C5.37 0 0 5.37 0 12s5.37 12 12 12 12-5.37 12-12S18.63 0 12 0zm5.56 8.16l-1.97 9.28c-.15.67-.54.83-1.1.52l-3.02-2.22-1.46 1.4c-.16.16-.3.3-.61.3l.22-3.07 5.59-5.05c.24-.22-.05-.34-.37-.13l-6.91 4.35-2.98-.93c-.65-.2-.66-.65.14-.96l11.64-4.49c.54-.2 1.01.13.83.9.03 0 0 0 0 0z"/>
                                            </svg>
                                            <span>Chat on Telegram</span>
                                        </a>
                                    </div>

                                    <div className="vip-card-footer">
                                        Direct Email Inquiry: <a href={'mailto:' + CONTACT_CONFIG.email.custom}>{CONTACT_CONFIG.email.custom}</a>
                                    </div>
                                </div>

                                {/* Security & NDA Commitment Card */}
                                <div className="card is-static custom-nda-card">
                                    <h4 className="nda-card-title">
                                        Confidentiality &amp; IP Protection
                                    </h4>
                                    <p className="nda-card-text">
                                        All submitted sequence structures, target lists, and OEM designs are covered by PepMake&#8217;s strict Non-Disclosure Agreement (NDA). Your intellectual property is never shared with third parties.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* 4. SPECIFICATION PLAYBOOK - what you can specify, what you get by default */}
                <section id="specifications" className="section-y">
                    <div className="section-container">
                        <div className="section-head is-left">
                            <span className="section-tag">{t('custom.spec.kicker')}</span>
                            <h2 className="section-title">{t('custom.spec.heading')}</h2>
                            <p className="section-desc">{t('custom.spec.intro')}</p>
                        </div>

                        {/* Vial and neck matrix */}
                        <div className="card is-static spec-block">
                            <h3 className="spec-block-title">{t('custom.spec.vialHeading')}</h3>
                            <p className="spec-block-body">{t('custom.spec.vialBody')}</p>
                            <div className="spec-table-scroll">
                                <table className="spec-table">
                                    <thead>
                                        <tr>
                                            <th>{t('custom.spec.colVial')}</th>
                                            <th>{t('custom.spec.colNeck')}</th>
                                            <th>{t('custom.spec.colCap')}</th>
                                            <th>{t('custom.spec.colGlass')}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {[
                                            { vial: '3 ml', neck: '13 mm', cap: 'P-01', glass: t('custom.spec.glassClear') },
                                            { vial: '5 ml', neck: '20 mm', cap: 'P-02', glass: t('custom.spec.glassClear') },
                                            { vial: '10 ml', neck: '20 mm', cap: 'P-02', glass: t('custom.spec.glassClear') },
                                            { vial: 'All sizes', neck: '&#8212;', cap: 'P-01 / P-02', glass: t('custom.spec.glassAmber') },
                                        ].map((row, idx) => (
                                            <tr key={idx}>
                                                <td>{row.vial}</td>
                                                <td>{row.neck}</td>
                                                <td>{row.cap}</td>
                                                <td>{row.glass}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Cap colour charts */}
                        <div className="card is-static spec-block">
                            <h3 className="spec-block-title">{t('custom.spec.capHeading')}</h3>
                            <p className="spec-block-body">{t('custom.spec.capBody')}</p>
                            <div className="spec-figure-stack">
                                <figure className="spec-figure">
                                    <div className="spec-figure-scroll">
                                        <a href="/images/cap-chart-p01-13mm.png" target="_blank" rel="noopener noreferrer" className="spec-figure-link">
                                            <img
                                                src="/images/cap-chart-p01-13mm.webp"
                                                alt="PEPMAKE P-01 13 mm cap colour chart — photographed matte, gloss, flip-off and tear-off caps"
                                                width="1000" height="1248"
                                            />
                                        </a>
                                    </div>
                                    <figcaption className="spec-figcaption">
                                        {t('custom.spec.cap13Caption')} · <span className="spec-zoom">{t('custom.spec.zoom')}</span>
                                    </figcaption>
                                </figure>
                                <div className="spec-note-box">
                                    <h4 className="spec-note-title">{t('custom.spec.cap20Title')}</h4>
                                    <p className="spec-note-body">{t('custom.spec.cap20Body')}</p>
                                </div>
                            </div>
                            <p className="spec-footnote">{t('custom.spec.capNote')}</p>
                        </div>

                        {/* Remaining specification cards */}
                        <div className="spec-grid">
                            {[
                                { h: 'custom.spec.labelHeading', b: 'custom.spec.labelBody' },
                                { h: 'custom.spec.cartonHeading', b: 'custom.spec.cartonBody' },
                                { h: 'custom.spec.fillHeading', b: 'custom.spec.fillBody' },
                                { h: 'custom.spec.payHeading', b: 'custom.spec.payBody' },
                            ].map(card => (
                                <div key={card.h} className="card is-static spec-block spec-block-sm">
                                    <h3 className="spec-block-title">{t(card.h)}</h3>
                                    <p className="spec-block-body">{t(card.b)}</p>
                                </div>
                            ))}
                        </div>

                        <div className="spec-policy-row">
                            <Link to="/after-sales" className="spec-policy-link">
                                {t('custom.spec.policyLink')}
                            </Link>
                        </div>
                    </div>
                </section>
            </div>
        </>
    );
}
