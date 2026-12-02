import ProductionProcess from '../components/ProductionProcess';
import React, { useState, useEffect, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useI18n } from '../i18n';
import CONTACT_CONFIG from '../config/contactConfig';
import coaManifest from '../../content/coa-manifest.json' with { type: 'json' };
import labManifest from '../../content/coa-lab-reports.json' with { type: 'json' };
import '../styles/pages/quality.css';

const normalizeQuery = (value) => String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const CATEGORY_LABELS = {
    'glp-1-agonists': 'GLP-1 Agonists',
    'recovery-peptides': 'Recovery Peptides',
    'copper-peptides': 'Copper Peptides',
    'growth-hormone': 'Growth Hormone',
    mitochondrial: 'Mitochondrial',
    'anti-aging': 'Anti-Aging',
    melanocortin: 'Melanocortin',
    neuropeptide: 'Neuropeptide',
    antimicrobial: 'Antimicrobial',
    antioxidant: 'Antioxidant',
    nootropic: 'Nootropic',
    metabolic: 'Metabolic',
    'longevity-research': 'Longevity Research',
    hormone: 'Hormone',
    cosmetic: 'Cosmetic',
    blends: 'Blends',
    supplies: 'Lab Supplies',
};

const titleCase = (slug) => CATEGORY_LABELS[slug] || String(slug || 'Other')
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

