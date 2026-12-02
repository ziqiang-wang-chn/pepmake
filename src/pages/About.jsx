import React from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useI18n } from '../i18n';
import { localePath } from '../config/locales';
import { CONTACT_CONFIG } from '../config/contactConfig';
import '../styles/pages/about.css';
import '../styles/pages/quality.css';

/**
 * About — YiTai Global Technology Co., Ltd., the company behind PEPMAKE.
 *
 * Facility photography lives on R2 (/r2/about/*), produced by
 * scripts/process-about-images.mjs from content/about-images.json.
 * The Organization JSON-LD node is emitted once in App.jsx (#organization);
 * do not add a second copy here.
 */

const HERO_IMAGES = {
    src: '/r2/about/fill-line@1600.webp',
    srcSet: '/r2/about/fill-line@800.webp 800w, /r2/about/fill-line@1600.webp 1600w',
};

const GALLERY_IMAGES = [
    { id: 'vial-line', file: 'vial-line@800.webp' },
    { id: 'lyophilization', file: 'lyophilization@800.webp' },
    { id: 'freeze-dryer', file: 'freeze-dryer@800.webp' },
    { id: 'capping-line', file: 'capping-line@800.webp' },
];

const RELEASE_IMAGES = [
    { id: 'cold-chain', file: 'cold-chain@800.webp' },
    { id: 'vial-caps-dark', file: 'vial-caps-dark@800.webp' },
    { id: 'vial-caps-yellow', file: 'vial-caps-yellow@800.webp' },
];

const CAPABILITY_KEYS = ['research', 'custom', 'fulfilment'];

