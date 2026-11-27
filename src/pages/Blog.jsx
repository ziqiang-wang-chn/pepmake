import { PressMarquee } from '../components/PressMarquee';
import React, { useState, useEffect } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import '../styles/pages/blog.css';
import { Helmet } from 'react-helmet-async';
import { articleImageUrl, DEFAULT_ARTICLE_COVER } from '../data/articleImages';
import SimpleMarkdownRenderer from '../components/SimpleMarkdownRenderer';
import { useI18n } from '../i18n';
import { LOCALES, LOCALE_CODES, DEFAULT_LOCALE, htmlLang, localeFromPath, localePath, localizedArticlePath } from '../config/locales';

// --- SAMPLE HIGH-QUALITY RESEARCH ARTICLES DATABASE ---
const ARTICLES_DATABASE = [
    {
        id: 'retatrutide-triple-agonist-guide',
        slug: 'retatrutide-triple-agonist-guide',
        title: 'Retatrutide (GIP/GLP-1/Glucagon Triple Agonist): Mechanism of Action & Synthesis Protocol',
        excerpt: 'An in-depth scientific breakdown of Retatrutide triple-receptor agonist chemistry, HPLC purity verification, metabolic study protocols, and stability characteristics.',
        category: 'GLP-1 & Metabolic Research',
        author: 'Dr. Marcus Vance, Chief Peptide Chemist',
        authorRole: 'Ph.D. Bio-Organic Chemistry',
        publishedAt: '2026-07-15',
        readTime: '7 min read',
        tags: ['Retatrutide', 'Triple Agonist', 'HPLC Quality', 'Peptide Synthesis'],
        image: DEFAULT_ARTICLE_COVER,
        content: `# Retatrutide (GIP/GLP-1/Glucagon Triple Agonist): Mechanism of Action & Synthesis Quality Analysis

> **Notice for Researchers**: This document is published for laboratory study, bio-chemical research, and analytical purity evaluation purposes only.

---

## 1. Executive Summary & Receptor Affinity

**Retatrutide** (LY3437943) represents a breakthrough in next-generation multi-target metabolic research peptides. Unlike single-target GLP-1 mono-agonists or dual GIP/GLP-1 co-agonists, Retatrutide engages **three distinct metabolic receptors simultaneously**:

1. **GIP (Glucose-Dependent Insulinotropic Polypeptide)**: Enhances nutrient-stimulated insulin response and lipid homeostasis.
2. **GLP-1 (Glucagon-Like Peptide-1)**: Regulates appetite signaling and gastric emptying kinetics.
3. **Glucagon Receptor (GCGR)**: Promotes hepatic energy expenditure, thermogenesis, and lipolysis acceleration.

| Receptor Target | Relative Affinity (vs Native Ligand) | Primary Physiological Target |
| :--- | :--- | :--- |
| **GIP Receptor** | 8.9x Higher Potency | Adipose & Insulin Homeostasis |
| **GLP-1 Receptor** | 1.2x Equivalent Potency | Central Appetite Regulation |
| **Glucagon (GCGR)** | 0.4x Balanced Potency | Hepatic Energy Expenditure |

---

## 2. Solid-Phase Peptide Synthesis (SPPS) & Purity Control

Retatrutide sequence chain assembly is executed using automated **Fmoc/tBu Solid-Phase Peptide Synthesis (SPPS)** on high-loading Rink Amide resin to ensure optimal amino acid coupling efficiency, produced by our partner manufacturers.

### Key Quality Verification Standards:
- **Mass Spectrometry (ESI-MS)**: Verifies exact molecular weight ($M_r = 4731.42 \\text{ g/mol}$).
- **High-Performance Liquid Chromatography (HPLC)**: Validates chromatographic purity exceeding **99.5%**.
- **Endotoxin Testing (LAL Assay)**: Confirms $< 0.05 \\text{ EU/mg}$ bacterial endotoxin thresholds.

\`\`\`bash
# Analytical HPLC Gradient Method Parameters
Mobile Phase A: 0.1% Trifluoroacetic Acid (TFA) in Ultrapure H2O
Mobile Phase B: 0.1% TFA in Acetonitrile (HPLC Grade)
Gradient Flow Rate: 1.0 mL/min across C18 Reversed-Phase Column (4.6 x 250 mm)
Detection Wavelength: UV 220 nm / 280 nm
\`\`\`

---

## 3. Laboratory Handling & Reconstitution Guidelines

To maintain peptide tertiary structure integrity and prevent monomeric aggregation:

> [!IMPORTANT]
> Always allow the lyophilized vial to equilibrate to ambient temperature ($20^\\circ\\text{C}-25^\\circ\\text{C}$) for 30 minutes before inserting the syringe needle to prevent moisture condensation.

1. **Reconstitution Diluent**: Use Sterile Bacteriostatic Water ($0.9\\% \\text{ Benzyl Alcohol}$).
2. **Reconstitution Motion**: Gently swirl the vial down the glass wall; **never shake vigorously** as shear stress induces protein denaturation.
3. **Storage Range**: 
   - Lyophilized Powder: $-20^\\circ\\text{C}$ (Stable for up to 36 months).
   - Reconstituted Liquid: $2^\\circ\\text{C}-8^\\circ\\text{C}$ (Stable for 28 days).

---

## 4. Conclusion & Ordering Verification

PEPMAKE provides batch-specific **HPLC Chromatograms and Mass Spec Certificate of Analysis (COA)** for every batch of Retatrutide.`
    },
    {
        id: 'bpc-157-tb-500-synergistic-repair-protocol',
        slug: 'bpc-157-tb-500-synergistic-repair-protocol',
        title: 'Synergistic Cellular Repair: Comparative Study on BPC-157 Pentapeptide & TB-500',
        excerpt: 'A comprehensive comparative analysis of Body Protection Compound BPC-157 and Thymosin Beta-4 (TB-500) in extracellular matrix remodeling and tissue recovery.',
        category: 'Recovery & Healing',
        author: 'Elena Rostova, Senior Biochemist',
        authorRole: 'Cell Biology Research Lead',
        publishedAt: '2026-07-10',
        readTime: '9 min read',
        tags: ['BPC-157', 'TB-500', 'Tissue Regeneration', 'Angiogenesis'],
        image: '/r2/research/bpc-157-vs-tb-500.webp',
        content: `# Synergistic Cellular Repair: Comparative Study on BPC-157 Pentapeptide & TB-500

> **Scientific Insight**: Combined administration of BPC-157 and TB-500 exhibits complementary bio-signaling pathways in ligament, tendon, and endothelial tissue repair models.

---

## 1. Mechanistic Overview of BPC-157 & TB-500

Both **BPC-157** (Body Protection Compound-157) and **TB-500** (Thymosin Beta-4 active fragment LKKTETQ) are widely studied for tissue repair acceleration, yet operate through distinct physiological mechanisms:

### BPC-157 (Pentadecapeptide)
- **Primary Pathway**: Upregulation of **VEGFR2** (Vascular Endothelial Growth Factor Receptor 2) and activation of the **FAK-Paxillin** signaling pathway.
- **Key Function**: Accelerates granulation tissue formation, collagen deposition (Type I & Type III), and gastrointestinal mucosal lining protection.

### TB-500 (Thymosin Beta-4 Fragment)
- **Primary Pathway**: G-actin sequestration and cell motility regulation via actin polymerization.
- **Key Function**: Promotes cell migration to damaged tissue sites, reduces inflammation markers (TNF-alpha), and inhibits fibrotic scar tissue formation.

---

## 2. Comparative Matrix

| Characteristic | BPC-157 Pentapeptide | TB-500 (Thymosin Beta-4) |
| :--- | :--- | :--- |
| **Amino Acid Length** | 15 Amino Acids | 43 Amino Acids (Full) / 4 Fragment |
| **Primary Focus** | Angiogenesis & Tendon Insertion | Actin Polymerization & Cell Migration |
| **Solubility Profile** | Highly Water Soluble ($>10 \\text{ mg/mL}$) | Water Soluble |
| **Ideal Storage** | $2^\\circ\\text{C}-8^\\circ\\text{C}$ Reconstituted | $-20^\\circ\\text{C}$ Long Term |

---

## 3. Laboratory Synthesis & Purity Protocols

\`\`\`javascript
// Sample Mass Spectrometry Peak Identification Routine
function verifyPeptideIdentity(sampleMass, theoreticalMass) {
    const delta = Math.abs(sampleMass - theoreticalMass);
    const ppmTolerance = (delta / theoreticalMass) * 1e6;
    return {
        isMatch: ppmTolerance <= 10.0,
        ppmError: ppmTolerance.toFixed(2)
    };
}
\`\`\`

> [!TIP]
> High-purity BPC-157 should exhibit a single sharp HPLC peak at UV 214nm without trailing degradation products.`
    },
    {
        id: 'epitalon-anti-aging-telomerase-activation',
        slug: 'epitalon-anti-aging-telomerase-activation',
        title: 'Epitalon (Tetrapeptide): Telomerase Activation & Pineal Gland Regulation',
        excerpt: 'Evaluating the synthetic tetrapeptide Epitalon (Ala-Glu-Asp-Gly) in telomere elongation, melatonin secretion, and bio-gerontological cellular studies.',
        category: 'Longevity & Cellular Research',
        author: 'Dr. Henrik Lindqvist',
        authorRole: 'Molecular Biologist',
        publishedAt: '2026-06-28',
        readTime: '6 min read',
        tags: ['Epitalon', 'Telomerase', 'Longevity Research', 'Peptide Science'],
        image: '/r2/research/peptide-coa-guide.webp',
        content: `# Epitalon (Tetrapeptide): Telomerase Activation & Pineal Gland Regulation

> **Abstract**: Epitalon (Epithalon) is a synthetic tetrapeptide (Ala-Glu-Asp-Gly) modeled after pineal gland bio-extracts, demonstrated to induce telomerase activity in human somatic cells.

---

## 1. Introduction & Structure

Epitalon consists of four amino acids arranged in the sequence **L-Alanyl-L-alpha-glutamyl-L-alpha-aspartyl-glycine**.

- **Formula**: $\\text{C}_{14}\\text{H}_{22}\\text{N}_4\\text{O}_9$
- **Molecular Weight**: $390.35 \\text{ g/mol}$
- **Purity Standard**: $> 99.1\\%$ (HPLC certified)

---

## 2. Key Bio-Activity Highlights

1. **Telomerase Gene Expression**: Triggers hTERT catalytic subunit synthesis, leading to telomere cap maintenance.
2. **Pineal Melatonin Synthesis**: Restores nocturnal melatonin secretion curves in aging models.
3. **Chromatin De-condensation**: Promotes ribosomal gene reactivation and protein synthesis efficiency.`
    }
];

