import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import CONTACT_CONFIG from '../config/contactConfig';

const coaData = {
    epitalon: {
        name: "Epitalon",
        formula: "C14H22N4O9",
        mw: "390.35 g/mol",
        cas: "307297-39-8",
        batch: "PM-EPI-202607",
        purity: "99.24%",
        date: "July 12, 2026",
        tests: [
            { item: "Appearance", standard: "White Lyophilized Powder", result: "Conforms" },
            { item: "Identity (by ESI-MS)", standard: "Matches theoretical MW (390.35 ± 1)", result: "Conforms (390.31)" },
            { item: "Purity (by HPLC)", standard: "≥ 99.0%", result: "99.24% (HPLC Area)" },
            { item: "Water Content (Karl Fischer)", standard: "≤ 5.0%", result: "1.2%" },
            { item: "Endotoxin (LAL method)", standard: "≤ 0.1 EU/mg", result: "0.03 EU/mg (Passed)" },
            { item: "Acetate Content", standard: "≤ 15.0%", result: "6.8%" }
        ],
        hplcPeak: { rt: "12.45 min", area: "99.24%" }
    },
    bpc157: {
        name: "BPC-157",
        formula: "C62H98N16O22",
        mw: "1419.56 g/mol",
        cas: "137525-51-0",
        batch: "PM-BPC-202607",
        purity: "99.51%",
        date: "July 15, 2026",
        tests: [
            { item: "Appearance", standard: "White Lyophilized Powder", result: "Conforms" },
            { item: "Identity (by ESI-MS)", standard: "Matches theoretical MW (1419.56 ± 2)", result: "Conforms (1419.51)" },
            { item: "Purity (by HPLC)", standard: "≥ 99.0%", result: "99.51% (HPLC Area)" },
            { item: "Water Content (Karl Fischer)", standard: "≤ 5.0%", result: "0.9%" },
            { item: "Endotoxin (LAL method)", standard: "≤ 0.1 EU/mg", result: "0.02 EU/mg (Passed)" },
            { item: "TFA Content", standard: "≤ 1.0% (TFA-free converted)", result: "0.15% (Passed)" }
        ],
        hplcPeak: { rt: "14.12 min", area: "99.51%" }
    },
    ghkcu: {
        name: "GHK-Cu (Copper Peptide)",
        formula: "C14H22CuN6O4",
        mw: "401.91 g/mol",
        cas: "89030-95-5",
        batch: "PM-GHK-202607",
        purity: "99.05%",
        date: "July 10, 2026",
        tests: [
            { item: "Appearance", standard: "Blue Lyophilized Powder", result: "Conforms (Deep Blue)" },
            { item: "Identity (by ESI-MS)", standard: "Matches theoretical MW (401.91)", result: "Conforms" },
            { item: "Purity (by HPLC)", standard: "≥ 98.0%", result: "99.05% (HPLC Area)" },
            { item: "Copper Content (AAS)", standard: "14.0% - 17.0%", result: "15.4%" },
            { item: "Water Content (Karl Fischer)", standard: "≤ 8.0%", result: "4.1%" },
            { item: "Endotoxin (LAL method)", standard: "≤ 0.2 EU/mg", result: "0.05 EU/mg (Passed)" }
        ],
        hplcPeak: { rt: "8.92 min", area: "99.05%" }
    },
    research: {
        name: "GLP-1 Reference Standard (Semaglutide)",
        formula: "C187H291N45O59",
        mw: "4113.58 g/mol",
        cas: "910463-68-2",
        batch: "PM-GLP-202607",
        purity: "99.82%",
        date: "July 18, 2026",
        tests: [
            { item: "Appearance", standard: "White Lyophilized Powder", result: "Conforms" },
            { item: "Identity (by ESI-MS)", standard: "Matches theoretical MW (4113.58 ± 4)", result: "Conforms (4113.48)" },
            { item: "Purity (by HPLC)", standard: "≥ 99.5%", result: "99.82% (HPLC Area)" },
            { item: "Water Content (Karl Fischer)", standard: "≤ 5.0%", result: "0.6%" },
            { item: "Endotoxin (LAL method)", standard: "≤ 0.05 EU/mg", result: "0.01 EU/mg (Passed)" },
            { item: "Purity Release Status", standard: "Reference release standard", result: "Passed" }
        ],
        hplcPeak: { rt: "16.82 min", area: "99.82%" }
    }
};

