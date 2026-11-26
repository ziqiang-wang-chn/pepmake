import ProductionProcess from '../components/ProductionProcess';
import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useI18n } from '../i18n';
import CONTACT_CONFIG from '../config/contactConfig';
import '../styles/pages/quality.css';

export default function Quality() {
    const { t } = useI18n();
    const { hash } = useLocation();

    useEffect(() => {
        if (!hash) return;
        const frame = requestAnimationFrame(() => {
            document.getElementById(hash.slice(1))?.scrollIntoView();
        });
        return () => cancelAnimationFrame(frame);
    }, [hash]);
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
            <section className="page-hero">
                <div className="section-container">
                    <span className="page-eyebrow">
                        <span className="eyebrow-num">01</span>
                        Facility &amp; Quality Evidence
                    </span>
                    <h1 className="page-title">{t('quality.h1')}</h1>
                    <p className="page-subtitle">
                        Take a 100% transparent look inside our automated Fmoc solid-phase synthesis line, HPLC/MS analytical release testing lab, aseptic cleanroom packaging, and cold-chain dispatch center.
                    </p>
                </div>
            </section>

            <ProductionProcess />

            {/* 1b. FACILITY & LABORATORY VIDEO TOUR */}
            <section className="section-y facility-videos-section">
                <div className="section-container">
                    <div className="video-grid">
                        {CONTACT_CONFIG.factoryVideos.map((video, idx) => {
                            const isPlaying = playingVideoId === video.id;
                            const youtubeThumbnail = video.poster;

                            return (
                                <div key={video.id} className="card video-card">
                                    {isPlaying ? (
                                        <div className="video-frame">
                                            <iframe
                                                className="video-embed"
                                                src={'https://www.youtube.com/embed/' + video.youtubeId + '?autoplay=1&rel=0'}
                                                title={'PEPMAKE Factory Video ' + (idx + 1)}
                                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                                allowFullScreen
                                            />
                                            <button type="button" className="video-close" onClick={() => setPlayingVideoId(null)}>
                                                Close
                                            </button>
                                        </div>
                                    ) : (
                                        <button
                                            type="button"
                                            className="video-cover"
                                            onClick={() => setPlayingVideoId(video.id)}
                                            aria-label={'Play PEPMAKE factory video ' + (idx + 1)}
                                        >
                                            <img src={youtubeThumbnail} alt={'Video ' + (idx + 1)} />
                                            <span className="video-play" aria-hidden="true">&#9654;</span>
                                            <span className="video-num">Video #{idx + 1}</span>
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* 2. BATCH COA CERTIFICATES - Dynamic from R2 */}
            <section id="batch-certificates" className="coa-showcase-section section-y">
                <div className="section-container">

                    <div className="unified-search-wrapper">
                        <input
                            type="text"
                            className="unified-search-input"
                            placeholder="Search certificate titles…"
                            aria-label="Search certificate titles"
                            value={batchQuery}
                            onChange={(e) => setBatchQuery(e.target.value)}
                        />
                        {batchQuery && (
                            <button type="button" className="unified-search-clear"
                                onClick={() => setBatchQuery('')} aria-label="Clear search">&#10005;</button>
                        )}
                    </div>

                    {/* Mobile pills */}
                    <div className="coa-mobile-selector">
                        <span className="coa-selector-label">Select batch certificate</span>
                        <div className="coa-pill-row">
                            {filteredCoas.map(c => (
                                <button key={c.key} type="button" onClick={() => handleSelectCoa(c)}
                                    className={selectedId === c.key ? 'pill is-active coa-pill' : 'pill coa-pill'}>
                                    {c.name}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="coa-layout-grid">

                        {/* Left: COA list */}
                        <div className="coa-sidebar">
                            <h3 className="sidebar-group-title">Batch COA Library</h3>
                            {loadingCoas ? (
                                <p className="coa-sidebar-note">Loading certificates...</p>
                            ) : filteredCoas.length === 0 ? (
                                <p className="coa-sidebar-note">
                                    {coaList.length === 0 ? 'No certificates are currently published. Contact QA for your lot report.' : 'No matching certificates. Contact QA if you need a specific lot report.'}
                                </p>
                            ) : (
                                <div className="coa-menu-links">
                                    {filteredCoas.map(c => {
                                        const isActive = selectedId === c.key;
                                        const sizeMb = c.size ? (c.size / 1024 / 1024).toFixed(1) : '?';
                                        return (
                                            <button key={c.key} type="button" onClick={() => handleSelectCoa(c)}
                                                className={isActive ? 'coa-item is-active' : 'coa-item'}
                                                aria-current={isActive ? 'true' : undefined}>
                                                <span className="coa-item-name">{c.name}</span>
                                                <span className="coa-item-size">{sizeMb} MB</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Right: PDF Viewer - 85vh desktop, stacked on mobile */}
                        <div className="coa-pdf-viewer">
                            {activePdfUrl ? (
                                <>
                                    <div className="coa-viewer-head">
                                        <div>
                                            <h3 className="coa-viewer-title">{activeCoa?.name || 'COA'}</h3>
                                            <span className="coa-viewer-sub">Batch-verified analytical certificate</span>
                                        </div>
                                        <a href={activePdfUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm">
                                            Download PDF
                                        </a>
                                    </div>
                                    {/* Desktop: inline iframe */}
                                    <iframe src={activePdfUrl + '#toolbar=0&navpanes=0'}
                                        className="coa-pdf-iframe"
                                        title="COA PDF Viewer" />
                                    {/* Mobile: direct open button (Safari blocks iframe PDFs) */}
                                    <div className="coa-pdf-mobile-fallback">
                                        <div>
                                            <h4 className="coa-empty-title">{activeCoa?.name || 'COA'}</h4>
                                            <p className="coa-empty-text">Tap below to view the certificate</p>
                                            <a href={activePdfUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                                                View COA PDF
                                            </a>
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <div className="coa-empty">
                                    <div>
                                        <h4 className="coa-empty-title">
                                            {loadingCoas ? 'Loading COA library...' : 'No COA certificates yet'}
                                        </h4>
                                        <p className="coa-empty-text">
                                            {loadingCoas ? 'Fetching batch certificates…' : 'Contact QA for documentation for your exact lot.'}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>

                    </div>
                </div>
            </section>

            {/* 3. RELEASE STANDARDS - what we test and what the numbers mean */}
            <section className="section-y">
                <div className="section-container spec-container">
                    <div className="section-head is-left">
                        <span className="section-tag">{t('quality.spec.kicker')}</span>
                        <h2 className="section-title">{t('quality.spec.heading')}</h2>
                        <p className="section-desc">{t('quality.spec.intro')}</p>
                    </div>

                    {/* Process control */}
                    <div className="card is-static spec-card">
                        <h3 className="spec-card-title">{t('quality.spec.procHeading')}</h3>
                        <ol className="spec-list">
                            <li>{t('quality.spec.proc1')}</li>
                            <li>{t('quality.spec.proc2')}</li>
                            <li>{t('quality.spec.proc3')}</li>
                            <li>{t('quality.spec.proc4')}</li>
                            <li>{t('quality.spec.proc5')}</li>
                        </ol>
                        <p className="spec-note">{t('quality.spec.procNote')}</p>
                    </div>

                    {/* Assay / endotoxin / heavy metals / reports */}
                    <div className="spec-grid">
                        {[
                            { h: 'quality.spec.assayHeading', b: 'quality.spec.assayBody' },
                            { h: 'quality.spec.endoHeading', b: 'quality.spec.endoBody' },
                            { h: 'quality.spec.hmHeading', b: 'quality.spec.hmBody' },
                            { h: 'quality.spec.reportHeading', b: 'quality.spec.reportBody' },
                        ].map(card => (
                            <div key={card.h} className="card is-static spec-card">
                                <h3 className="spec-card-title">{t(card.h)}</h3>
                                <p className="spec-card-body">{t(card.b)}</p>
                            </div>
                        ))}
                    </div>

                    {/* How to read a COA */}
                    <div className="card is-static spec-card">
                        <h3 className="spec-card-title">{t('quality.spec.coaHeading')}</h3>
                        <div className="prose spec-prose">
                            <p>{t('quality.spec.coa1')}</p>
                            <p>{t('quality.spec.coa2')}</p>
                            <p>{t('quality.spec.coa3')}</p>
                            <p>{t('quality.spec.coa4')}</p>
                        </div>
                    </div>

                    {/* Reconstitution */}
                    <div className="card is-static spec-card">
                        <h3 className="spec-card-title">{t('quality.spec.reconHeading')}</h3>
                        <p className="spec-card-body">{t('quality.spec.reconBody')}</p>
                    </div>
                </div>
            </section>
        </>
    );
}
