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
                setSubmittedInquiryId(data.inquiryId || `CUST-${Math.floor(100000 + Math.random() * 900000)}`);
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

            <div className="customizer-page-wrapper" style={{ backgroundColor: 'var(--bg-primary)', paddingBottom: '40px' }}>
                {/* 1. TOP HERO SECTION: Re-positioned as Full-Spectrum Custom Entry */}
                <section className="custom-hero-section" style={{ padding: '120px 0 60px 0', backgroundColor: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-light)' }}>
                    <div className="section-container">
                        <div className="custom-hero-header" style={{ textAlign: 'center', maxWidth: '840px', margin: '0 auto' }}>
                            <span className="section-tag" style={{ color: 'var(--accent-color)', fontWeight: 700, letterSpacing: '0.12em', fontSize: '0.8rem' }}>
                                PEPMAKE® ONE-STOP CUSTOMIZATION
                            </span>
                            <h1 className="custom-hero-title" style={{ fontSize: '2.6rem', fontWeight: 800, color: 'var(--text-primary)', margin: '12px 0 16px 0', lineHeight: 1.25 }}>{t('custom.h1')}</h1>
                            <p className="custom-hero-subtitle" style={{ fontSize: '1.1rem', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: '36px' }}>
                                From sequence synthesis to OEM private labeling (custom tags, vial cap colors, specialized vials), delivering end-to-end scientific and commercial customization.
                            </p>

                            {/* 3 Key Promise Badges */}
                            <div className="custom-promise-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', marginTop: '24px' }}>
                                <div className="promise-card" style={{ padding: '18px 20px', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '14px', textAlign: 'left' }}>
                                    <span style={{ fontSize: '1.8rem', lineHeight: 1 }}>🛡️</span>
                                    <div>
                                        <h4 style={{ fontSize: '0.95rem', fontWeight: 700, margin: '0 0 2px 0', color: 'var(--text-primary)' }}>100% NDA Protected</h4>
                                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Strict Intellectual Confidentiality</span>
                                    </div>
                                </div>

                                <div className="promise-card" style={{ padding: '18px 20px', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '14px', textAlign: 'left' }}>
                                    <span style={{ fontSize: '1.8rem', lineHeight: 1 }}>⚡</span>
                                    <div>
                                        <h4 style={{ fontSize: '0.95rem', fontWeight: 700, margin: '0 0 2px 0', color: 'var(--text-primary)' }}>24h Technical Response</h4>
                                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Lab Specialist 1-on-1 Feasibility</span>
                                    </div>
                                </div>

                                <div className="promise-card" style={{ padding: '18px 20px', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '14px', textAlign: 'left' }}>
                                    <span style={{ fontSize: '1.8rem', lineHeight: 1 }}>📦</span>
                                    <div>
                                        <h4 style={{ fontSize: '0.95rem', fontWeight: 700, margin: '0 0 2px 0', color: 'var(--text-primary)' }}>End-to-End OEM / Private Label</h4>
                                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Turnkey Filling, Caps &amp; Boxes</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* 2 & 3. MAIN SECTION: Streamlined Request Form + VIP Direct Channel */}
                <section style={{ padding: '60px 0 80px 0' }}>
                    <div className="section-container">
                        <div className="custom-main-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '32px', alignItems: 'start' }}>
                            
                            {/* LEFT COLUMN: Streamlined Core Request Form */}
                            <div className="custom-form-card" style={{ padding: '32px', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)', boxShadow: '0 12px 32px rgba(15, 23, 42, 0.04)' }}>
                                <h2 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '6px', color: 'var(--text-primary)' }}>
                                    Submit Custom Quote &amp; Specification
                                </h2>
                                <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '24px' }}>
                                    Enter your details and specifications below. Our lab director will review your inquiry and reply within 24 hours.
                                </p>

                                {!isSubmitted ? (
                                    <form onSubmit={handleSubmit}>
                                        {/* Contact Details: Full Name & Email ONLY */}
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '20px' }}>
                                            <div className="form-group">
                                                <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', display: 'block' }}>
                                                    Full Name *
                                                </label>
                                                <input 
                                                    type="text" 
                                                    className="form-input" 
                                                    placeholder="Dr. Recipient Name"
                                                    value={userName}
                                                    onChange={(e) => setUserName(e.target.value)}
                                                    required 
                                                    style={{ width: '100%', padding: '10px 14px', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)' }}
                                                />
                                            </div>

                                            <div className="form-group">
                                                <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', display: 'block' }}>
                                                    Work Email Address *
                                                </label>
                                                <input 
                                                    type="email" 
                                                    className="form-input" 
                                                    placeholder="name@institution.com"
                                                    value={userEmail}
                                                    onChange={(e) => setUserEmail(e.target.value)}
                                                    required 
                                                    style={{ width: '100%', padding: '10px 14px', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)' }}
                                                />
                                            </div>
                                        </div>

                                        {/* Details & Specifications */}
                                        <div className="form-group" style={{ marginBottom: '20px' }}>
                                            <label className="form-label" style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '6px', display: 'block', color: 'var(--text-primary)' }}>
                                                Details &amp; Specifications:
                                            </label>
                                            <textarea 
                                                className="form-textarea" 
                                                rows="6"
                                                placeholder="Enter your sequence, purity, packaging requirements, or paste your specification sheet. Our specialist will contact you 1-on-1 shortly."
                                                value={specifications}
                                                onChange={(e) => setSpecifications(e.target.value)}
                                                required
                                                style={{ width: '100%', padding: '12px', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', fontSize: '0.88rem', lineHeight: 1.5 }}
                                            ></textarea>
                                        </div>

                                        {/* File Attachment Dropzone (Optional) */}
                                        <div style={{ marginBottom: '24px' }}>
                                            <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', display: 'block' }}>
                                                Upload Specification File / Excel Sheet (Optional):
                                            </label>
                                            <div 
                                                style={{ 
                                                    border: '2px dashed var(--border-color)', 
                                                    borderRadius: 'var(--border-radius-sm)', 
                                                    padding: '20px', 
                                                    textAlign: 'center', 
                                                    backgroundColor: 'var(--bg-secondary)',
                                                    cursor: 'pointer'
                                                }}
                                            >
                                                <input 
                                                    type="file" 
                                                    id="custom-file-upload" 
                                                    onChange={handleFileChange}
                                                    accept=".pdf,.docx,.xlsx,.xls,.csv,.txt"
                                                    style={{ display: 'none' }}
                                                />
                                                <label htmlFor="custom-file-upload" style={{ cursor: 'pointer', display: 'block' }}>
                                                    <span style={{ fontSize: '1.6rem', display: 'block', marginBottom: '4px' }}>📎</span>
                                                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--accent-color)' }}>
                                                        {uploadedFile ? `Attached: ${uploadedFile.name}` : 'Click to upload .xlsx / .pdf / .docx spec sheet'}
                                                    </span>
                                                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginTop: '4px' }}>
                                                        Supports Excel batch lists, structure files, or NDA agreements (Max 25MB)
                                                    </span>
                                                </label>
                                            </div>
                                        </div>

                                        {submitError && (
                                            <div style={{ padding: '10px 14px', backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: 'var(--border-radius-sm)', color: '#ef4444', fontSize: '0.85rem', marginBottom: '16px' }}>
                                                ⚠️ {submitError}
                                            </div>
                                        )}

                                        <button 
                                            type="submit" 
                                            className="btn btn-primary"
                                            disabled={isSubmitting}
                                            style={{ width: '100%', padding: '14px', fontSize: '1rem', fontWeight: 700, borderRadius: 'var(--border-radius-sm)', opacity: isSubmitting ? 0.7 : 1, cursor: isSubmitting ? 'not-allowed' : 'pointer' }}
                                        >
                                            {isSubmitting ? '⏳ Encrypting & Uploading to Database...' : '🚀 Submit Request for 24h Review'}
                                        </button>
                                    </form>
                                ) : (
                                    <div className="custom-success-animation-wrap" style={{ textAlign: 'center', padding: '24px 10px' }}>
                                        {/* Animated Success Checkmark & Pulse Glow Ring */}
                                        <div style={{
                                            width: '76px',
                                            height: '76px',
                                            borderRadius: '50%',
                                            backgroundColor: 'rgba(13, 148, 136, 0.12)',
                                            border: '2px solid var(--accent-color)',
                                            color: 'var(--accent-color)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            margin: '0 auto 16px auto',
                                            fontSize: '2.4rem',
                                            boxShadow: '0 0 24px rgba(13, 148, 136, 0.3)',
                                            animation: 'pulse 2s infinite ease-in-out'
                                        }}>
                                            ✓
                                        </div>

                                        <span style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--accent-color)', letterSpacing: '0.12em', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                                            DATABASE &amp; R2 STORAGE VERIFIED
                                        </span>

                                        <h3 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
                                            Custom Inquiry Submitted!
                                        </h3>
                                        
                                        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '20px', lineHeight: 1.6, maxWidth: '520px', margin: '0 auto 20px auto' }}>
                                            Thank you, <strong style={{ color: 'var(--text-primary)' }}>{userName}</strong>. Reference ID: <strong style={{ color: 'var(--accent-color)', fontFamily: 'monospace', fontSize: '1rem' }}>#{submittedInquiryId}</strong>.
                                            Your specifications {uploadedFile ? `and file (${uploadedFile.name})` : ''} have been saved to D1 database &amp; encrypted R2 storage.
                                        </p>

                                        {/* INSTANT DIRECT CONTACT PROMPT CARD (WhatsApp & Telegram) */}
                                        <div style={{
                                            padding: '20px 16px',
                                            borderRadius: 'var(--border-radius-md)',
                                            backgroundColor: 'var(--bg-secondary)',
                                            border: '2px dashed var(--accent-color)',
                                            textAlign: 'center',
                                            marginBottom: '20px'
                                        }}>
                                            <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                                                <span>⚡</span> Prefer Immediate 1-on-1 Feasibility Review?
                                            </h4>
                                            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '16px', lineHeight: 1.5 }}>
                                                Skip email waiting time! Connect with our lab director on <strong>WhatsApp</strong> or <strong>Telegram</strong> right now regarding inquiry <strong style={{ color: 'var(--accent-color)' }}>#{submittedInquiryId}</strong>:
                                            </p>

                                            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
                                                {/* WhatsApp Direct Chat */}
                                                <a 
                                                    href={CONTACT_CONFIG.whatsapp.getChatUrl(`Hi PEPMAKE, I just submitted Custom Synthesis Inquiry #${submittedInquiryId}. Can we review my specification?`)}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    style={{
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        gap: '8px',
                                                        padding: '11px 18px',
                                                        backgroundColor: '#25D366',
                                                        color: '#ffffff',
                                                        fontWeight: 700,
                                                        fontSize: '0.88rem',
                                                        borderRadius: 'var(--border-radius-sm)',
                                                        textDecoration: 'none',
                                                        boxShadow: '0 4px 12px rgba(37, 211, 102, 0.3)'
                                                    }}
                                                >
                                                    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                                                        <path d="M12.012 2c-5.506 0-9.989 4.478-9.99 9.984 0 1.765.459 3.488 1.332 5.006L2 22l5.127-1.341c1.464.799 3.116 1.22 4.88 1.221h.005c5.507 0 9.991-4.479 9.992-9.986.001-2.667-1.034-5.174-2.916-7.058C17.206 3.033 14.7 2 12.012 2z" />
                                                    </svg>
                                                    WhatsApp Direct Chat &rarr;
                                                </a>

                                                {/* Telegram Direct Chat */}
                                                <a 
                                                    href={CONTACT_CONFIG.telegram.getChatUrl(`Hi PEPMAKE, I just submitted Custom Synthesis Inquiry #${submittedInquiryId}. Can we review my specification?`)}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    style={{
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        gap: '8px',
                                                        padding: '11px 18px',
                                                        backgroundColor: '#24A1DE',
                                                        color: '#ffffff',
                                                        fontWeight: 700,
                                                        fontSize: '0.88rem',
                                                        borderRadius: 'var(--border-radius-sm)',
                                                        textDecoration: 'none',
                                                        boxShadow: '0 4px 12px rgba(36, 161, 222, 0.3)'
                                                    }}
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
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                                {/* VIP Direct Contact Box */}
                                <div 
                                    className="vip-direct-card"
                                    style={{
                                        padding: '28px',
                                        borderRadius: 'var(--border-radius-md)',
                                        backgroundColor: 'var(--bg-primary)',
                                        border: '2px solid var(--accent-color)',
                                        boxShadow: '0 12px 32px rgba(13, 148, 136, 0.08)'
                                    }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                                        <span style={{ fontSize: '1.4rem' }}>⚡</span>
                                        <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                                            Prefer Direct Communication?
                                        </h3>
                                    </div>
                                    <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.55, marginBottom: '20px' }}>
                                        Skip the form. Connect with our dedicated account manager on WhatsApp or Telegram for instant inquiry and private file sharing.
                                    </p>

                                    {/* Action Buttons */}
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                        {/* WhatsApp Button */}
                                        <a 
                                            href={CONTACT_CONFIG.whatsapp.getChatUrl('Hi PEPMAKE, I have a custom synthesis/OEM inquiry.')}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="btn-vip-whatsapp"
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: '10px',
                                                padding: '14px 20px',
                                                backgroundColor: '#25D366',
                                                color: '#ffffff',
                                                borderRadius: 'var(--border-radius-sm)',
                                                fontWeight: 700,
                                                fontSize: '0.95rem',
                                                textDecoration: 'none',
                                                boxShadow: '0 4px 14px rgba(37, 211, 102, 0.3)',
                                                transition: 'transform 0.2s ease'
                                            }}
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
                                            className="btn-vip-telegram"
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: '10px',
                                                padding: '14px 20px',
                                                backgroundColor: '#229ED9',
                                                color: '#ffffff',
                                                borderRadius: 'var(--border-radius-sm)',
                                                fontWeight: 700,
                                                fontSize: '0.95rem',
                                                textDecoration: 'none',
                                                boxShadow: '0 4px 14px rgba(34, 158, 217, 0.3)',
                                                transition: 'transform 0.2s ease'
                                            }}
                                        >
                                            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                                                <path d="M12 0C5.37 0 0 5.37 0 12s5.37 12 12 12 12-5.37 12-12S18.63 0 12 0zm5.56 8.16l-1.97 9.28c-.15.67-.54.83-1.1.52l-3.02-2.22-1.46 1.4c-.16.16-.3.3-.61.3l.22-3.07 5.59-5.05c.24-.22-.05-.34-.37-.13l-6.91 4.35-2.98-.93c-.65-.2-.66-.65.14-.96l11.64-4.49c.54-.2 1.01.13.83.9.03 0 0 0 0 0z"/>
                                            </svg>
                                            <span>Chat on Telegram</span>
                                        </a>
                                    </div>

                                    <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--border-color)', fontSize: '0.82rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                                        Direct Email Inquiry: <a href={`mailto:${CONTACT_CONFIG.email.custom}`} style={{ color: 'var(--accent-color)', fontWeight: 600 }}>{CONTACT_CONFIG.email.custom}</a>
                                    </div>
                                </div>

                                {/* Security & NDA Commitment Card */}
                                <div style={{ padding: '20px', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}>
                                    <h4 style={{ fontSize: '0.9rem', fontWeight: 700, margin: '0 0 8px 0', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        🔒 Confidentiality &amp; IP Protection
                                    </h4>
                                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.5, margin: 0 }}>
                                        All submitted sequence structures, target lists, and OEM designs are covered by PepMake’s strict Non-Disclosure Agreement (NDA). Your intellectual property is never shared with third parties.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* 4. SPECIFICATION PLAYBOOK — what you can specify, what you get by default */}
                <section id="specifications" style={{ padding: '72px 0', backgroundColor: 'var(--bg-secondary)', borderTop: '1px solid var(--border-light)' }}>
                    <div className="section-container">
                        <div style={{ maxWidth: '780px', marginBottom: '40px' }}>
                            <span className="section-tag" style={{ color: 'var(--accent-color)', fontWeight: 700, letterSpacing: '0.12em', fontSize: '0.8rem' }}>
                                {t('custom.spec.kicker')}
                            </span>
                            <h2 style={{ fontSize: '1.9rem', fontWeight: 800, color: 'var(--text-primary)', margin: '10px 0 14px 0', lineHeight: 1.3 }}>
                                {t('custom.spec.heading')}
                            </h2>
                            <p style={{ fontSize: '1rem', color: 'var(--text-muted)', lineHeight: 1.7, margin: 0 }}>
                                {t('custom.spec.intro')}
                            </p>
                        </div>

                        {/* Vial and neck matrix */}
                        <div style={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', padding: '28px', marginBottom: '24px' }}>
                            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 8px 0' }}>
                                {t('custom.spec.vialHeading')}
                            </h3>
                            <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', lineHeight: 1.7, margin: '0 0 18px 0' }}>
                                {t('custom.spec.vialBody')}
                            </p>
                            <div style={{ overflowX: 'auto' }}>
                                <table style={{ width: '100%', minWidth: '470px', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                                    <thead>
                                        <tr style={{ backgroundColor: 'var(--bg-secondary)' }}>
                                            <th style={{ textAlign: 'left', padding: '10px 14px', borderBottom: '1px solid var(--border-color)', color: 'var(--text-primary)', fontWeight: 700, whiteSpace: 'nowrap' }}>{t('custom.spec.colVial')}</th>
                                            <th style={{ textAlign: 'left', padding: '10px 14px', borderBottom: '1px solid var(--border-color)', color: 'var(--text-primary)', fontWeight: 700, whiteSpace: 'nowrap' }}>{t('custom.spec.colNeck')}</th>
                                            <th style={{ textAlign: 'left', padding: '10px 14px', borderBottom: '1px solid var(--border-color)', color: 'var(--text-primary)', fontWeight: 700, whiteSpace: 'nowrap' }}>{t('custom.spec.colCap')}</th>
                                            <th style={{ textAlign: 'left', padding: '10px 14px', borderBottom: '1px solid var(--border-color)', color: 'var(--text-primary)', fontWeight: 700, whiteSpace: 'nowrap' }}>{t('custom.spec.colGlass')}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {[
                                            { vial: '3 ml', neck: '13 mm', cap: 'P-01', glass: t('custom.spec.glassClear') },
                                            { vial: '5 ml', neck: '20 mm', cap: 'P-02', glass: t('custom.spec.glassClear') },
                                            { vial: '10 ml', neck: '20 mm', cap: 'P-02', glass: t('custom.spec.glassClear') },
                                            { vial: 'All sizes', neck: '—', cap: 'P-01 / P-02', glass: t('custom.spec.glassAmber') },
                                        ].map((row, idx) => (
                                            <tr key={idx} style={{ borderBottom: '1px solid var(--border-light)' }}>
                                                <td style={{ padding: '10px 14px', color: 'var(--text-primary)', fontWeight: 600, whiteSpace: 'nowrap' }}>{row.vial}</td>
                                                <td style={{ padding: '10px 14px', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{row.neck}</td>
                                                <td style={{ padding: '10px 14px', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{row.cap}</td>
                                                <td style={{ padding: '10px 14px', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{row.glass}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Cap colour charts */}
                        <div style={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', padding: '28px', marginBottom: '24px' }}>
                            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 8px 0' }}>
                                {t('custom.spec.capHeading')}
                            </h3>
                            <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', lineHeight: 1.7, margin: '0 0 22px 0' }}>
                                {t('custom.spec.capBody')}
                            </p>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '26px' }}>
                                <figure style={{ margin: 0 }}>
                                    <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                                        <a href="/images/cap-chart-p01-13mm.png" target="_blank" rel="noopener noreferrer" style={{ display: 'block' }}>
                                            <img
                                                src="/images/cap-chart-p01-13mm.webp"
                                                alt="PEPMAKE P-01 13 mm cap colour chart — photographed matte, gloss, flip-off and tear-off caps"
                                                width="1000" height="1248"
                                                style={{ width: '100%', minWidth: '640px', maxWidth: '980px', height: 'auto', display: 'block', margin: '0 auto', borderRadius: '10px', border: '1px solid var(--border-color)' }}
                                            />
                                        </a>
                                    </div>
                                    <figcaption style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '10px', textAlign: 'center' }}>
                                        {t('custom.spec.cap13Caption')} · <span style={{ color: 'var(--accent-color)' }}>{t('custom.spec.zoom')}</span>
                                    </figcaption>
                                </figure>
                                <div style={{ border: '1px dashed var(--border-color)', borderRadius: '10px', padding: '22px 24px', maxWidth: '980px', margin: '0 auto', width: '100%', boxSizing: 'border-box' }}>
                                    <h4 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 8px 0' }}>
                                        {t('custom.spec.cap20Title')}
                                    </h4>
                                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0 }}>
                                        {t('custom.spec.cap20Body')}
                                    </p>
                                </div>
                            </div>
                            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.6, margin: '18px 0 0 0' }}>
                                {t('custom.spec.capNote')}
                            </p>
                        </div>

                        {/* Remaining specification cards */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
                            {[
                                { h: 'custom.spec.labelHeading', b: 'custom.spec.labelBody' },
                                { h: 'custom.spec.cartonHeading', b: 'custom.spec.cartonBody' },
                                { h: 'custom.spec.fillHeading', b: 'custom.spec.fillBody' },
                                { h: 'custom.spec.payHeading', b: 'custom.spec.payBody' },
                            ].map(card => (
                                <div key={card.h} style={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', padding: '24px' }}>
                                    <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 8px 0' }}>
                                        {t(card.h)}
                                    </h3>
                                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0 }}>
                                        {t(card.b)}
                                    </p>
                                </div>
                            ))}
                        </div>

                        <div style={{ marginTop: '28px' }}>
                            <Link to="/after-sales" style={{ color: 'var(--accent-color)', fontWeight: 700, fontSize: '0.92rem', textDecoration: 'none' }}>
                                {t('custom.spec.policyLink')}
                            </Link>
                        </div>
                    </div>
                </section>
            </div>
        </>
    );
}