// Parse related products from comma-separated names (e.g. "BPC157, GHK-CU, TB4")
const getRelatedProducts = (article) => {
    const raw = (article.relatedProducts || article.related_products || '').trim();
    if (!raw) return [];
    return raw.split(',').map(s => {
        const name = s.trim();
        return { name, id: name };
    }).filter(p => p.name);
};

const safeParseJson = (value) => {
    try {
        return JSON.parse(value);
    } catch (e) {
        return [];
    }
};

function ArticleLanguages({ locale, slug, versions = ['en'] }) {
    const { t } = useI18n();
    const missingLabels = LOCALES.filter(({ code }) => !versions.includes(code)).map(({ label }) => label).join(' / ');
    return <>
        <nav className="article-languages" aria-label={t('blog.languages')}>
            {LOCALES.map(({ code, label }) => {
                if (!versions.includes(code)) {
                    return <span key={code} aria-disabled="true" lang={htmlLang(code)}>{label}</span>;
                }
                return <a key={code} href={localizedArticlePath(code, slug)} aria-current={code === locale ? 'page' : undefined} lang={htmlLang(code)}>{label}</a>;
            })}
        </nav>
        {slug && missingLabels && (
            <p className="article-languages-note">
                {t('lang.articleMissing', { language: missingLabels })}{' '}
                <a href={localizedArticlePath(DEFAULT_LOCALE, slug)} lang="en">{t('lang.articleMissingLink')}</a>
            </p>
        )}
    </>;
}