export default function Quality() {
    const { t } = useI18n();
    const { hash } = useLocation();

    useEffect(() => {
        if (!hash) return;
        const timer = setTimeout(() => {
            document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 120);
        return () => clearTimeout(timer);
    }, [hash]);

    const [batchQuery, setBatchQuery] = useState('');
    const fallbackCoas = useMemo(() => [
        ...(coaManifest.coas || []),
        ...(labManifest.coas || []),
    ].map(coa => ({
        ...coa,
        reportType: coa.reportType || 'factory_coa',
        lab: coa.lab || null,
        labReportId: coa.labReportId || null,
        labResult: coa.labResult || null,
        claimEvidence: coa.claimEvidence !== false,
    })), []);
    const [imageCoas, setImageCoas] = useState(fallbackCoas);
    const [loadingCoas, setLoadingCoas] = useState(true);
    const [selectedId, setSelectedId] = useState(fallbackCoas[0]?.id || null);
    const [categoryFilter, setCategoryFilter] = useState('all');
    const [labFilter, setLabFilter] = useState('all');

    const coaRecords = imageCoas;

    // Backend serves factory COAs and independent laboratory reports.
    // Bundled manifests remain the local/offline fallback.
    useEffect(() => {
        fetch('/api/coa-manifest')
            .then(res => res.json())
            .then(data => {
                if (data.success && Array.isArray(data.coas) && data.coas.length > 0) {
                    setImageCoas(data.coas);
                    setSelectedId(previous => data.coas.some(item => item.id === previous) ? previous : data.coas[0].id);
                }
            })
            .catch(() => {})
            .finally(() => setLoadingCoas(false));
    }, []);

    const categories = useMemo(() => {
        const slugs = [...new Set(coaRecords.map(item => item.category).filter(Boolean))];
        return slugs.sort((a, b) => titleCase(a).localeCompare(titleCase(b)));
    }, [coaRecords]);

    const labFilters = useMemo(() => [
        { id: 'all', label: 'All reports' },
        { id: 'factory_coa', label: 'Factory COA' },
        { id: 'Janoshik', label: 'Janoshik (JANO)' },
        { id: 'Freedom Diagnostics', label: 'Freedom Diagnostics' },
    ], []);

    const filteredCoas = useMemo(() => {
        const query = normalizeQuery(batchQuery);
        return coaRecords.filter(item => {
            if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
            if (labFilter !== 'all') {
                const isFactory = item.reportType === 'factory_coa' || !item.lab;
                const labMatches = labFilter === 'factory_coa' ? isFactory : item.lab === labFilter;
                if (!labMatches) return false;
            }
            if (!query) return true;
            const haystack = normalizeQuery([
                item.productName,
                item.abbreviation,
                item.coaCode,
                item.strength,
                item.title,
                item.lab,
                item.labReportId,
                item.labResult,
            ].join(' '));
            return haystack.includes(query);
        });
    }, [batchQuery, categoryFilter, labFilter, coaRecords]);

    const groupedCoas = useMemo(() => {
        const groups = new Map();
        filteredCoas.forEach(item => {
            const key = item.category || 'other';
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key).push(item);
        });
        return [...groups.entries()].sort(([a], [b]) => titleCase(a).localeCompare(titleCase(b)));
    }, [filteredCoas]);

    const activeCoa = coaRecords.find(item => item.id === selectedId) || filteredCoas[0] || null;

    useEffect(() => {
        if (activeCoa && activeCoa.id !== selectedId) setSelectedId(activeCoa.id);
    }, [activeCoa, selectedId]);

    const activeIndex = filteredCoas.findIndex(item => item.id === activeCoa?.id);
    const prevCoa = activeIndex > 0 ? filteredCoas[activeIndex - 1] : null;
    const nextCoa = activeIndex >= 0 && activeIndex < filteredCoas.length - 1 ? filteredCoas[activeIndex + 1] : null;

    const handleSelectCoa = (coaItem) => setSelectedId(coaItem.id);

    const metaRows = activeCoa ? [
        { label: 'Product', value: activeCoa.productName },
        { label: 'Catalog code', value: activeCoa.coaCode },
        { label: 'Pack size', value: activeCoa.strength },
        { label: 'Batch', value: activeCoa.batch ? `Batch ${activeCoa.batch}` : null },
        { label: 'Purity', value: activeCoa.purity || activeCoa.purityNote },
        { label: 'Net peptide content', value: activeCoa.netContent },
        { label: 'Reported', value: activeCoa.reported },
        { label: 'Laboratory', value: activeCoa.lab },
        { label: 'Lab report ID', value: activeCoa.labReportId },
        { label: 'Lab result', value: activeCoa.labResult },
    ].filter(row => row.value) : [];

    return (
        <>
            <Helmet>
                <title>{t('quality.title')}</title>
                <meta name="description" content={t('quality.desc')} />
            </Helmet>
            <section className="page-hero">
                <div className="section-container">
                    <span className="page-eyebrow">
                        <span className="eyebrow-num">01</span>
                        Certificates &amp; Quality Documentation
                    </span>
                    <h1 className="page-title">{t('quality.h1')}</h1>
                    <p className="page-subtitle">
                        {t('quality.desc')}
                    </p>
                </div>
            </section>

            <section id="batch-certificates" className="coa-showcase-section section-y">
                <div className="section-container">
                    <h2>{t('quality.lookupTitle')}</h2>
                    <p className="coa-lookup-intro">
                        {t('quality.lookupIntro')}{' '}
                        <Link to="/products">Browse the research peptide catalog</Link>.
                    </p>
                    <div className="coa-toolbar">
                        <div className="unified-search-wrapper coa-search-wrapper">
                            <input
                                type="text"
                                className="unified-search-input"
                                placeholder="Search by product, code or pack size…"
                                aria-label="Search certificate titles"
                                value={batchQuery}
                                onChange={(e) => setBatchQuery(e.target.value)}
                            />
                            {batchQuery && (
                                <button type="button" className="unified-search-clear"
                                    onClick={() => setBatchQuery('')} aria-label="Clear search">&#10005;</button>
                            )}
                        </div>
                        <div className="coa-count" aria-live="polite">
                            {filteredCoas.length} {filteredCoas.length === 1 ? 'certificate' : 'certificates'}
                        </div>
                    </div>

                    {categories.length > 0 && (
                        <div className="coa-category-row" role="tablist" aria-label="Filter certificates by category">
                            <button
                                type="button"
                                className={categoryFilter === 'all' ? 'coa-chip is-active' : 'coa-chip'}
                                onClick={() => setCategoryFilter('all')}
                            >
                                All
                            </button>
                            {categories.map(slug => (
                                <button
                                    key={slug}
                                    type="button"
                                    className={categoryFilter === slug ? 'coa-chip is-active' : 'coa-chip'}
                                    onClick={() => setCategoryFilter(slug)}
                                >
                                    {titleCase(slug)}
                                </button>
                            ))}
                        </div>
                    )}

                    <div className="coa-category-row coa-lab-row" role="tablist" aria-label="Filter certificates by laboratory">
                        {labFilters.map(option => (
                            <button
                                key={option.id}
                                type="button"
                                className={labFilter === option.id ? 'coa-chip is-active' : 'coa-chip'}
                                onClick={() => setLabFilter(option.id)}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>

                    {/* Mobile pills */}
                    <div className="coa-mobile-selector">
                        <span className="coa-selector-label">Select batch certificate</span>
                        <div className="coa-pill-row">
                            {filteredCoas.map(c => (
                                <button key={c.id} type="button" onClick={() => handleSelectCoa(c)}
                                    className={selectedId === c.id ? 'pill is-active coa-pill' : 'pill coa-pill'}>
                                    {c.title}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="coa-layout-grid">
                        {/* Left: grouped scrollable list */}
                        <div className="coa-sidebar">
                            <h3 className="sidebar-group-title">Batch COA Library</h3>
                            {loadingCoas ? (
                                <p className="coa-sidebar-note">Loading certificates...</p>
                            ) : groupedCoas.length === 0 ? (
                                <p className="coa-sidebar-note">
                                    {coaRecords.length === 0 ? t('quality.noCerts') : t('quality.noFiltered')}
                                </p>
                            ) : (
                                <div className="coa-menu-links coa-menu-scroll">
                                    {groupedCoas.map(([slug, items]) => (
                                        <div key={slug} className="coa-group">
                                            <div className="coa-group-title">{titleCase(slug)}</div>
                                            {items.map(c => {
                                                const isActive = selectedId === c.id;
                                                return (
                                                    <button key={c.id} type="button" onClick={() => handleSelectCoa(c)}
                                                        className={isActive ? 'coa-item is-active' : 'coa-item'}
                                                        aria-current={isActive ? 'true' : undefined}>
                                                        <span className="coa-item-main">
                                                            <span className="coa-item-name">{c.productName}</span>
                                                            <span className="coa-item-code">{c.coaCode}</span>
                                                        </span>
                                                        <span className="coa-item-size">{c.strength || c.lab || c.source.toUpperCase()}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Right: certificate viewer */}
                        <div className={activeCoa?.source === 'pdf' ? 'coa-pdf-viewer is-pdf' : 'coa-pdf-viewer'}>
                            {activeCoa ? (
                                <>
                                    <div className="coa-viewer-head">
                                        <div className="coa-viewer-heading">
                                            <h3 className="coa-viewer-title">{activeCoa.title}</h3>
                                            <span className="coa-viewer-sub">
                                                {activeCoa.lab
                                                    ? `${activeCoa.lab} independent laboratory report`
                                                    : `Factory certificate of analysis (${activeCoa.source === 'pdf' ? 'PDF' : 'image'})`}
                                            </span>
                                            {activeCoa.productId && activeCoa.catalogLinked !== false && activeCoa.verified && (
                                                <Link className="coa-viewer-link" to={`/products/${encodeURIComponent(activeCoa.productId)}`}>
                                                    View product pack specifications
                                                </Link>
                                            )}
                                        </div>
                                        <a href={activeCoa.url} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm">
                                            {activeCoa.source === 'pdf' ? 'Download PDF' : 'Open certificate'}
                                        </a>
                                    </div>

                                    {!activeCoa.verified && (
                                        <div className="coa-review-banner" role="note">
                                            <strong>Mapping pending QA.</strong>{' '}
                                            <span>{activeCoa.reviewReason || 'Confirm the product identity before using this COA externally.'}</span>
                                        </div>
                                    )}

                                    {metaRows.length > 0 && (
                                        <dl className="coa-meta-grid">
                                            {metaRows.map(row => (
                                                <div key={row.label} className="coa-meta-item">
                                                    <dt>{row.label}</dt>
                                                    <dd>{row.value}</dd>
                                                </div>
                                            ))}
                                        </dl>
                                    )}

                                    {activeCoa.source === 'pdf' ? (
                                        <>
                                            <iframe src={activeCoa.url + '#toolbar=0&navpanes=0'}
                                                className="coa-pdf-iframe"
                                                title="COA PDF Viewer" />
                                            <div className="coa-pdf-mobile-fallback">
                                                <div>
                                                    <h4 className="coa-empty-title">{activeCoa.title}</h4>
                                                    <p className="coa-empty-text">Tap below to view the certificate</p>
                                                    <a href={activeCoa.url} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                                                        View COA PDF
                                                    </a>
                                                </div>
                                            </div>
                                        </>
                                    ) : (
                                        <div className="coa-doc-stage">
                                            <img src={activeCoa.url} alt={`COA for ${activeCoa.title}`} className="coa-doc-image" />
                                        </div>
                                    )}

                                    <div className="coa-viewer-nav">
                                        {prevCoa ? (
                                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleSelectCoa(prevCoa)}>
                                                ← {prevCoa.title}
                                            </button>
                                        ) : <span />}
                                        {nextCoa ? (
                                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleSelectCoa(nextCoa)}>
                                                {nextCoa.title} →
                                            </button>
                                        ) : <span />}
                                    </div>
                                </>
                            ) : (
                                <div className="coa-empty">
                                    <div>
                                        <h4 className="coa-empty-title">
                                            {loadingCoas ? t('quality.loadingTitle') : t('quality.emptyTitle')}
                                        </h4>
                                        <p className="coa-empty-text">
                                            {loadingCoas ? t('quality.loadingDesc') : t('quality.emptyDesc')}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            <ProductionProcess />

            {/* 1b. FACILITY & LABORATORY VIDEO TOUR — opens on YouTube directly */}
            <section id="factory-videos" className="section-y facility-videos-section">
                <div className="section-container">
                    <div className="video-grid">
                        {CONTACT_CONFIG.factoryVideos.map((video, idx) => (
                            <a
                                key={video.id}
                                className="card video-card video-cover"
                                href={video.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={'Open PEPMAKE factory video ' + (idx + 1) + ': ' + video.title}
                            >
                                <img src={video.poster} alt={video.title} />
                                <span className="video-play" aria-hidden="true">&#9654;</span>
                                <span className="video-num">Video #{idx + 1}</span>
                                <span className="video-cover-title">{video.title}</span>
                            </a>
                        ))}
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
