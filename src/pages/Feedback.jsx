import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useI18n } from '../i18n';
import { localePath } from '../config/locales';
import FEEDBACK from '../data/feedback';
import '../styles/pages/feedback.css';

const SOURCE_LABEL = {
    whatsapp: 'WhatsApp',
    telegram: 'Telegram',
    email: 'Email',
    other: 'Message',
};

const RELATED_PAGES = {
    'fb-001': { path: '/quality#batch-certificates', en: 'Browse batch certificates of analysis', es: 'Consultar certificados de análisis por lote' },
    'fb-003': { path: '/shipping', en: 'Read the shipping policy', es: 'Consultar la política de envíos' },
    'fb-004': { path: '/custom', en: 'Explore custom vial and packaging options', es: 'Consultar opciones de viales y embalaje personalizado' },
    'fb-006': { path: '/products', en: 'Browse the research peptide catalog', es: 'Consultar el catálogo de péptidos de investigación' },
    'fb-007': { path: '/products/retatrutide', en: 'View Retatrutide pack specifications', es: 'Consultar las presentaciones de retatrutida' },
    'fb-009': { path: '/contact', en: 'Contact the customer support team', es: 'Contactar con el equipo de atención al cliente' },
};

function regionName(code, lang) {
    if (!code) return '';
    try {
        return new Intl.DisplayNames([lang], { type: 'region' }).of(code) || code;
    } catch {
        return code;
    }
}



/** Pick the language variant of a field that may be a string or { en, es }. */
function pick(field, lang) {
    if (!field) return '';
    if (typeof field === 'string') return field;
    return field[lang] || field.en || '';
}

/** Body may be one string or an array of paragraphs. */
function paragraphs(field, lang) {
    if (!field) return [];
    if (typeof field === 'string') return [field];
    const value = field[lang] || field.en;
    if (!value) return [];
    return Array.isArray(value) ? value : [value];
}

export default function Feedback() {
    const { t, lang } = useI18n();
    const [openEntry, setOpenEntry] = useState(null);

    const records = useMemo(
        () => FEEDBACK.filter(e => e && e.base && (e.quote || e.body))
            .sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))),
        []
    );

    useEffect(() => {
        if (!openEntry) return undefined;
        const onKey = (e) => { if (e.key === 'Escape') setOpenEntry(null); };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [openEntry]);

    useEffect(() => {
        const id = window.location.hash.slice(1);
        if (records.some(record => record.id === id)) document.getElementById(id)?.scrollIntoView();
    }, [records]);

    const altOf = (e) => pick(e.alt, lang) || t('feedback.screenshotAlt');
    const canonical = 'https://pepmake.com' + localePath(lang, '/feedback');

    return (
        <>
            <Helmet>
                <title>{t('feedback.title')}</title>
                <meta name="description" content={t('feedback.desc')} />
                <meta property="og:title" content={t('feedback.title')} />
                <meta property="og:description" content={t('feedback.desc')} />
                <meta property="og:type" content="website" />
                <meta property="og:url" content={canonical} />
            </Helmet>

            <section className="page-hero">
                <div className="section-container">
                    <span className="page-eyebrow">{t('feedback.kicker')}</span>
                    <h1 className="page-title">{t('feedback.h1')}</h1>
                    <p className="page-subtitle">{t('feedback.intro')}</p>
                </div>
            </section>

            <section className="section-y fb-content">
                <div className="section-container">
                    <div className="fb-inner">
                        {records.length === 0 ? (
                            <div className="card is-static fb-empty">
                                <h2>{t('feedback.emptyTitle')}</h2>
                                <p>{t('feedback.emptyBody')}</p>
                                <div className="fb-empty-links">
                                    <Link to="/quality" className="fb-btn fb-btn-primary">{t('feedback.emptyCta1')}</Link>
                                    <Link to="/shipping" className="fb-btn">{t('feedback.emptyCta2')}</Link>
                                </div>
                            </div>
                        ) : (
                            <>
                                <p className="fb-count">
                                    {records.length === 1 ? t('feedback.countOne') : t('feedback.count', { n: records.length })}
                                </p>
                                <div className="fb-list">
                                    {records.map((e) => (
                                        <article className={e.gallery ? "card fb-entry fb-entry-gallery" : "card fb-entry"} id={e.id} key={e.id || e.base}>
                                            {!e.gallery && <button
                                                type="button"
                                                className="fb-shot"
                                                onClick={() => setOpenEntry(e)}
                                                aria-label={t('feedback.viewScreenshot')}
                                            >
                                                <img
                                                    src={`/images/feedback/${e.base}-960.webp`}
                                                    srcSet={`/images/feedback/${e.base}-480.webp 480w, /images/feedback/${e.base}-960.webp ${Math.min(e.w || 960, 960)}w`}
                                                    sizes="(max-width: 900px) 92vw, 300px"
                                                    width={e.w || 960}
                                                    height={e.h || 1440}
                                                    alt={altOf(e)}
                                                    loading="lazy"
                                                    decoding="async"
                                                />
                                            </button>}

                                            <div className="fb-body">
                                                {pick(e.heading, lang) && <h2 className="fb-heading">{pick(e.heading, lang)}</h2>}

                                                {e.quote && (
                                                    <blockquote className="fb-quote">&ldquo;{pick(e.quote, lang)}&rdquo;</blockquote>
                                                )}

                                                {(pick(e.quote, lang) ? [] : paragraphs(e.body, lang)).map((p, i) => (
                                                    <p className="fb-paragraph" key={i}>{p}</p>
                                                ))}
                                                {e.gallery && (
                                                    <div className="fb-batch-gallery">
                                                        {e.gallery.map(({ src, caption }) => (
                                                            <figure key={src}>
                                                                <button type="button" onClick={() => setOpenEntry({ src, alt: caption })}
                                                                    aria-label={pick(caption, lang)}>
                                                                    <img src={src} alt={pick(caption, lang)} loading="lazy" decoding="async" />
                                                                </button>
                                                                <figcaption>{pick(caption, lang)}</figcaption>
                                                            </figure>
                                                        ))}
                                                    </div>
                                                )}
                                                {RELATED_PAGES[e.id] && (
                                                    <p className="fb-paragraph">
                                                        <Link to={localePath(lang, RELATED_PAGES[e.id].path)}>
                                                            {RELATED_PAGES[e.id][lang]}
                                                        </Link>
                                                    </p>
                                                )}

                                                <div className="fb-meta">
                                                    {e.product && <span className="fb-meta-item">{e.product}</span>}
                                                    {e.country && <span className="fb-meta-item">{regionName(e.country, lang)}</span>}
                                                    {e.date && <time className="fb-meta-item" dateTime={e.date}>{e.date}</time>}
                                                    {e.verified && <span className="fb-badge">{t('feedback.badgeVerified')}</span>}
                                                    {e.source && <span className="fb-meta-item fb-source">{SOURCE_LABEL[e.source] || SOURCE_LABEL.other}</span>}
                                                </div>
                                            </div>
                                        </article>
                                    ))}
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </section>

            {openEntry && (
                <div className="fb-lightbox" role="dialog" aria-modal="true" onClick={() => setOpenEntry(null)}>
                    <button type="button" className="fb-lightbox-close" onClick={() => setOpenEntry(null)} aria-label={t('feedback.close')}>
                        &times;
                    </button>
                    <img
                        src={openEntry.src || `/images/feedback/${openEntry.base}-1440.webp`}
                        alt={altOf(openEntry)}
                        onClick={(e) => e.stopPropagation()}
                    />
                </div>
            )}
        </>
    );
}