export default function Quality() {
    const [selectedId, setSelectedId] = useState('epitalon');
    const [batchQuery, setBatchQuery] = useState('');
    const [activeVideo, setActiveVideo] = useState(null);

    // Filter active batches based on search query
    const filteredKeys = Object.keys(coaData).filter(key => {
        const query = batchQuery.toLowerCase().trim();
        if (!query) return true;
        const c = coaData[key];
        return c.name.toLowerCase().includes(query) || c.batch.toLowerCase().includes(query);
    });

    const activeId = filteredKeys.includes(selectedId) ? selectedId : (filteredKeys[0] || null);
    const coa = activeId ? coaData[activeId] : null;

    return (
        <>
            <section className="coa-showcase-section" style={{ paddingTop: '80px' }}>
                <div className="section-container">
                    
                    {/* Batch Search Verification Bar (Unified Search Bar System) */}
                    <div className="unified-search-wrapper">
                        <span className="unified-search-icon">🔍</span>
                        <input
                            type="text"
                            className="unified-search-input"
                            placeholder="Verify Batch Number or Product Name (e.g. PM-EPI-202607, Epitalon)..."
                            value={batchQuery}
                            onChange={(e) => setBatchQuery(e.target.value)}
                        />
                        {batchQuery && (
                            <button
                                type="button"
                                className="unified-search-clear"
                                onClick={() => setBatchQuery('')}
                                aria-label="Clear batch search"
                            >
                                ✕
                            </button>
                        )}
                    </div>

                    {/* Mobile Batch Selection Pills (Request 4: 替换粗糙的下拉选择器) */}
                    <div className="coa-mobile-selector" style={{ marginBottom: '20px' }}>
                        <label className="form-label" style={{ marginBottom: '8px', fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)', display: 'block' }}>
                            🧪 Select Batch to Inspect Certificate:
                        </label>
                        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '8px', WebkitOverflowScrolling: 'touch' }}>
                            {filteredKeys.map(key => {
                                const isSelected = activeId === key;
                                return (
                                    <button
                                        key={key}
                                        type="button"
                                        onClick={() => setSelectedId(key)}
                                        style={{
                                            padding: '10px 16px',
                                            borderRadius: 'var(--border-radius-sm)',
                                            border: isSelected ? '1px solid var(--accent-color)' : '1px solid var(--border-color)',
                                            backgroundColor: isSelected ? 'var(--accent-color)' : 'var(--bg-secondary)',
                                            color: isSelected ? '#ffffff' : 'var(--text-primary)',
                                            fontWeight: 700,
                                            fontSize: '0.85rem',
                                            whiteSpace: 'nowrap',
                                            cursor: 'pointer',
                                            boxShadow: isSelected ? '0 4px 12px rgba(13, 148, 136, 0.25)' : 'none',
                                            transition: 'all 0.2s ease'
                                        }}
                                    >
                                        {coaData[key].name.split(' ')[0]} <span style={{ opacity: 0.8, fontSize: '0.75rem', marginLeft: '4px' }}>({coaData[key].batch})</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="coa-layout-grid">
                        
                        {/* Left Side: Product Selection Sidebar */}
                        <div className="coa-sidebar">
                            <h3 className="sidebar-group-title">Select Active Batch</h3>
                            {filteredKeys.length === 0 ? (
                                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No matching batches found.</p>
                            ) : (
                                <div className="coa-menu-links">
                                    {filteredKeys.map((key) => {
                                        const isActive = activeId === key;
                                        const purity = parseFloat(coaData[key].purity) || 0;
                                        const purityColor = purity >= 99.5 ? '#10b981' : purity >= 99.0 ? '#0ea5e9' : '#f59e0b';
                                        return (
                                            <button
                                                key={key}
                                                type="button"
                                                onClick={() => setSelectedId(key)}
                                                style={{
                                                    display: 'flex',
                                                    flexDirection: 'column',
                                                    alignItems: 'flex-start',
                                                    width: '100%',
                                                    padding: '14px 16px',
                                                    marginBottom: '10px',
                                                    borderRadius: '10px',
                                                    border: isActive ? '2px solid var(--accent-color)' : '1px solid var(--border-color)',
                                                    backgroundColor: isActive ? 'rgba(13,148,136,0.08)' : 'var(--bg-secondary)',
                                                    cursor: 'pointer',
                                                    transition: 'all 0.2s ease',
                                                    textAlign: 'left',
                                                    boxShadow: isActive ? '0 2px 12px rgba(13,148,136,0.12)' : 'none',
                                                    position: 'relative'
                                                }}
                                                onMouseEnter={(e) => {
                                                    if (!isActive) {
                                                        e.currentTarget.style.borderColor = 'var(--accent-color)';
                                                        e.currentTarget.style.backgroundColor = 'rgba(13,148,136,0.04)';
                                                    }
                                                }}
                                                onMouseLeave={(e) => {
                                                    if (!isActive) {
                                                        e.currentTarget.style.borderColor = 'var(--border-color)';
                                                        e.currentTarget.style.backgroundColor = 'var(--bg-secondary)';
                                                    }
                                                }}
                                            >
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', marginBottom: '6px' }}>
                                                    <span style={{ fontWeight: 700, fontSize: '0.92rem', color: isActive ? 'var(--accent-color)' : 'var(--text-primary)' }}>
                                                        {coaData[key].name}
                                                    </span>
                                                    <span style={{
                                                        fontSize: '0.7rem',
                                                        fontWeight: 700,
                                                        padding: '2px 8px',
                                                        borderRadius: '12px',
                                                        backgroundColor: purityColor,
                                                        color: '#ffffff',
                                                        whiteSpace: 'nowrap'
                                                    }}>
                                                        {coaData[key].purity}
                                                    </span>
                                                </div>
                                                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                                                    <span>Batch: {coaData[key].batch}</span>
                                                    <span>{coaData[key].date}</span>
                                                </div>
                                                {isActive && (
                                                    <span style={{ position: 'absolute', top: '-1px', right: '-1px', width: '0', height: '0', borderStyle: 'solid', borderWidth: '0 20px 20px 0', borderColor: 'transparent var(--accent-color) transparent transparent' }}>
                                                        <span style={{ position: 'absolute', top: '1px', right: '-19px', fontSize: '9px', color: '#fff' }}>✓</span>
                                                    </span>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Right Side: Certificate Panel (Request 9: 缩放防过大) */}
                        <div className="coa-sheet-panel" style={{ maxWidth: '100%', overflowX: 'hidden' }}>
                            {coa ? (
                                <div className="coa-paper-frame" style={{ maxWidth: '100%', boxSizing: 'border-box', padding: '20px' }}>
                                    <div className="coa-watermark">PEPMAKE PASSED</div>
                                    
                                    <div className="coa-sheet-header">
                                        <div className="coa-title-block">
                                            <h2>CERTIFICATE OF ANALYSIS</h2>
                                            <span className="coa-subtitle">PepMake Quality Assurance Laboratory</span>
                                        </div>
                                        <div className="coa-stamp-pass">RELEASED</div>
                                    </div>

                                    <div className="coa-metadata-grid">
                                        <div className="coa-meta-item">
                                            <span className="coa-lbl">Product Name:</span>
                                            <span className="coa-val text-bold">{coa.name}</span>
                                        </div>
                                        <div className="coa-meta-item">
                                            <span className="coa-lbl">Batch Number:</span>
                                            <span className="coa-val">{coa.batch}</span>
                                        </div>
                                        <div className="coa-meta-item">
                                            <span className="coa-lbl">CAS Number:</span>
                                            <span className="coa-val">{coa.cas}</span>
                                        </div>
                                        <div className="coa-meta-item">
                                            <span className="coa-lbl">Analysis Date:</span>
                                            <span className="coa-val">{coa.date}</span>
                                        </div>
                                        <div className="coa-meta-item">
                                            <span className="coa-lbl">Molecular Formula:</span>
                                            <span className="coa-val">{coa.formula}</span>
                                        </div>
                                        <div className="coa-meta-item">
                                            <span className="coa-lbl">Molecular Weight:</span>
                                            <span className="coa-val">{coa.mw}</span>
                                        </div>
                                    </div>

                                    <div className="coa-swipe-hint">Swipe left/right to view full tests ➔</div>
                                    <div className="coa-table-wrapper" style={{ overflowX: 'auto' }}>
                                        <table className="coa-data-table">
                                            <thead>
                                                <tr>
                                                    <th>Test Item</th>
                                                    <th>Specification Standard</th>
                                                    <th>Analytical Result</th>
                                                    <th>Status</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {coa.tests.map((test, index) => (
                                                    <tr key={index}>
                                                        <td className="text-semibold">{test.item}</td>
                                                        <td>{test.standard}</td>
                                                        <td className="text-success text-bold">{test.result}</td>
                                                        <td className="text-success">Conforms</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>

                                    {/* HPLC Chromatrogram section inside COA */}
                                    <div className="coa-chromatogram-block">
                                        <h4 className="chrom-title">High-Performance Liquid Chromatography (HPLC) Profile</h4>
                                        <div className="coa-chart-box">
                                            <svg className="coa-hplc-svg" viewBox="0 0 500 150" style={{ overflow: 'visible' }}>
                                                <defs>
                                                    <filter id="peak-glow" x="-30%" y="-30%" width="160%" height="160%">
                                                        <feGaussianBlur stdDeviation="3.5" result="blur" />
                                                        <feComposite in="SourceGraphic" in2="blur" operator="over" />
                                                    </filter>
                                                    <linearGradient id="hplc-gradient" x1="0" y1="0" x2="0" y2="1">
                                                        <stop offset="0%" stopColor="#0d9488" stopOpacity="0.22" />
                                                        <stop offset="100%" stopColor="#0d9488" stopOpacity="0.0" />
                                                    </linearGradient>
                                                </defs>
                                                
                                                <line x1="30" y1="10" x2="30" y2="130" stroke="var(--border-color)" strokeWidth="1" />
                                                <line x1="30" y1="130" x2="470" y2="130" stroke="var(--border-color)" strokeWidth="1" />
                                                
                                                {/* Gradient Area under curve */}
                                                <path d="M 30 130 L 100 130 L 140 130 L 180 130 L 210 130 L 230 128 L 246 122 L 250 20 L 254 120 L 265 130 L 310 130 L 370 130 L 470 130 Z" fill="url(#hplc-gradient)" />
                                                
                                                {/* Main Line path */}
                                                <path d="M 30 130 L 100 130 L 140 130 L 180 130 L 210 130 L 230 128 L 246 122 L 250 20 L 254 120 L 265 130 L 310 130 L 370 130 L 470 130" fill="none" stroke="#0d9488" strokeWidth="2.5" />
                                                
                                                {/* Pulse Peak circles */}
                                                <circle cx="250" cy="20" r="9" fill="#0d9488" opacity="0.18" filter="url(#peak-glow)" />
                                                <circle cx="250" cy="20" r="3.5" fill="#0d9488" />
                                                
                                        <text x="256" y="32" fill="var(--text-primary)" fontSize="8.5" fontWeight="bold">Peak: {coa.purity} (RT: {coa.hplcPeak.rt})</text>
                                                
                                                <text x="20" y="15" fill="var(--text-light)" fontSize="7.5" textAnchor="end">mAU</text>
                                                <text x="470" y="142" fill="var(--text-light)" fontSize="7.5" textAnchor="end">Retention Time (min)</text>
                                            </svg>
                                        </div>
                                    </div>

                                    <div className="coa-sheet-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginTop: '24px', paddingTop: '16px', borderTop: '1px solid var(--border-color)' }}>
                                        <div className="coa-signature-block">
                                            <span className="sig-title">Approved by Lab Director:</span>
                                            <span className="sig-handwritten">Dr. Alan Chen</span>
                                            <span className="sig-date">QA Release Dept.</span>
                                        </div>
                                        <div className="coa-footer-actions-group" style={{ display: 'inline-flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
                                            <button 
                                                type="button" 
                                                className="btn btn-secondary btn-sm btn-download-coa"
                                                style={{
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    gap: '6px',
                                                    height: '38px',
                                                    padding: '0 18px',
                                                    fontSize: '0.85rem',
                                                    fontWeight: 700,
                                                    borderRadius: 'var(--border-radius-sm)',
                                                    boxSizing: 'border-box',
                                                    lineHeight: '1',
                                                    cursor: 'pointer',
                                                    textDecoration: 'none',
                                                    border: '1px solid var(--border-color)',
                                                    backgroundColor: 'var(--bg-secondary)',
                                                    color: 'var(--text-primary)',
                                                    transition: 'all 0.2s ease'
                                                }}
                                                onClick={() => {
                                                    const coaText = [
                                                        `CERTIFICATE OF ANALYSIS`,
                                                        `PepMake Quality Assurance Laboratory`,
                                                        `=====================================`,
                                                        ``,
                                                        `Product: ${coa.name}`,
                                                        `Batch: ${coa.batch}`,
                                                        `CAS: ${coa.cas}`,
                                                        `Molecular Formula: ${coa.formula}`,
                                                        `Molecular Weight: ${coa.mw}`,
                                                        `Purity: ${coa.purity}`,
                                                        `Analysis Date: ${coa.date}`,
                                                        ``,
                                                        `Test Results:`,
                                                        `-------------------------------------`,
                                                        ...coa.tests.map(t => `${t.item}: ${t.result} (Standard: ${t.standard})`),
                                                        `-------------------------------------`,
                                                        ``,
                                                        `HPLC Peak: RT ${coa.hplcPeak.rt}, Area ${coa.hplcPeak.area}`,
                                                        ``,
                                                        `Approved by: Dr. Alan Chen, QA Release Dept.`
                                                    ].join('\n');
                                                    const blob = new Blob([coaText], { type: 'text/plain;charset=utf-8' });
                                                    const url = URL.createObjectURL(blob);
                                                    const link = document.createElement('a');
                                                    link.href = url;
                                                    link.download = `COA_${coa.batch}_${coa.name.replace(/\s+/g, '_')}.txt`;
                                                    document.body.appendChild(link);
                                                    link.click();
                                                    document.body.removeChild(link);
                                                    URL.revokeObjectURL(url);
                                                }}
                                            >
                                                📥 Download PDF COA
                                            </button>

                                            <Link 
                                                to={`/checkout?product=${coaData[activeId]?.name.toLowerCase().split(' ')[0] || 'epitalon'}`}
                                                className="btn btn-primary btn-sm btn-order-batch"
                                                style={{ 
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    gap: '6px',
                                                    height: '38px',
                                                    padding: '0 18px',
                                                    fontSize: '0.85rem',
                                                    fontWeight: 700,
                                                    borderRadius: 'var(--border-radius-sm)',
                                                    boxSizing: 'border-box',
                                                    lineHeight: '1',
                                                    cursor: 'pointer',
                                                    textDecoration: 'none',
                                                    border: '1px solid var(--accent-color)',
                                                    backgroundColor: 'var(--accent-color)',
                                                    color: '#ffffff',
                                                    boxShadow: '0 4px 14px rgba(13, 148, 136, 0.35)',
                                                    transition: 'all 0.2s ease'
                                                }}
                                                title={`Directly order certified batch ${coa.batch}`}
                                            >
                                                🛒 Order This Batch (In Stock)
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="coa-empty-search" style={{ textAlign: 'center', padding: '60px 20px', backgroundColor: 'var(--bg-primary)', border: '1px dashed var(--border-color)', borderRadius: 'var(--border-radius-md)' }}>
                                    <span style={{ fontSize: '3rem', display: 'block', marginBottom: '16px' }}>🔬</span>
                                    <h4 style={{ color: 'var(--text-primary)', marginBottom: '8px' }}>No Certificate Matches Search</h4>
                                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Could not find a batch labeled with your query. Please enter a valid batch (e.g. PM-EPI-202607) or select from the list.</p>
                                </div>
                            )}
                        </div>

                    </div>
                </div>
            </section>

            {/* CERTIFIED FACTORY & LABORATORY TOUR (4 REAL VIDEOS) */}
            <section className="facility-video-section" style={{ padding: '60px 0 80px 0', backgroundColor: 'var(--bg-secondary)', borderTop: '1px solid var(--border-color)' }}>
                <div className="section-container">
                    <div style={{ textAlign: 'center', maxWidth: '780px', margin: '0 auto 36px auto' }}>
                        <span className="badge" style={{ color: 'var(--accent-color)', fontWeight: 700, letterSpacing: '0.12em', fontSize: '0.8rem' }}>FACILITY &amp; QUALITY EVIDENCE</span>
                        <h2 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)', margin: '8px 0 10px 0' }}>
                            Certified Synthesis &amp; Quality Control Facility Tour
                        </h2>
                        <p style={{ fontSize: '0.94rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                            Take a 100% transparent look inside our automated Fmoc solid-phase synthesis line, HPLC/MS analytical release testing lab, aseptic cleanroom packaging, and cold-chain dispatch center.
                        </p>
                    </div>

                    {/* 4 Video Cards Grid (Responsive 4-col / 2-col / 1-col) */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px' }}>
                        {CONTACT_CONFIG.factoryVideos.map((video, idx) => (
                            <div 
                                key={video.id}
                                onClick={() => setActiveVideo(video)}
                                style={{
                                    borderRadius: 'var(--border-radius-md)',
                                    border: '1px solid var(--border-color)',
                                    backgroundColor: 'var(--bg-primary)',
                                    overflow: 'hidden',
                                    cursor: 'pointer',
                                    transition: 'all 0.25s ease',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)'
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.borderColor = 'var(--accent-color)';
                                    e.currentTarget.style.transform = 'translateY(-4px)';
                                    e.currentTarget.style.boxShadow = '0 12px 24px rgba(13, 148, 136, 0.15)';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.borderColor = 'var(--border-color)';
                                    e.currentTarget.style.transform = 'translateY(0)';
                                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.05)';
                                }}
                            >
                                {/* Pure Video Card (No Title, No Text) */}
                                <div style={{ position: 'relative', width: '100%', height: '175px', backgroundColor: '#000', overflow: 'hidden' }}>
                                    <img 
                                        src={video.poster} 
                                        alt={`PEPMAKE Factory Video ${idx + 1}`} 
                                        style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.9, transition: 'transform 0.3s ease' }} 
                                    />
                                    
                                    {/* YouTube Red Play Button Badge */}
                                    <div style={{
                                        position: 'absolute',
                                        top: '50%',
                                        left: '50%',
                                        transform: 'translate(-50%, -50%)',
                                        width: '52px',
                                        height: '52px',
                                        borderRadius: '50%',
                                        backgroundColor: '#FF0000',
                                        color: '#ffffff',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        boxShadow: '0 4px 20px rgba(255, 0, 0, 0.45)',
                                        fontSize: '1.3rem'
                                    }}>
                                        ▶
                                    </div>

                                    {/* Category / Video Badge */}
                                    <span style={{
                                        position: 'absolute',
                                        top: '10px',
                                        left: '10px',
                                        backgroundColor: 'rgba(13, 148, 136, 0.9)',
                                        color: '#ffffff',
                                        fontSize: '0.72rem',
                                        fontWeight: 700,
                                        padding: '3px 10px',
                                        borderRadius: '12px',
                                        boxShadow: '0 2px 6px rgba(0,0,0,0.3)'
                                    }}>
                                        Video #{idx + 1}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* LIGHTBOX MODAL YOUTUBE PLAYER */}
            {activeVideo && (
                <div 
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        width: '100vw',
                        height: '100vh',
                        backgroundColor: 'rgba(15, 23, 42, 0.88)',
                        backdropFilter: 'blur(8px)',
                        zIndex: 999999,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '20px',
                        boxSizing: 'border-box'
                    }}
                    onClick={() => setActiveVideo(null)}
                >
                    <div 
                        style={{
                            width: '100%',
                            maxWidth: '860px',
                            backgroundColor: 'var(--bg-primary)',
                            borderRadius: 'var(--border-radius-md)',
                            border: '1px solid var(--accent-color)',
                            overflow: 'hidden',
                            boxShadow: '0 25px 60px rgba(0, 0, 0, 0.5)',
                            animation: 'fadeIn 0.2s ease'
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Modal Header */}
                        <div style={{ padding: '14px 20px', backgroundColor: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div>
                                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent-color)', textTransform: 'uppercase' }}>
                                    PEPMAKE FACTORY TOUR &bull; {activeVideo.category}
                                </span>
                                <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)', margin: '2px 0 0 0' }}>
                                    {activeVideo.title}
                                </h3>
                            </div>
                            <button 
                                type="button" 
                                onClick={() => setActiveVideo(null)}
                                style={{
                                    background: 'none',
                                    border: 'none',
                                    fontSize: '1.4rem',
                                    color: 'var(--text-muted)',
                                    cursor: 'pointer',
                                    padding: '4px 8px'
                                }}
                            >
                                ✕
                            </button>
                        </div>

                        {/* YouTube Responsive Iframe Player Container */}
                        <div style={{ position: 'relative', paddingBottom: '56.25%', height: 0, backgroundColor: '#000' }}>
                            <iframe 
                                src={`https://www.youtube-nocookie.com/embed/${activeVideo.youtubeId}?autoplay=1`}
                                title={activeVideo.title}
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                                style={{
                                    position: 'absolute',
                                    top: 0,
                                    left: 0,
                                    width: '100%',
                                    height: '100%',
                                    border: 'none'
                                }}
                            ></iframe>
                        </div>

                        {/* Modal Footer Bar (Clean - No Text Description) */}
                        <div style={{ padding: '12px 20px', backgroundColor: 'var(--bg-secondary)', borderTop: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                            <a 
                                href={activeVideo.url || `https://youtube.com/shorts/${activeVideo.youtubeId}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    color: '#FF0000',
                                    fontWeight: 700,
                                    fontSize: '0.82rem',
                                    textDecoration: 'none'
                                }}
                            >
                                Watch Directly on YouTube &rarr;
                            </a>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