export default function Blog() {
    const { t } = useI18n();
    const locale = localeFromPath(location.pathname);
    const blogPath = localePath(locale, '/blog');
    const [searchParams, setSearchParams] = useSearchParams();
    const { slug: slugParam } = useParams();
    const [articles, setArticles] = useState(() => {
        const data = document.getElementById('pepmake-article-snapshot')?.textContent;
        const article = locale === 'en' && data && safeParseJson(data);
        return article?.slug && article.content ? [article] : [];
    });
    const [loadingArticles, setLoadingArticles] = useState(true);
    const selectedSlug = searchParams.get('slug') || slugParam || null;
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [toastMessage, setToastMessage] = useState('');
    const [lightboxImage, setLightboxImage] = useState(null);
    const [articleRetryTick, setArticleRetryTick] = useState(0);
    const [missingArticle, setMissingArticle] = useState(false);

    // --- Blog list pagination ---
    const ARTICLES_PER_PAGE = 9;
    const [currentPage, setCurrentPage] = useState(() => {
        const p = parseInt(searchParams.get('page') || '1', 10);
        return Number.isFinite(p) && p >= 1 ? p : 1;
    });

    // Search input change: reset to page 1 and drop the ?page= param
    const handleSearchChange = (value) => {
        setSearchQuery(value);
        setCurrentPage(1);
        if (searchParams.get('page')) {
            const next = new URLSearchParams(searchParams);
            next.delete('page');
            setSearchParams(next, { replace: true });
        }
    };

    // Navigate to a specific page, syncing the ?page= URL param for SEO/deep-links
    const changePage = (page) => {
        setCurrentPage(page);
        const next = new URLSearchParams(searchParams);
        if (page <= 1) {
            next.delete('page');
        } else {
            next.set('page', String(page));
        }
        setSearchParams(next, { replace: true });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Fetch articles dynamically from Cloudflare D1 API (/api/articles)
    useEffect(() => {
        // A locale without its own translations still deserves a populated library:
        // fall back to the English originals and mark them so the UI can say so.
        const adapt = (a, foreign = false) => ({
            id: a.slug,
            slug: a.slug,
            title: a.title,
            excerpt: a.search_description || a.excerpt,
            seoTitle: a.seo_title,
            seoKeywords: a.seo_keywords,
            coverAlt: a.cover_alt,
            indexable: a.indexable !== 0,
            content: a.content || '',
            category: a.category || 'Peptide Science',
            author: a.author || 'PEPMAKE Researcher',
            authorRole: a.author_role || 'Biochemist',
            publishedAt: a.published_at || '',
            readTime: a.read_time || '5 min read',
            tags: Array.isArray(a.tags) ? a.tags : (a.tags ? a.tags.split(',') : []),
            image: articleImageUrl(a.cover_image) || (a.cover_alt == null ? DEFAULT_ARTICLE_COVER : null),
            relatedProducts: a.related_products || '',
            faq: a.faq_json ? (typeof a.faq_json === 'string' ? safeParseJson(a.faq_json) : a.faq_json) : [],
            foreign
        });

        const fetchD1Articles = async () => {
            setLoadingArticles(true);
            try {
                const res = await fetch('/api/articles?locale=' + locale);
                const data = await res.json();
                let formatted = data.success && Array.isArray(data.articles) ? data.articles.map(a => adapt(a)) : [];

                if (!formatted.length && locale !== 'en') {
                    try {
                        const enRes = await fetch('/api/articles?locale=en');
                        const enData = await enRes.json();
                        if (enData.success && Array.isArray(enData.articles)) {
                            formatted = enData.articles.map(a => adapt(a, true));
                        }
                    } catch { /* keep the empty state */ }
                }

                if (formatted.length) {
                    // Merge instead of replace: a slower list response must not
                    // clobber article content already loaded by the slug fetch.
                    setArticles(prev => {
                        const prevBySlug = new Map(prev.map(item => [item.slug, item]));
                        const merged = formatted.map(f => {
                            const existing = prevBySlug.get(f.slug);
                            if (existing && existing.content) {
                                return { ...f, ...existing };
                            }
                            return f;
                        });
                        const listed = new Set(formatted.map(item => item.slug));
                        return [...merged, ...prev.filter(item => item.content && !listed.has(item.slug))];
                    });
                } else {
                    setArticles(prev => (prev && prev.length ? prev : locale === 'en' ? ARTICLES_DATABASE : []));
                }
            } catch (e) {
                console.warn('[Blog] D1 API fetch failed, using fallback articles:', e);
                setArticles(prev => (prev && prev.length ? prev : locale === 'en' ? ARTICLES_DATABASE : []));
            } finally {
                setLoadingArticles(false);
            }
        };
        fetchD1Articles();
    }, []);

    // Fetch specific full article content when selecting a slug
    useEffect(() => {
        if (!selectedSlug) return;
        setMissingArticle(false);
        const fetchSingleArticle = async (retries = 3) => {
            try {
                const res = await fetch(`/api/articles?locale=${locale}&slug=${encodeURIComponent(selectedSlug)}`);
                if (res.status === 404) {
                    setMissingArticle(true);
                    return;
                }
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const data = await res.json();
                if (data.success && data.article && data.article.content) {
                    const a = data.article;
                    if (a.slug !== selectedSlug) {
                        window.location.replace(blogPath + "/" + encodeURIComponent(a.slug));
                        return;
                    }
                    setArticles(prev => {
                        const exists = prev.some(item => item.slug === a.slug);
                        const updatedItem = {
                            id: a.slug,
                            slug: a.slug,
                            title: a.title,
                            excerpt: a.search_description || a.excerpt,
                            seoTitle: a.seo_title,
                            seoKeywords: a.seo_keywords,
                            coverAlt: a.cover_alt,
                            indexable: a.indexable !== 0,
                            content: a.content,
                            versions: a.versions,
                            sourceHeadingIds: a.heading_ids,
                            category: a.category || 'Peptide Science',
                            author: a.author,
                            authorRole: a.author_role,
                            publishedAt: a.published_at,
                            readTime: a.read_time,
                            tags: Array.isArray(a.tags) ? a.tags : (a.tags ? a.tags.split(',') : []),
                            image: articleImageUrl(a.cover_image),
                            relatedProducts: a.related_products || '',
                            faq: a.faq_json ? (typeof a.faq_json === 'string' ? safeParseJson(a.faq_json) : a.faq_json) : []
                        };
                        if (exists) {
                            return prev.map(item => item.slug === a.slug ? { ...item, ...updatedItem } : item);
                        }
                        return [...prev, updatedItem];
                    });
                    return;
                }
                throw new Error('article content missing in response');
            } catch (e) {
                if (retries > 0) {
                    await new Promise(r => setTimeout(r, 800 * (4 - retries)));
                    return fetchSingleArticle(retries - 1);
                }
                console.warn('[Blog] Single article fetch failed after retries:', e);
            }
        };
        fetchSingleArticle();
    }, [selectedSlug, articleRetryTick]);

    // SEO Injection
    useEffect(() => {
        const activeArticle = articles.find(a => a.slug === selectedSlug);

        if (activeArticle) {
            let scriptJsonLd = document.getElementById('jsonld-article-schema');
            if (!scriptJsonLd) {
                scriptJsonLd = document.createElement('script');
                scriptJsonLd.id = 'jsonld-article-schema';
                scriptJsonLd.type = 'application/ld+json';
                document.head.appendChild(scriptJsonLd);
            }

            const schemaData = {
                '@context': 'https://schema.org',
                '@type': 'BlogPosting',
                'inLanguage': locale,
                'mainEntityOfPage': 'https://pepmake.com' + blogPath + '/' + encodeURIComponent(activeArticle.slug),
                'headline': activeArticle.title,
                'description': activeArticle.excerpt,
                'image': [activeArticle.image],
                'datePublished': activeArticle.publishedAt,
                'author': {
                    '@type': 'Person',
                    'name': activeArticle.author,
                    'jobTitle': activeArticle.authorRole
                },
                'publisher': {
                    '@id': 'https://pepmake.com/#organization',
                    '@type': 'Organization',
                    'name': 'PEPMAKE',
                    'logo': {
                        '@type': 'ImageObject',
                        'url': 'https://pepmake.com/r2/favicon.svg'
                    }
                }
            };

            scriptJsonLd.textContent = JSON.stringify(schemaData);

            // BreadcrumbList schema for article pages
            let breadcrumbScript = document.getElementById('jsonld-breadcrumb-schema');
            if (!breadcrumbScript) {
                breadcrumbScript = document.createElement('script');
                breadcrumbScript.id = 'jsonld-breadcrumb-schema';
                breadcrumbScript.type = 'application/ld+json';
                document.head.appendChild(breadcrumbScript);
            }
            breadcrumbScript.textContent = JSON.stringify({
                '@context': 'https://schema.org',
                '@type': 'BreadcrumbList',
                'itemListElement': [
                    { '@type': 'ListItem', 'position': 1, 'name': 'Home', 'item': 'https://pepmake.com/' },
                    { '@type': 'ListItem', 'position': 2, 'name': t('blog.listTitle'), 'item': 'https://pepmake.com' + blogPath },
                    { '@type': 'ListItem', 'position': 3, 'name': activeArticle.title, 'item': 'https://pepmake.com' + blogPath + '/' + encodeURIComponent(activeArticle.slug) }
                ]
            });

            // FAQPage schema for generative engine optimization (GEO)
            let faqScript = document.getElementById('jsonld-faq-schema');
            const faqItems = Array.isArray(activeArticle.faq) ? activeArticle.faq.filter(f => f && f.q && f.a) : [];
            if (faqItems.length > 0) {
                if (!faqScript) {
                    faqScript = document.createElement('script');
                    faqScript.id = 'jsonld-faq-schema';
                    faqScript.type = 'application/ld+json';
                    document.head.appendChild(faqScript);
                }
                faqScript.textContent = JSON.stringify({
                    '@context': 'https://schema.org',
                    '@type': 'FAQPage',
                    'mainEntity': faqItems.map(f => ({
                        '@type': 'Question',
                        'name': f.q,
                        'acceptedAnswer': { '@type': 'Answer', 'text': f.a }
                    }))
                });
            } else if (faqScript) {
                faqScript.remove();
            }

        } else {
            const scriptJsonLd = document.getElementById('jsonld-article-schema');
            if (scriptJsonLd) scriptJsonLd.remove();
            const breadcrumbScript = document.getElementById('jsonld-breadcrumb-schema');
            if (breadcrumbScript) breadcrumbScript.remove();
            const faqScript = document.getElementById('jsonld-faq-schema');
            if (faqScript) faqScript.remove();
        }

    }, [selectedSlug, articles]);

    useEffect(() => { window.scrollTo(0, 0); }, [selectedSlug]);

    const activeArticle = articles.find(a => a.slug === selectedSlug);
    const pageTitle = (activeArticle?.seoTitle || activeArticle?.title || t('blog.listTitle')) + ' | PEPMAKE';
    const pageDescription = activeArticle?.excerpt || t('blog.listDesc');
    useEffect(() => {
        if (window.__PEPMAKE_PRERENDER__) window.__PEPMAKE_ARTICLE__ = activeArticle;
    }, [activeArticle]);
const categories = ['All', 'Peptide Science', 'Research Guides', "Buyer's Guides", 'GLP-1 & Metabolic Research', 'Tissue Repair Research', 'Longevity & Cellular Research', 'Skin & Dermal Research'];

    const filteredArticles = articles.filter(art => {
        const matchesCat = selectedCategory === 'All' || art.category === selectedCategory;
        const matchesSearch = art.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                              art.excerpt.toLowerCase().includes(searchQuery.toLowerCase()) ||
                              art.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
        return matchesCat && matchesSearch;
    });

    // Paginate the filtered list
    const totalPages = Math.max(1, Math.ceil(filteredArticles.length / ARTICLES_PER_PAGE));
    const safePage = Math.min(currentPage, totalPages);
    const paginatedArticles = filteredArticles.slice((safePage - 1) * ARTICLES_PER_PAGE, safePage * ARTICLES_PER_PAGE);

    return (
        <div style={{ background: 'var(--bg-primary)', color: 'var(--text-primary)', minHeight: '100vh', position: 'relative', overflowX: 'hidden' }}>
            
            <Helmet>
                <title>{pageTitle}</title>
                {activeArticle?.versions && activeArticle.indexable && [...activeArticle.versions, 'x-default'].map(code =>
                    <link key={code} rel="alternate" hreflang={code}
                        href={'https://pepmake.com' + localizedArticlePath(code === 'x-default' ? DEFAULT_LOCALE : code, activeArticle.slug)} />)}
                <meta name="description" content={pageDescription} />
                {activeArticle?.seoKeywords && <meta name="keywords" content={activeArticle.seoKeywords} />}
                <meta property="og:title" content={pageTitle} />
                <meta property="og:description" content={pageDescription} />
                <meta name="twitter:title" content={pageTitle} />
                <meta name="twitter:description" content={pageDescription} />
                {activeArticle && <meta property="og:type" content="article" />}
                {activeArticle?.image && <meta property="og:image" content={activeArticle.image} />}
                {activeArticle?.image && <meta name="twitter:image" content={activeArticle.image} />}
            </Helmet>

            {/* TOAST NOTIFICATION BADGE */}
            {toastMessage && (
                <div 
                    style={{
                        position: 'fixed',
                        bottom: '24px',
                        right: '24px',
                        zIndex: 9999,
                        backgroundColor: 'var(--text-primary)',
                        color: 'var(--bg-primary)',
                        padding: '12px 20px',
                        borderRadius: 'var(--border-radius-sm)',
                        boxShadow: '0 10px 25px rgba(0, 0, 0, 0.3)',
                        fontSize: '0.88rem',
                        fontWeight: 600,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        border: '1px solid var(--border-color)',
                        animation: 'fadeInUp 0.3s ease'
                    }}
                >
                    <span>{toastMessage}</span>
                </div>
            )}

            {/* VIEW 1: ARTICLE DETAIL VIEW */}
            {activeArticle ? (
                <div>
                    {activeArticle.indexable === false && <Helmet><meta name="robots" content="noindex" /></Helmet>}
                    <section className="page-hero">
                        <div className="section-container">
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '24px' }}>
                                <Link
                                    to={blogPath}
                                    className="page-eyebrow"
                                    style={{ textDecoration: 'none' }}
                                >
                                    ← {t('blog.back')}
                                </Link>
                                <span className="pill">{activeArticle.category}</span>
                            </div>

                            <h1 className="page-title">{activeArticle.title}</h1>
                            <ArticleLanguages locale={locale} slug={activeArticle.slug} versions={activeArticle.versions} />

                            <div className="meta-row" style={{ justifyContent: 'center', borderBottom: 'none', paddingBottom: 0, marginTop: '18px' }}>
                                <strong>{activeArticle.author}</strong>
                                <span>({activeArticle.authorRole})</span>
                                <time dateTime={activeArticle.publishedAt}>{activeArticle.publishedAt}</time>
                                <span>{activeArticle.readTime}</span>
                            </div>
                        </div>
                    </section>

                    <section className="section-y">
                        <div className="section-container" style={{ maxWidth: '900px' }}>

                    {/* Related Products Bar under Header */}
                    <div className="card" style={{ marginBottom: '30px', padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                        <span className="section-tag" style={{ margin: 0 }}>{t('blog.relatedStock')}</span>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            {getRelatedProducts(activeArticle).map((comp, idx) => (
                                <Link
                                    key={idx}
                                    to={`/products?detail=${encodeURIComponent(comp.name)}&q=${encodeURIComponent(comp.name)}`}
                                    className="pill"
                                    title={`Order in-stock ${comp.name} (CAS ${comp.cas}) sample`}
                                >
                                    <span>{comp.name}</span>
                                    <span style={{ fontSize: '0.65rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>{t('blog.inStock')}</span>
                                </Link>
                            ))}
                        </div>
                    </div>

                    {/* Article Cover Hero Image */}
                    {activeArticle.image && <div className="article-card-image-wrapper" style={{ marginBottom: '40px', borderRadius: 'var(--border-radius-md)', overflow: 'hidden', boxShadow: 'var(--shadow-md)' }}>
                        <img
                            src={activeArticle.image}
                            alt={activeArticle.coverAlt ?? activeArticle.title}
                            className="article-card-cover"
                            style={{ width: '100%', aspectRatio: '2 / 1', maxHeight: '420px', objectFit: 'cover', display: 'block', cursor: 'zoom-in' }}
                            onClick={() => setLightboxImage(activeArticle.image)}
                        />
                    </div>

                    }
                    {/* Article Markdown Main Content */}
                    <article className="markdown-article-body prose" style={{ margin: '0 auto' }}>
                        {activeArticle.content ? (
                            <SimpleMarkdownRenderer content={activeArticle.content} sourceHeadingIds={activeArticle.sourceHeadingIds} />
                        ) : (
                            <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                                <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '10px' }}>
                                    Article content failed to load
                                </div>
                                <p style={{ margin: '0 0 18px 0', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                                    This can happen temporarily on slow connections. Please retry.
                                </p>
                                <button
                                    type="button"
                                    className="btn btn-primary"
                                    onClick={() => setArticleRetryTick(t => t + 1)}
                                    style={{ padding: '10px 22px', fontWeight: 700, fontSize: '0.88rem' }}
                                >
                                    Retry Loading
                                </button>
                            </div>
                        )}
                    </article>


                    {activeArticle.content && (() => {
                        const products = new Set(getRelatedProducts(activeArticle).map(product => product.name.toLowerCase()));
                        const related = articles.filter(article => article.slug !== activeArticle.slug &&
                            getRelatedProducts(article).some(product => products.has(product.name.toLowerCase()))).slice(0, 4);
                        return related.length > 0 && (
                            <section className="card" style={{ marginTop: '32px', padding: '24px' }}>
                                <h2>{t('blog.relatedResearch')}</h2>
                                <ul>{related.map(article => (
                                    <li key={article.slug}><Link to={blogPath + '/' + encodeURIComponent(article.slug)}>{article.title}</Link></li>
                                ))}</ul>
                            </section>
                        );
                    })()}

                    {/* CTA Box to Products */}
                    <div className="card" style={{ marginTop: '40px', padding: '30px', textAlign: 'center' }}>
                        <h3 className="section-title">
                            {t('blog.ctaTitle')}
                        </h3>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: '0 auto 20px auto', maxWidth: '600px' }}>
                            {t('blog.ctaDesc')}
                        </p>
                        <Link to={localePath(locale, '/products')} className="btn btn-outline">
                            {t('blog.ctaButton')} &rarr;
                        </Link>
                    </div>
                        </div>
                    </section>
                </div>
            ) : selectedSlug ? (
                <section className="section-container section-y" aria-live="polite">
                    <p>{t(missingArticle ? 'blog.versionUnavailable' : 'blog.loading')}</p>
                    {missingArticle ? <a href={blogPath}>{t('blog.back')}</a> :
                        <button type="button" className="btn btn-secondary" onClick={() => setArticleRetryTick(tick => tick + 1)}>
                            {t('blog.retry')}
                        </button>}
                </section>
            ) : (

                /* VIEW 2: ARTICLES CATALOG LIST VIEW */
                <div>
                    <section className="page-hero">
                        <div className="section-container">
                            <span className="page-eyebrow">
                                <span className="eyebrow-num">06</span>
                                Research Library
                            </span>
                            <h1 className="page-title">{t('blog.listTitle')}</h1>
                            <p className="page-subtitle">{t('blog.listSubtitle')}</p>
                            <ArticleLanguages locale={locale} versions={LOCALE_CODES} />
                        </div>
                    </section>

                    <PressMarquee />

                    <section className="section-y">
                    <div className="section-container">
                        {/* Search Input Bar (Unified Search Bar System) */}
                        <div className="unified-search-wrapper" style={{ maxWidth: '100%' }}>
                            <span className="unified-search-icon">🔍</span>
                            <input
                                type="text" 
                                className="unified-search-input"
                                value={searchQuery}
                                onChange={(e) => handleSearchChange(e.target.value)}
                                placeholder={t('blog.searchPlaceholder')}
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    className="unified-search-clear"
                                    onClick={() => setSearchQuery('')}
                                    aria-label={t('blog.clearSearch')}
                                >
                                    ✕
                                </button>
                            )}
                        </div>

                        {/* Search Result Count */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
                            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                                {searchQuery ? t('blog.found', { count: filteredArticles.length }) : t('blog.count', { count: filteredArticles.length })}
                                {totalPages > 1 && (
                                    <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}> &nbsp;·&nbsp; {t('blog.page', { page: safePage, pages: totalPages })}</span>
                                )}
                            </span>
                        </div>

                        {/* Articles Grid Cards */}
                        {loadingArticles ? (
                            <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px 0' }}>
                                <div style={{ marginBottom: '20px', height: '44px', maxWidth: '600px', margin: '0 auto 20px auto' }}>
                                    <div className="skeleton-box" style={{ width: '100%', height: '44px', borderRadius: 'var(--border-radius-sm)' }}></div>
                                </div>
                                <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                                    {Array.from({ length: 4 }).map((_, i) => (
                                        <div key={i} className="skeleton-box" style={{ width: '80px', height: '32px', borderRadius: '20px' }}></div>
                                    ))}
                                </div>
                                <div className="skeleton-articles-grid">
                                    {Array.from({ length: 3 }).map((_, i) => (
                                        <div key={i} className="skeleton-article-card">
                                            <div className="skeleton-box skeleton-article-image"></div>
                                            <div className="skeleton-article-body">
                                                <div className="skeleton-box skeleton-article-tag"></div>
                                                <div className="skeleton-box skeleton-article-title"></div>
                                                <div className="skeleton-box skeleton-article-title-short"></div>
                                                <div className="skeleton-box skeleton-article-excerpt"></div>
                                                <div className="skeleton-box skeleton-article-excerpt-short"></div>
                                                <div className="skeleton-box skeleton-article-author"></div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : filteredArticles.length === 0 ? (
                            <div className="card blog-empty">
                                {t('blog.empty')}
                            </div>
                        ) : (
                            <div>
                            {articles.some(a => a.foreign) && (
                                <p className="blog-lang-notice" role="status">{t('blog.englishFallback')}</p>
                            )}
                            <div className="blog-article-grid">
                                {paginatedArticles.map(art => (
                                    <article key={art.id} className="card blog-article-card">
                                        <div className="blog-article-image">
                                            {art.image && <img
                                                src={art.image}
                                                alt={art.coverAlt ?? art.title}
                                                style={{ cursor: 'zoom-in' }}
                                                onClick={(e) => { e.stopPropagation(); setLightboxImage(art.image); }}
                                            />}
                                            <span className="pill blog-article-category">
                                                {art.category}
                                            </span>
                                        </div>

                                        <div className="blog-article-body">
                                            <div className="meta-row">
                                                <time dateTime={art.publishedAt}>{art.publishedAt}</time>
                                                <span>{art.readTime}</span>
                                            </div>
                                            <h2 className="blog-article-title">
                                                <Link to={art.foreign ? `${localePath('en', '/blog')}/${encodeURIComponent(art.slug)}` : `${blogPath}/${encodeURIComponent(art.slug)}`}>
                                                    {art.title}
                                                </Link>
                                            </h2>
                                            <p className="blog-article-excerpt">
                                                {art.excerpt}
                                            </p>

                                            {/* Related Products Tag Bar */}
                                            <div className="blog-related-row">
                                                <span className="blog-related-label">{t('blog.relatedProducts')}</span>
                                                {getRelatedProducts(art).map((comp, cIdx) => (
                                                    <Link
                                                        key={cIdx}
                                                        to={`/products?detail=${encodeURIComponent(comp.name)}&q=${encodeURIComponent(comp.name)}`}
                                                        className="pill"
                                                        title={`Order in-stock ${comp.name} (CAS ${comp.cas}) sample`}
                                                    >
                                                        <span>{comp.name}</span>
                                                        <span className="blog-instock">{t('blog.inStock')}</span>
                                                    </Link>
                                                ))}
                                            </div>

                                            {/* Article Action Footer */}
                                            <div className="blog-article-footer">
                                                <Link to={art.foreign ? `${localePath('en', '/blog')}/${encodeURIComponent(art.slug)}` : `${blogPath}/${encodeURIComponent(art.slug)}`}>
                                                    Read Article &rarr;
                                                </Link>
                                            </div>
                                        </div>
                                    </article>
                                ))}
                            </div>

                            {totalPages > 1 && (
                                <nav aria-label="Research articles pagination" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px', marginTop: '40px', flexWrap: 'wrap' }}>
                                    <button
                                        type="button"
                                        className="pill"
                                        onClick={() => changePage(safePage - 1)}
                                        disabled={safePage <= 1}
                                        aria-label="Previous page"
                                        style={{ cursor: safePage <= 1 ? 'not-allowed' : 'pointer', opacity: safePage <= 1 ? 0.4 : 1 }}
                                    >
                                        &larr; Prev
                                    </button>

                                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                                        <button
                                            key={p}
                                            type="button"
                                            className={`pill${p === safePage ? ' is-active' : ''}`}
                                            onClick={() => changePage(p)}
                                            aria-current={p === safePage ? 'page' : undefined}
                                            aria-label={`Page ${p}`}
                                            style={{ minWidth: '36px', justifyContent: 'center', cursor: 'pointer' }}
                                        >
                                            {p}
                                        </button>
                                    ))}

                                    <button
                                        type="button"
                                        className="pill"
                                        onClick={() => changePage(safePage + 1)}
                                        disabled={safePage >= totalPages}
                                        aria-label="Next page"
                                        style={{ cursor: safePage >= totalPages ? 'not-allowed' : 'pointer', opacity: safePage >= totalPages ? 0.4 : 1 }}
                                    >
                                        Next &rarr;
                                    </button>
                                </nav>
                            )}
                            </div>
                        )}
                    </div>
                    </section>
                </div>
            )}

            {/* Image Lightbox */}
            {lightboxImage && (
                <div className="image-lightbox-overlay" onClick={() => setLightboxImage(null)}>
                    <button
                        type="button"
                        className="image-lightbox-close"
                        onClick={() => setLightboxImage(null)}
                        aria-label="Close image preview"
                    >
                        &times;
                    </button>
                    <img
                        src={lightboxImage}
                        alt="Article preview"
                        onClick={(e) => e.stopPropagation()}
                    />
                </div>
            )}
        </div>
    );
}
