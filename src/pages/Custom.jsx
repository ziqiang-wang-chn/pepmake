import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';

export default function Custom() {
    const [userName, setUserName] = useState('');
    const [userEmail, setUserEmail] = useState('');
    const [specifications, setSpecifications] = useState('');
    const [uploadedFile, setUploadedFile] = useState(null);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [submittedEmail, setSubmittedEmail] = useState('');

    const handleFileChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            setUploadedFile(e.target.files[0]);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        setSubmittedEmail(userEmail);
        setIsSubmitted(true);
    };

    const handleReset = () => {
        setUserName('');
        setUserEmail('');
        setSpecifications('');
        setUploadedFile(null);
        setIsSubmitted(false);
    };

    return (
        <>
            <Helmet>
                <title>Full-Spectrum Customization & OEM Services | PEPMAKE</title>
                <meta 
                    name="description" 
                    content="From sequence synthesis to OEM private labeling, custom vial cap colors, and specialized packaging. Get 24h technical assessment and 100% NDA protected quote." 
                />
            </Helmet>

            <div className="customizer-page-wrapper" style={{ backgroundColor: 'var(--bg-primary)', paddingBottom: '40px' }}>
                {/* 1. TOP HERO SECTION: Re-positioned as Full-Spectrum Custom Entry */}
                <section className="custom-hero-section" style={{ padding: '120px 0 60px 0', backgroundColor: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-light)' }}>
                    <div className="section-container">
                        <div className="custom-hero-header" style={{ textAlign: 'center', maxWidth: '840px', margin: '0 auto' }}>
                            <span className="section-tag" style={{ color: 'var(--accent-color)', fontWeight: 700, letterSpacing: '0.12em', fontSize: '0.8rem' }}>
                                PEPMAKE® ONE-STOP CUSTOMIZATION
                            </span>
                            <h1 className="custom-hero-title" style={{ fontSize: '2.6rem', fontWeight: 800, color: 'var(--text-primary)', margin: '12px 0 16px 0', lineHeight: 1.25 }}>
                                Full-Spectrum Customization &amp; OEM Services
                            </h1>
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

                                        <button 
                                            type="submit" 
                                            className="btn btn-primary"
                                            style={{ width: '100%', padding: '14px', fontSize: '1rem', fontWeight: 700, borderRadius: 'var(--border-radius-sm)' }}
                                        >
                                            🚀 Submit Request for 24h Review
                                        </button>
                                    </form>
                                ) : (
                                    <div style={{ textAlign: 'center', padding: '40px 10px' }}>
                                        <div style={{ fontSize: '3rem', color: 'var(--accent-color)', marginBottom: '12px' }}>✓</div>
                                        <h3 style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
                                            Custom Inquiry Received
                                        </h3>
                                        <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginBottom: '24px', lineHeight: 1.6 }}>
                                            Thank you, <strong style={{ color: 'var(--text-primary)' }}>{userName}</strong>. Our synthesis lab director has received your specifications and will reply to <strong style={{ color: 'var(--text-primary)' }}>{submittedEmail}</strong> within 24 hours.
                                        </p>
                                        <button type="button" className="btn btn-secondary" onClick={handleReset}>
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
                                            href="https://wa.me/8613800000000?text=Hi%20PEPMAKE%2C%20I%20have%20a%20custom%20synthesis%2FOEM%20inquiry."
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
                                            href="https://t.me/pepmake_support"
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
                                        Direct Email Inquiry: <a href="mailto:custom@pepmake.com" style={{ color: 'var(--accent-color)', fontWeight: 600 }}>custom@pepmake.com</a>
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
            </div>
        </>
    );
}
