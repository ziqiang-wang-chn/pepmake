import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { useI18n } from '../i18n';
import CONTACT_CONFIG from '../config/contactConfig';
import '../styles/pages/quality.css';

export default function Quality() {
    const { t } = useI18n();
    const [batchQuery, setBatchQuery] = useState('');
    const [playingVideoId, setPlayingVideoId] = useState(null);
    const [coaList, setCoaList] = useState([]);
    const [loadingCoas, setLoadingCoas] = useState(true);
    const [selectedId, setSelectedId] = useState(null);
    const [activePdfUrl, setActivePdfUrl] = useState(null);

    // Fetch COA list from R2 bucket
    useEffect(() => {
        fetch('/api/coa-list')
            .then(res => res.json())
            .then(data => {
                if (data.success && data.coas && data.coas.length > 0) {
                    setCoaList(data.coas);
                    setSelectedId(data.coas[0].key);
                    setActivePdfUrl(data.coas[0].url);
                }
                setLoadingCoas(false);
            })
            .catch(() => setLoadingCoas(false));
    }, []);

    const handleSelectCoa = (coaItem) => {
        setSelectedId(coaItem.key);
        setActivePdfUrl(coaItem.url);
    };

    const filteredCoas = coaList.filter(c => {
        const query = batchQuery.toLowerCase().trim();
        if (!query) return true;
        return (c.name || '').toLowerCase().includes(query);
    });

    const activeCoa = coaList.find(c => c.key === selectedId);

    return (
        <>
            <Helmet>
                <title>{t('quality.title')}</title>
                <meta name="description" content={t('quality.desc')} />
            </Helmet>
            {/* 1. CERTIFIED FACTORY & LABORATORY TOUR */}
            <section className="facility-video-section" style={{ paddingTop: '80px', paddingBottom: '50px', backgroundColor: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-color)' }}>
                <div className="section-container">
                    <div style={{ textAlign: 'center', maxWidth: '780px', margin: '0 auto 36px auto' }}>
                        <span className="badge" style={{ color: 'var(--accent-color)', fontWeight: 700, letterSpacing: '0.12em', fontSize: '0.8rem' }}>FACILITY &amp; QUALITY EVIDENCE</span>
                        <h1 style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--text-primary)', margin: '8px 0 10px 0' }}>
                            {t('quality.h1')}
                        </h1>
                        <p style={{ fontSize: '0.96rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                            Take a 100% transparent look inside our automated Fmoc solid-phase synthesis line, HPLC/MS analytical release testing lab, aseptic cleanroom packaging, and cold-chain dispatch center.
                        </p>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px' }}>
                        {CONTACT_CONFIG.factoryVideos.map((video, idx) => {
                            const isPlaying = playingVideoId === video.id;
                            const youtubeThumbnail = `https://img.youtube.com/vi/${video.youtubeId}/hqdefault.jpg`;

                            return (
                                <div
                                    key={video.id}
                                    style={{
                                        borderRadius: 'var(--border-radius-md)',
                                        border: isPlaying ? '2px solid var(--accent-color)' : '1px solid var(--border-color)',
                                        backgroundColor: 'var(--bg-primary)',
                                        overflow: 'hidden',
                                        transition: 'all 0.25s ease',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        boxShadow: isPlaying ? '0 12px 28px rgba(13, 148, 136, 0.2)' : '0 4px 12px rgba(0, 0, 0, 0.05)'
                                    }}
                                >
                                    {isPlaying ? (
                                        <div style={{ position: 'relative', width: '100%', height: '360px', backgroundColor: '#000' }}>
                                            <iframe
                                                src={`https://www.youtube.com/embed/${video.youtubeId}?autoplay=1&rel=0`}
                                                title={`PEPMAKE Factory Video ${idx + 1}`}
                                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                                allowFullScreen
                                                style={{ width: '100%', height: '100%', border: 'none' }}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setPlayingVideoId(null)}
                                                style={{
                                                    position: 'absolute', top: '8px', right: '8px',
                                                    backgroundColor: 'rgba(15, 23, 42, 0.85)', color: '#fff',
                                                    border: 'none', borderRadius: '4px', padding: '4px 10px',
                                                    fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer', zIndex: 10
                                                }}
                                            >✕ Close</button>
                                        </div>
                                    ) : (
                                        <div onClick={() => setPlayingVideoId(video.id)}
                                            style={{ position: 'relative', width: '100%', height: '260px', backgroundColor: '#000', overflow: 'hidden', cursor: 'pointer' }}>
                                            <img src={youtubeThumbnail} alt={`Video ${idx + 1}`}
                                                style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.9 }} />
                                            <div style={{
                                                position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
                                                width: '60px', height: '60px', borderRadius: '50%', backgroundColor: '#FF0000',
                                                color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                boxShadow: '0 4px 20px rgba(255, 0, 0, 0.5)', fontSize: '1.5rem'
                                            }}>▶</div>
                                            <span style={{
                                                position: 'absolute', top: '10px', left: '10px',
                                                backgroundColor: 'rgba(13, 148, 136, 0.9)', color: '#fff',
                                                fontSize: '0.72rem', fontWeight: 700, padding: '3px 10px', borderRadius: '12px'
                                            }}>Video #{idx + 1}</span>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* 2. BATCH COA CERTIFICATES — Dynamic from R2 */}
            <section className="coa-showcase-section" style={{ paddingTop: '50px', paddingBottom: '60px' }}>
                <div className="section-container">

                    <div className="unified-search-wrapper">
                        <span className="unified-search-icon">🔍</span>
                        <input
                            type="text"
                            className="unified-search-input"
                            placeholder="Search COA by product name or batch number..."
                            value={batchQuery}
                            onChange={(e) => setBatchQuery(e.target.value)}
                        />
                        {batchQuery && (
                            <button type="button" className="unified-search-clear"
                                onClick={() => setBatchQuery('')} aria-label="Clear search">✕</button>
                        )}
                    </div>

                    {/* Mobile pills */}
                    <div className="coa-mobile-selector" style={{ marginBottom: '20px' }}>
                        <label style={{ marginBottom: '8px', fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)', display: 'block' }}>
                            🧪 Select Batch Certificate:
                        </label>
                        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '8px' }}>
                            {filteredCoas.map(c => (
                                <button key={c.key} type="button" onClick={() => handleSelectCoa(c)}
                                    style={{
                                        padding: '10px 16px', borderRadius: 'var(--border-radius-sm)',
                                        border: selectedId === c.key ? '1px solid var(--accent-color)' : '1px solid var(--border-color)',
                                        backgroundColor: selectedId === c.key ? 'var(--accent-color)' : 'var(--bg-secondary)',
                                        color: selectedId === c.key ? '#fff' : 'var(--text-primary)',
                                        fontWeight: 700, fontSize: '0.85rem', whiteSpace: 'nowrap', cursor: 'pointer'
                                    }}>
                                    📄 {c.name}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="coa-layout-grid">

                        {/* Left: COA list */}
                        <div className="coa-sidebar">
                            <h3 className="sidebar-group-title">📁 Batch COA Library</h3>
                            {loadingCoas ? (
                                <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                                    <p style={{ fontSize: '0.85rem' }}>Loading certificates...</p>
                                </div>
                            ) : filteredCoas.length === 0 ? (
                                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', padding: '12px' }}>
                                    {coaList.length === 0 ? 'No COA PDFs found in the bucket. Upload files to R2 coa/ to populate.' : 'No matching certificates.'}
                                </p>
                            ) : (
                                <div className="coa-menu-links">
                                    {filteredCoas.map(c => {
                                        const isActive = selectedId === c.key;
                                        const sizeMb = c.size ? (c.size / 1024 / 1024).toFixed(1) : '?';
                                        return (
                                            <button key={c.key} type="button" onClick={() => handleSelectCoa(c)}
                                                style={{
                                                    display: 'flex', flexDirection: 'column', alignItems: 'flex-start',
                                                    width: '100%', padding: '14px 16px', marginBottom: '10px',
                                                    borderRadius: '10px',
                                                    border: isActive ? '2px solid var(--accent-color)' : '1px solid var(--border-color)',
                                                    backgroundColor: isActive ? 'rgba(13,148,136,0.08)' : 'var(--bg-secondary)',
                                                    cursor: 'pointer', transition: 'all 0.2s ease', textAlign: 'left',
                                                    boxShadow: isActive ? '0 2px 12px rgba(13,148,136,0.12)' : 'none'
                                                }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', marginBottom: '6px' }}>
                                                    <span style={{ fontWeight: 700, fontSize: '0.9rem', color: isActive ? 'var(--accent-color)' : 'var(--text-primary)' }}>
                                                        📄 {c.name}
                                                    </span>
                                                    <span style={{ fontSize: '0.7rem', fontWeight: 600, padding: '2px 8px', borderRadius: '10px', backgroundColor: 'rgba(14,165,233,0.12)', color: '#0ea5e9' }}>
                                                        {sizeMb} MB
                                                    </span>
                                                </div>
                                                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                                    {c.size ? (c.size / 1024 / 1024).toFixed(1) + ' MB' : ''}
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Right: PDF Viewer — 85vh desktop, 70vh mobile */}
                        <div className="coa-pdf-viewer" style={{ flex: 1, borderRadius: 'var(--border-radius-lg)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', boxShadow: 'var(--shadow-md)', minHeight: '85vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                            {activePdfUrl ? (
                                <>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 18px', borderBottom: '1px solid var(--border-color)', backgroundColor: 'var(--bg-secondary)' }}>
                                        <div>
                                            <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                                                {activeCoa?.name || 'COA'}
                                            </h3>
                                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Batch-verified analytical certificate</span>
                                        </div>
                                        <a href={activePdfUrl} target="_blank" rel="noopener noreferrer"
                                            style={{
                                                display: 'inline-flex', alignItems: 'center', gap: '6px',
                                                padding: '8px 16px', fontSize: '0.82rem', fontWeight: 700,
                                                borderRadius: 'var(--border-radius-sm)', textDecoration: 'none',
                                                backgroundColor: 'var(--accent-color)', color: '#fff', whiteSpace: 'nowrap'
                                            }}>
                                            📥 Download PDF
                                        </a>
                                    </div>
                                    {/* Desktop: inline iframe */}
                                    <iframe src={`${activePdfUrl}#toolbar=0&navpanes=0`}
                                        className="coa-pdf-iframe"
                                        style={{ flex: 1, width: '100%', border: 'none', backgroundColor: '#f8fafc' }}
                                        title="COA PDF Viewer" />
                                    {/* Mobile: direct open button (Safari blocks iframe PDFs) */}
                                    <div className="coa-pdf-mobile-fallback" style={{ display: 'none', flex: 1, alignItems: 'center', justifyContent: 'center', padding: '40px 20px', textAlign: 'center' }}>
                                        <div>
                                            <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📄</div>
                                            <h4 style={{ color: 'var(--text-primary)', marginBottom: '8px' }}>{activeCoa?.name || 'COA'}</h4>
                                            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '20px' }}>Tap below to view the certificate</p>
                                            <a href={activePdfUrl} target="_blank" rel="noopener noreferrer"
                                                style={{
                                                    display: 'inline-flex', alignItems: 'center', gap: '8px',
                                                    padding: '14px 28px', fontSize: '0.95rem', fontWeight: 700,
                                                    borderRadius: 'var(--border-radius-sm)', textDecoration: 'none',
                                                    backgroundColor: 'var(--accent-color)', color: '#fff'
                                                }}>
                                                📋 View COA PDF
                                            </a>
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', color: 'var(--text-muted)', padding: '40px 20px' }}>
                                    <div>
                                        <span style={{ fontSize: '3rem', display: 'block', marginBottom: '16px' }}>📂</span>
                                        <h4 style={{ color: 'var(--text-primary)', marginBottom: '8px' }}>
                                            {loadingCoas ? 'Loading COA library...' : 'No COA certificates yet'}
                                        </h4>
                                        <p style={{ fontSize: '0.85rem' }}>
                                            {loadingCoas ? 'Fetching batch certificates from server...' : 'Upload COA PDFs to the R2 coa/ folder to display them here.'}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>

                    </div>
                </div>
            </section>

            {/* 3. RELEASE STANDARDS — what we test and what the numbers mean */}
            <section style={{ paddingTop: '60px', paddingBottom: '70px', backgroundColor: 'var(--bg-secondary)', borderTop: '1px solid var(--border-color)' }}>
                <div className="section-container" style={{ maxWidth: '960px' }}>
                    <div style={{ maxWidth: '760px', marginBottom: '36px' }}>
                        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent-color)', textTransform: 'uppercase', letterSpacing: '0.14em' }}>{t('quality.spec.kicker')}</span>
                        <h2 style={{ fontSize: '1.9rem', fontWeight: 800, color: 'var(--text-primary)', margin: '10px 0 12px 0', lineHeight: 1.3 }}>{t('quality.spec.heading')}</h2>
                        <p style={{ fontSize: '0.98rem', color: 'var(--text-muted)', lineHeight: 1.7, margin: 0 }}>{t('quality.spec.intro')}</p>
                    </div>

                    {/* Process control */}
                    <div style={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', padding: '28px', marginBottom: '20px' }}>
                        <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 14px 0' }}>{t('quality.spec.procHeading')}</h3>
                        <ol style={{ margin: 0, paddingLeft: '20px', color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: 1.9 }}>
                            <li>{t('quality.spec.proc1')}</li>
                            <li>{t('quality.spec.proc2')}</li>
                            <li>{t('quality.spec.proc3')}</li>
                            <li>{t('quality.spec.proc4')}</li>
                            <li>{t('quality.spec.proc5')}</li>
                        </ol>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.7, margin: '16px 0 0 0', paddingTop: '14px', borderTop: '1px solid var(--border-light)' }}>{t('quality.spec.procNote')}</p>
                    </div>

                    {/* Assay / endotoxin / heavy metals / reports */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px', marginBottom: '20px' }}>
                        {[
                            { h: 'quality.spec.assayHeading', b: 'quality.spec.assayBody' },
                            { h: 'quality.spec.endoHeading', b: 'quality.spec.endoBody' },
                            { h: 'quality.spec.hmHeading', b: 'quality.spec.hmBody' },
                            { h: 'quality.spec.reportHeading', b: 'quality.spec.reportBody' },
                        ].map(card => (
                            <div key={card.h} style={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', padding: '24px' }}>
                                <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 8px 0' }}>{t(card.h)}</h3>
                                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0 }}>{t(card.b)}</p>
                            </div>
                        ))}
                    </div>

                    {/* How to read a COA */}
                    <div style={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', padding: '28px', marginBottom: '20px' }}>
                        <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 14px 0' }}>{t('quality.spec.coaHeading')}</h3>
                        <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', lineHeight: 1.8, margin: '0 0 12px 0' }}>{t('quality.spec.coa1')}</p>
                        <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', lineHeight: 1.8, margin: '0 0 12px 0' }}>{t('quality.spec.coa2')}</p>
                        <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', lineHeight: 1.8, margin: '0 0 12px 0' }}>{t('quality.spec.coa3')}</p>
                        <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', lineHeight: 1.8, margin: 0 }}>{t('quality.spec.coa4')}</p>
                    </div>

                    {/* Reconstitution */}
                    <div style={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', padding: '28px' }}>
                        <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 8px 0' }}>{t('quality.spec.reconHeading')}</h3>
                        <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', lineHeight: 1.8, margin: 0 }}>{t('quality.spec.reconBody')}</p>
                    </div>
                </div>
            </section>

            <style>{`
                @media (max-width: 768px) {
                    .coa-pdf-viewer {
                        min-height: auto !important;
                    }
                    .coa-pdf-iframe {
                        display: none !important;
                    }
                    .coa-pdf-mobile-fallback {
                        display: flex !important;
                    }
                }
            `}</style>
        </>
    );
}