export default function About() {
    const { t, lang } = useI18n();
    const p = (path) => localePath(lang, path);

    return (
        <>
            <Helmet>
                <title>{t('about.title')}</title>
                <meta name="description" content={t('about.desc')} />
                <meta name="keywords" content="YiTai Global Technology, research peptide supplier, peptide distribution company, Shenzhen peptide supply, custom peptide synthesis, peptide quality control" />
                <meta property="og:title" content={t('about.title')} />
                <meta property="og:description" content={t('about.desc')} />
                <link rel="preload" as="image" href={HERO_IMAGES.src} imageSrcSet={HERO_IMAGES.srcSet} imageSizes="100vw" />
            </Helmet>

            <section className="page-hero about-hero">
                <div className="section-container">
                    <span className="page-eyebrow">{t('about.kicker')}</span>
                    <h1 className="page-title">{t('about.h1')}</h1>
                    <p className="page-subtitle">{t('about.subtitle')}</p>
                </div>
                <figure className="about-hero-media">
                    <img
                        src={HERO_IMAGES.src}
                        srcSet={HERO_IMAGES.srcSet}
                        sizes="(max-width: 900px) 100vw, 1200px"
                        alt={t('about.heroAlt')}
                        fetchPriority="high"
                        loading="eager"
                        decoding="async"
                    />
                    <figcaption>{t('about.heroCaption')}</figcaption>
                </figure>
            </section>

            {/* WHO WE ARE */}
            <section className="section-y about-identity">
                <div className="section-container">
                    <div className="section-head">
                        <span className="section-tag">{t('about.whoTag')}</span>
                        <h2 className="section-title">{t('about.whoTitle')}</h2>
                    </div>
                    <div className="prose about-prose">
                        {String(t('about.whoBody')).split(/(?<=PEPMAKE is our brand\.)\s+/).map((sentence, idx) => (
                            <p key={idx}>{sentence}</p>
                        ))}
                    </div>
                    <ul className="about-facts">
                        <li>
                            <span>{t('about.factLegal')}</span>
                            <strong>YiTai Global Technology Co., Ltd.</strong>
                        </li>
                        <li>
                            <span>{t('about.factBrand')}</span>
                            <strong>{t('about.factBrandValue')}</strong>
                        </li>
                        <li>
                            <span>{t('about.factBased')}</span>
                            <strong>{t('about.factBasedValue')}</strong>
                        </li>
                        <li>
                            <span>{t('about.factModel')}</span>
                            <strong>{t('about.factModelValue')}</strong>
                        </li>
                    </ul>
                </div>
            </section>

            {/* WHAT WE DO */}
            <section className="section-y">
                <div className="section-container">
                    <div className="section-head">
                        <span className="section-tag">{t('about.doTag')}</span>
                        <h2 className="section-title">{t('about.doTitle')}</h2>
                        <p className="section-desc">{t('about.doDesc')}</p>
                    </div>
                    <div className="about-capability-grid">
                        {CAPABILITY_KEYS.map(key => (
                            <article className="card about-capability" key={key}>
                                <h3 className="about-capability-title">{t(`about.cap_${key}Title`)}</h3>
                                <p className="about-capability-body">{t(`about.cap_${key}Body`)}</p>
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            {/* INSIDE THE FACILITY */}
            <section className="section-y">
                <div className="section-container">
                    <div className="section-head">
                        <span className="section-tag">{t('about.facilityTag')}</span>
                        <h2 className="section-title">{t('about.facilityTitle')}</h2>
                        <p className="section-desc">{t('about.facilityDesc')}</p>
                    </div>
                    <div className="about-gallery">
                        {GALLERY_IMAGES.map((image, index) => (
                            <figure className="card about-gallery-card" key={image.id}>
                                <img
                                    src={`/r2/about/${image.file}`}
                                    alt={t(`about.gallery_${image.id}Alt`)}
                                    loading="eager"
                                    decoding="async"
                                />
                                <figcaption>{t(`about.gallery_${image.id}`)}</figcaption>
                            </figure>
                        ))}
                    </div>
                    <p className="about-note">{t('about.facilityNote')}</p>
                </div>
            </section>

            {/* WALKTHROUGH VIDEOS */}
            <section id="about-videos" className="section-y about-videos">
                <div className="section-container">
                    <div className="section-head">
                        <span className="section-tag">{t('about.videoTag')}</span>
                        <h2 className="section-title">{t('about.videoTitle')}</h2>
                        <p className="section-desc">{t('about.videoDesc')}</p>
                    </div>
                    <div className="video-grid">
                        {CONTACT_CONFIG.factoryVideos.map((video, idx) => (
                            <a
                                key={video.id}
                                className="card video-card video-cover"
                                href={video.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={t('about.videoAria') + ' ' + (idx + 1) + ': ' + video.title}
                            >
                                <img
                                    src="/images/hero_pepmake_lab_kit.webp"
                                    alt={video.title}
                                    loading="eager"
                                    decoding="async"
                                    data-video-poster={video.poster}
                                />
                                <span className="video-play" aria-hidden="true">&#9654;</span>
                                <span className="video-num">{video.category}</span>
                                <span className="video-cover-title">{t("about.clip_" + (idx + 1))}</span>
                            </a>
                        ))}
                    </div>
                </div>
            </section>

            {/* QC & RELEASE */}
            <section className="section-y">
                <div className="section-container">
                    <div className="section-head">
                        <span className="section-tag">{t('about.releaseTag')}</span>
                        <h2 className="section-title">{t('about.releaseTitle')}</h2>
                        <p className="section-desc">{t('about.releaseDesc')}</p>
                    </div>
                    <div className="about-release-grid">
                        {RELEASE_IMAGES.map(image => (
                            <figure className="card about-release-card" key={image.id}>
                                <img
                                    src={`/r2/about/${image.file}`}
                                    alt={t(`about.release_${image.id}Alt`)}
                                    loading="eager"
                                    decoding="async"
                                />
                                <figcaption>{t(`about.release_${image.id}`)}</figcaption>
                            </figure>
                        ))}
                    </div>
                    <p className="about-note">{t('about.releaseNote')}</p>
                </div>
            </section>

            {/* CONTACT */}
            <section className="section-y about-cta">
                <div className="section-container">
                    <div className="section-head">
                        <span className="section-tag">{t('about.contactTag')}</span>
                        <h2 className="section-title">{t('about.contactTitle')}</h2>
                        <p className="section-desc">{t('about.contactDesc')}</p>
                    </div>
                    <div className="about-cta-actions">
                        <Link to={p('/contact')} className="btn btn-primary">
                            {t('about.contactCta')} &rarr;
                        </Link>
                        <Link to={p('/quality')} className="btn btn-outline">
                            {t('about.contactCtaAlt')} &rarr;
                        </Link>
                    </div>
                </div>
            </section>
        </>
    );
}
