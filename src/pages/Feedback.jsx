import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useI18n } from '../i18n';
import FEEDBACK from '../data/feedback';
import '../styles/pages/feedback.css';

const SOURCE_LABEL = {
    whatsapp: 'WhatsApp',
    telegram: 'Telegram',
    email: 'Email',
    other: 'Message',
};

function regionName(code, lang) {
    if (!code) return '';
    try {
        return new Intl.DisplayNames([lang], { type: 'region' }).of(code) || code;
    } catch {
        return code;
    }
}

function srcSet(base) {
    return [480, 960, 1440].map(w => `/images/feedback/${base}-${w}.webp ${w}w`).join(', ');
}

export default function Feedback() {
    const { t, lang } = useI18n();
    const [openEntry, setOpenEntry] = useState(null);

    const records = useMemo(
        () => FEEDBACK.filter(e => e && e.base && e.quote).sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))),
        []
    );

    useEffect(() => {
        if (!openEntry) return undefined;
        const onKey = (e) => { if (e.key === 'Escape') setOpenEntry(null); };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [openEntry]);

    const quoteOf = (e) => e.quote[lang] || e.quote.en || '';
    const altOf = (e) => (e.alt && (e.alt[lang] || e.alt.en)) || t('feedback.screenshotAlt');

    const canonical = lang === 'es' ? 'https://pepmake.com/es/feedback' : 'https://pepmake.com/feedback';

    return (
        <>
            <Helmet>
                <title>{t('feedback.title')}</title>
                <meta name="description" content={t('feedback.desc')} />
                <link rel="canonical" href={canonical} />
                <meta property="og:title" content={t('feedback.title')} />
                <meta property="og:description" content={t('feedback.desc')} />
                <meta property="og:type" content="website" />
                <meta property="og:url" content={canonical} />
            </Helmet>

            <section className="fb-page">
                <div className="fb-inner">
                    <header className="fb-header">
                        <span className="fb-kicker">{t('feedback.kicker')}</span>
                        <h1>{t('feedback.h1')}</h1>
                        <p>{t('feedback.intro')}</p>
                    </header>

                    {records.length === 0 ? (
                        <div className="fb-empty">
                            <h2>{t('feedback.emptyTitle')}</h2>
                            <p>{t('feedback.emptyBody')}</p>
                            <div className="fb-empty-links">
                                <Link to="/quality" className="fb-btn fb-btn-primary">{t('feedback.emptyCta1')}</Link>
                                <Link to="/shipping" className="fb-btn">{t('feedback.emptyCta2')}</Link>
                            </div>
                        </div>
                    ) : (
                        <>
                            <p className="fb-count">{t('feedback.count', { n: records.length })}</p>
                            <div className="fb-grid">
                                {records.map((e) => (
                                    <article className="fb-card" key={e.id || e.base}>
                                        <button
                                            type="button"
                                            className="fb-shot"
                                            onClick={() => setOpenEntry(e)}
                                            aria-label={t('feedback.viewScreenshot')}
                                        >
                                            <img
                                                src={`/images/feedback/${e.base}-960.webp`}
                                                srcSet={srcSet(e.base)}
                                                sizes="(max-width: 720px) 92vw, (max-width: 1080px) 46vw, 320px"
                                                width={e.w || 960}
                                                height={e.h || 1440}
                                                alt={altOf(e)}
                                                loading="lazy"
                                                decoding="async"
                                            />
                                        </button>

                                        <blockquote className="fb-quote">&ldquo;{quoteOf(e)}&rdquo;</blockquote>

                                        <div className="fb-meta">
                                            {e.product && <span className="fb-meta-item">{e.product}</span>}
                                            {e.country && <span className="fb-meta-item">{regionName(e.country, lang)}</span>}
                                            {e.date && <time className="fb-meta-item" dateTime={e.date}>{e.date}</time>}
                                            {e.verified && <span className="fb-badge">{t('feedback.badgeVerified')}</span>}
                                        </div>

                                        <span className="fb-source">{SOURCE_LABEL[e.source] || SOURCE_LABEL.other}</span>
                                    </article>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </section>

            {openEntry && (
                <div className="fb-lightbox" role="dialog" aria-modal="true" onClick={() => setOpenEntry(null)}>
                    <button type="button" className="fb-lightbox-close" onClick={() => setOpenEntry(null)} aria-label={t('feedback.close')}>
                        &times;
                    </button>
                    <img
                        src={`/images/feedback/${openEntry.base}-1440.webp`}
                        alt={altOf(openEntry)}
                        onClick={(e) => e.stopPropagation()}
                    />
                </div>
            )}
        </>
    );
}
