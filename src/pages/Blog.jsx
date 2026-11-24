import React, { useState, useEffect } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import '../styles/pages/blog.css';
import { useI18n } from '../i18n';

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
        image: 'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?auto=format&fit=crop&w=1200&q=80',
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
        image: 'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=1200&q=80',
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
        image: 'https://images.unsplash.com/photo-1507668077129-56e32842fceb?auto=format&fit=crop&w=1200&q=80',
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

// --- LIGHTWEIGHT MARKDOWN RENDERER ---
function SimpleMarkdownRenderer({ content }) {
    if (!content) return null;

    const lines = content.split('\n');
    const elements = [];
    let inCodeBlock = false;
    let codeBuffer = [];
    let codeLanguage = '';
    let inTable = false;
    let tableRows = [];

    const parseInline = (text) => {
        if (!text) return '';
        let formatted = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        formatted = formatted.replace(/\*(.*?)\*/g, '<em>$1</em>');
        formatted = formatted.replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');
        formatted = formatted.replace(/\$(.*?)\$/g, '<span class="inline-math">$1</span>');
        formatted = formatted.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="markdown-link" target="_blank" rel="noopener">$1</a>');

        return <span dangerouslySetInnerHTML={{ __html: formatted }} />;
    };

    const flushTable = (key) => {
        if (tableRows.length === 0) return null;
        const headerRow = tableRows[0];
        const bodyRows = tableRows.slice(2);

        const parseCells = (rowStr) => {
            return rowStr.split('|').slice(1, -1).map(c => c.trim());
        };

        const headers = parseCells(headerRow);

        const tableNode = (
            <div key={key} className="markdown-table-wrapper" style={{ overflowX: 'auto', margin: '24px 0' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                    <thead>
                        <tr style={{ background: 'var(--bg-tertiary)', borderBottom: '2px solid var(--border-color)' }}>
                            {headers.map((h, i) => (
                                <th key={i} style={{ padding: '12px 16px', textAlign: 'left', color: 'var(--text-primary)', fontWeight: 700 }}>
                                    {parseInline(h)}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {bodyRows.map((r, ri) => {
                            const cells = parseCells(r);
                            return (
                                <tr key={ri} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                    {cells.map((c, ci) => (
                                        <td key={ci} style={{ padding: '10px 16px' }}>
                                            {parseInline(c)}
                                        </td>
                                    ))}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        );

        tableRows = [];
        inTable = false;
        return tableNode;
    };

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        if (line.trim().startsWith('```')) {
            if (inCodeBlock) {
                elements.push(
                    <div key={`code-${i}`} style={{ background: '#0f172a', color: '#e2e8f0', padding: '18px 20px', borderRadius: '8px', margin: '20px 0', overflowX: 'auto', fontFamily: 'monospace', fontSize: '0.88rem', border: '1px solid #1e293b' }}>
                        {codeLanguage && <div style={{ fontSize: '0.75rem', color: '#0ea5e9', fontWeight: 700, marginBottom: '8px', textTransform: 'uppercase' }}>{codeLanguage}</div>}
                        <pre style={{ margin: 0 }}><code>{codeBuffer.join('\n')}</code></pre>
                    </div>
                );
                codeBuffer = [];
                inCodeBlock = false;
            } else {
                inCodeBlock = true;
                codeLanguage = line.trim().replace('```', '');
            }
            continue;
        }

        if (inCodeBlock) {
            codeBuffer.push(line);
            continue;
        }

        if (line.trim().startsWith('|')) {
            inTable = true;
            tableRows.push(line.trim());
            if (i === lines.length - 1 || !lines[i + 1].trim().startsWith('|')) {
                const tableEl = flushTable(`table-${i}`);
                if (tableEl) elements.push(tableEl);
            }
            continue;
        } else if (inTable) {
            const tableEl = flushTable(`table-${i}`);
            if (tableEl) elements.push(tableEl);
        }

        const trimmed = line.trim();

        if (trimmed === '---' || trimmed === '***') {
            elements.push(<hr key={`hr-${i}`} style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '30px 0' }} />);
            continue;
        }

        if (trimmed.startsWith('# ')) {
            elements.push(<h2 key={`h2-${i}`} style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-heading)', fontSize: '1.7rem', marginTop: '32px', marginBottom: '14px', lineHeight: 1.25 }}>{parseInline(trimmed.substring(2))}</h2>);
            continue;
        }
        if (trimmed.startsWith('## ')) {
            elements.push(<h2 key={`h2-${i}`} style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-heading)', fontSize: '1.45rem', marginTop: '30px', marginBottom: '14px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>{parseInline(trimmed.substring(3))}</h2>);
            continue;
        }
        if (trimmed.startsWith('### ')) {
            elements.push(<h3 key={`h3-${i}`} style={{ color: 'var(--accent-color)', fontFamily: 'var(--font-heading)', fontSize: '1.2rem', marginTop: '24px', marginBottom: '10px' }}>{parseInline(trimmed.substring(4))}</h3>);
            continue;
        }

        if (trimmed.startsWith('> ')) {
            const quoteContent = trimmed.substring(2);
            let alertStyle = { background: 'var(--bg-tertiary)', borderLeft: '4px solid var(--accent-color)', padding: '14px 18px', margin: '20px 0', borderRadius: '0 8px 8px 0', color: 'var(--text-secondary)' };
            
            if (quoteContent.includes('[!IMPORTANT]')) {
                alertStyle = { background: 'rgba(239, 68, 68, 0.08)', borderLeft: '4px solid #ef4444', padding: '14px 18px', margin: '20px 0', borderRadius: '0 8px 8px 0', color: 'var(--text-primary)' };
            } else if (quoteContent.includes('[!TIP]')) {
                alertStyle = { background: 'rgba(13, 148, 136, 0.08)', borderLeft: '4px solid #0d9488', padding: '14px 18px', margin: '20px 0', borderRadius: '0 8px 8px 0', color: 'var(--text-primary)' };
            } else if (quoteContent.includes('[!NOTE]')) {
                alertStyle = { background: 'rgba(14, 165, 233, 0.08)', borderLeft: '4px solid #0ea5e9', padding: '14px 18px', margin: '20px 0', borderRadius: '0 8px 8px 0', color: 'var(--text-primary)' };
            }

            elements.push(
                <blockquote key={`bq-${i}`} style={alertStyle}>
                    {parseInline(quoteContent.replace(/\[!(IMPORTANT|TIP|NOTE|WARNING)\]/g, ''))}
                </blockquote>
            );
            continue;
        }

        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
            elements.push(
                <li key={`li-${i}`} style={{ margin: '6px 0 6px 20px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                    {parseInline(trimmed.substring(2))}
                </li>
            );
            continue;
        }

        if (/^\d+\.\s/.test(trimmed)) {
            const contentStr = trimmed.replace(/^\d+\.\s/, '');
            elements.push(
                <li key={`nli-${i}`} style={{ margin: '6px 0 6px 20px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                    {parseInline(contentStr)}
                </li>
            );
            continue;
        }

        if (trimmed === '') {
            continue;
        }

        elements.push(
            <p key={`p-${i}`} style={{ color: 'var(--text-secondary)', lineHeight: 1.75, margin: '14px 0', fontSize: '1rem' }}>
                {parseInline(trimmed)}
            </p>
        );
    }

    return <div>{elements}</div>;
}

export default function Blog() {
    const { t } = useI18n();
    const [searchParams, setSearchParams] = useSearchParams();
    const { slug: slugParam } = useParams();
    const [articles, setArticles] = useState([]);
    const [loadingArticles, setLoadingArticles] = useState(true);
    const [selectedSlug, setSelectedSlug] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [toastMessage, setToastMessage] = useState('');
    const [lightboxImage, setLightboxImage] = useState(null);
    const [articleRetryTick, setArticleRetryTick] = useState(0);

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
        const fetchD1Articles = async () => {
            setLoadingArticles(true);
            try {
                const res = await fetch('/api/articles');
                const data = await res.json();
                if (data.success && Array.isArray(data.articles)) {
                    const formatted = data.articles.map(a => ({
                        id: a.slug,
                        slug: a.slug,
                        title: a.title,
                        excerpt: a.excerpt,
                        content: a.content || '',
                        category: a.category || 'Peptide Science',
                        author: a.author || 'PEPMAKE Researcher',
                        authorRole: a.author_role || 'Biochemist',
                        publishedAt: a.published_at || new Date().toISOString().split('T')[0],
                        readTime: a.read_time || '5 min read',
                        tags: Array.isArray(a.tags) ? a.tags : (a.tags ? a.tags.split(',') : []),
                        image: a.cover_image || 'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?auto=format&fit=crop&w=1200&q=80',
                        relatedProducts: a.related_products || '',
                        faq: a.faq_json ? (typeof a.faq_json === 'string' ? safeParseJson(a.faq_json) : a.faq_json) : []
                    }));
                    // Merge instead of replace: a slower list response must not
                    // clobber article content already loaded by the slug fetch.
                    setArticles(prev => {
                        const prevBySlug = new Map(prev.map(item => [item.slug, item]));
                        return formatted.map(f => {
                            const existing = prevBySlug.get(f.slug);
                            if (existing && existing.content) {
                                return { ...f, content: existing.content, faq: existing.faq && existing.faq.length ? existing.faq : f.faq };
                            }
                            return f;
                        });
                    });
                } else {
                    setArticles(prev => (prev && prev.length ? prev : ARTICLES_DATABASE));
                }
            } catch (e) {
                console.warn('[Blog] D1 API fetch failed, using fallback articles:', e);
                setArticles(prev => (prev && prev.length ? prev : ARTICLES_DATABASE));
            } finally {
                setLoadingArticles(false);
            }
        };
        fetchD1Articles();
    }, []);

    // Fetch specific full article content when selecting a slug
    useEffect(() => {
        if (!selectedSlug) return;
        const fetchSingleArticle = async (retries = 3) => {
            try {
                const res = await fetch(`/api/articles?slug=${encodeURIComponent(selectedSlug)}`);
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const data = await res.json();
                if (data.success && data.article && data.article.content) {
                    const a = data.article;
                    setArticles(prev => {
                        const exists = prev.some(item => item.slug === a.slug);
                        const updatedItem = {
                            id: a.slug,
                            slug: a.slug,
                            title: a.title,
                            excerpt: a.excerpt,
                            content: a.content,
                            category: a.category || 'Peptide Science',
                            author: a.author,
                            authorRole: a.author_role,
                            publishedAt: a.published_at,
                            readTime: a.read_time,
                            tags: Array.isArray(a.tags) ? a.tags : (a.tags ? a.tags.split(',') : []),
                            image: a.cover_image,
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

    // Parse URL slug parameter on mount / URL change
    useEffect(() => {
        const slug = searchParams.get('slug') || slugParam || null;
        setSelectedSlug(slug || null);
    }, [searchParams, slugParam]);

    // SEO Injection
    useEffect(() => {
        const activeArticle = articles.find(a => a.slug === selectedSlug);

        if (activeArticle) {
            document.title = `${activeArticle.title} | PEPMAKE`;

            const updateMetaTag = (attrName, attrValue, content) => {
                let element = document.querySelector(`meta[${attrName}="${attrValue}"]`);
                if (!element) {
                    element = document.createElement('meta');
                    element.setAttribute(attrName, attrValue);
                    document.head.appendChild(element);
                }
                element.setAttribute('content', content);
            };

            updateMetaTag('name', 'description', activeArticle.excerpt);
            updateMetaTag('name', 'keywords', activeArticle.tags.join(', ') + ', peptide research, HPLC purity');
            updateMetaTag('property', 'og:title', activeArticle.title);
            updateMetaTag('property', 'og:description', activeArticle.excerpt);
            updateMetaTag('property', 'og:image', activeArticle.image);
            updateMetaTag('property', 'og:type', 'article');
            updateMetaTag('name', 'twitter:card', 'summary_large_image');
            updateMetaTag('name', 'twitter:title', activeArticle.title);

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
                        'url': 'https://pepmake.com/favicon.svg'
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
                    { '@type': 'ListItem', 'position': 2, 'name': 'Research Library', 'item': 'https://pepmake.com/blog' },
                    { '@type': 'ListItem', 'position': 3, 'name': activeArticle.title, 'item': `https://pepmake.com/blog/${activeArticle.slug}` }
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
            document.title = t('blog.listTitle') + ' | PEPMAKE';
            let metaDesc = document.querySelector('meta[name="description"]');
            if (!metaDesc) {
                metaDesc = document.createElement('meta');
                metaDesc.setAttribute('name', 'description');
                document.head.appendChild(metaDesc);
            }
            metaDesc.setAttribute('content', t('blog.listDesc'));

            const scriptJsonLd = document.getElementById('jsonld-article-schema');
            if (scriptJsonLd) scriptJsonLd.remove();
            const breadcrumbScript = document.getElementById('jsonld-breadcrumb-schema');
            if (breadcrumbScript) breadcrumbScript.remove();
            const faqScript = document.getElementById('jsonld-faq-schema');
            if (faqScript) faqScript.remove();
        }

        window.scrollTo(0, 0);
    }, [selectedSlug, articles, t]);

    const activeArticle = articles.find(a => a.slug === selectedSlug);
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
        <div style={{ background: 'var(--bg-primary)', color: 'var(--text-primary)', minHeight: '100vh', paddingBottom: '80px', position: 'relative', overflowX: 'hidden' }}>
            
            {/* TOAST NOTIFICATION BADGE */}
            {toastMessage && (
                <div 
                    style={{
                        position: 'fixed',
                        bottom: '24px',
                        right: '24px',
                        zIndex: 9999,
                        backgroundColor: '#0f172a',
                        color: '#ffffff',
                        padding: '12px 20px',
                        borderRadius: 'var(--border-radius-sm)',
                        boxShadow: '0 10px 25px rgba(0, 0, 0, 0.3)',
                        fontSize: '0.88rem',
                        fontWeight: 600,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        border: '1px solid var(--accent-color)',
                        animation: 'fadeInUp 0.3s ease'
                    }}
                >
                    <span>{toastMessage}</span>
                </div>
            )}

            {/* VIEW 1: ARTICLE DETAIL VIEW */}
            {activeArticle ? (
                <div style={{ maxWidth: '900px', margin: '0 auto', padding: '40px 20px' }}>
                    {/* Navigation Breadcrumb */}
                    <div style={{ marginBottom: '30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Link
                            to="/blog"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--accent-color)', fontWeight: 700, textDecoration: 'none', fontSize: '0.9rem' }}
                        >
                            ← {t('blog.back')}
                        </Link>
                        <span style={{ fontSize: '0.8rem', background: 'var(--bg-tertiary)', padding: '4px 12px', borderRadius: '12px', color: 'var(--text-secondary)' }}>
                            {activeArticle.category}
                        </span>
                    </div>

                    {/* Article Header & Metadata */}
                    <header style={{ marginBottom: '36px' }}>
                        <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '2.4rem', lineHeight: 1.25, color: 'var(--text-primary)', marginBottom: '20px' }}>
                            {activeArticle.title}
                        </h1>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', color: 'var(--text-secondary)', fontSize: '0.88rem', flexWrap: 'wrap', borderBottom: '1px solid var(--border-color)', paddingBottom: '20px' }}>
                            <div>
                                <strong>{activeArticle.author}</strong> <span style={{ color: 'var(--text-muted)' }}>({activeArticle.authorRole})</span>
                            </div>
                            <div>•</div>
                            <time dateTime={activeArticle.publishedAt}>📅 {activeArticle.publishedAt}</time>
                            <div>•</div>
                            <span>⏱️ {activeArticle.readTime}</span>
                        </div>
                    </header>

                    {/* CRO: Related Products Bar under Header */}
                    <div style={{ marginBottom: '30px', padding: '16px 20px', borderRadius: 'var(--border-radius-sm)', backgroundColor: 'rgba(13, 148, 136, 0.05)', border: '1px solid rgba(13, 148, 136, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '1.2rem' }}>🧪</span>
                            <span style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-primary)' }}>Related Products (In Stock):</span>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            {getRelatedProducts(activeArticle).map((comp, idx) => (
                                <Link
                                    key={idx}
                                    to={`/products?detail=${encodeURIComponent(comp.name)}&q=${encodeURIComponent(comp.name)}`}
                                    style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '6px',
                                        padding: '5px 10px',
                                        borderRadius: 'var(--border-radius-sm)',
                                        backgroundColor: 'var(--bg-primary)',
                                        border: '1px solid var(--accent-color)',
                                        color: 'var(--accent-color)',
                                        fontWeight: 700,
                                        fontSize: '0.8rem',
                                        textDecoration: 'none',
                                        boxShadow: '0 2px 6px rgba(13, 148, 136, 0.15)'
                                    }}
                                    title={`Order in-stock ${comp.name} (CAS ${comp.cas}) sample`}
                                >
                                    <span>🧪 {comp.name}</span>
                                    <span style={{ fontSize: '0.65rem', backgroundColor: 'var(--accent-color)', color: '#fff', padding: '1px 4px', borderRadius: '2px' }}>In Stock</span>
                                </Link>
                            ))}
                        </div>
                    </div>

                    {/* Article Cover Hero Image */}
                    <div className="article-card-image-wrapper" style={{ marginBottom: '40px', borderRadius: 'var(--border-radius-md)', overflow: 'hidden', boxShadow: 'var(--shadow-md)' }}>
                        <img
                            src={activeArticle.image}
                            alt={activeArticle.title}
                            className="article-card-cover"
                            style={{ width: '100%', maxHeight: '420px', objectFit: 'cover', display: 'block', cursor: 'zoom-in' }}
                            onClick={() => setLightboxImage(activeArticle.image)}
                        />
                    </div>

                    {/* Article Markdown Main Content */}
                    <article className="markdown-article-body" style={{ background: 'var(--bg-secondary)', padding: '36px', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
                        {activeArticle.content ? (
                            <SimpleMarkdownRenderer content={activeArticle.content} />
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


                    {/* CTA Box to Products */}
                    <div style={{ marginTop: '40px', background: 'var(--accent-light)', border: '1px solid var(--border-color)', padding: '30px', borderRadius: 'var(--border-radius-md)', textAlign: 'center' }}>
                        <h3 style={{ color: 'var(--accent-color)', margin: '0 0 10px 0', fontFamily: 'var(--font-heading)' }}>
                            Looking for Certified Research Peptides?
                        </h3>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '20px', maxWidth: '600px', margin: '0 auto 20px auto' }}>
                            All PEPMAKE compounds are synthesis-verified by independent third-party HPLC &amp; ESI-MS testing with guaranteed ≥99% purity.
                        </p>
                        <Link to="/products" style={{ display: 'inline-block', padding: '12px 28px', background: 'var(--accent-color)', color: '#ffffff', textDecoration: 'none', borderRadius: 'var(--border-radius-sm)', fontWeight: 700, fontSize: '0.9rem', boxShadow: 'var(--shadow-sm)' }}>
                            View Product Catalog &rarr;
                        </Link>
                    </div>
                </div>
            ) : (

                /* VIEW 2: ARTICLES CATALOG LIST VIEW */
                <div>
                    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '80px 20px 80px 20px', width: '100%', boxSizing: 'border-box', overflow: 'hidden' }}>
                        <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '2.2rem', fontWeight: 700, color: 'var(--text-primary)', textAlign: 'center', marginBottom: '8px' }}>
                            {t('blog.listTitle')}
                        </h1>
                        <p style={{ textAlign: 'center', color: 'var(--text-muted)', marginBottom: '24px' }}>
                            {t('blog.listSubtitle')}
                        </p>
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
                                    aria-label="Clear article search"
                                >
                                    ✕
                                </button>
                            )}
                        </div>

                        {/* Search Result Count */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
                            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                                {searchQuery ? `Found ${filteredArticles.length} article${filteredArticles.length !== 1 ? 's' : ''}` : `${filteredArticles.length} research article${filteredArticles.length !== 1 ? 's' : ''}`}
                                {totalPages > 1 && (
                                    <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}> &nbsp;·&nbsp; Page {safePage} of {totalPages}</span>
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
                            <div style={{ textAlign: 'center', padding: '60px', background: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-md)', color: 'var(--text-muted)' }}>
                                No research articles found matching your criteria.
                            </div>
                        ) : (
                            <div style={{ overflow: 'hidden', width: '100%' }}>
                            <style>{`
                                .blog-article-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 24px; width: 100%; max-width: 100%; box-sizing: border-box; overflow: hidden; }
                                .blog-article-item { display: flex; flex-direction: column; background: var(--bg-secondary); border: 1px solid var(--border-color); border-radius: var(--border-radius-md); overflow: hidden; box-shadow: var(--shadow-sm); width: 100%; max-width: 100%; min-width: 0; box-sizing: border-box; }
                                .blog-article-body { padding: 24px; flex: 1; display: flex; flex-direction: column; box-sizing: border-box; overflow: hidden; max-width: 100%; }
                                @media (max-width: 480px) {
                                    .blog-article-grid { grid-template-columns: 1fr !important; gap: 14px !important; }
                                    .blog-article-item { width: 100% !important; max-width: 100vw !important; min-width: 0 !important; box-sizing: border-box !important; }
                                    .blog-article-body { padding: 14px !important; }
                                    .blog-article-image { height: 130px !important; }
                                }
                            `}</style>
                            <div className="blog-article-grid">
                                {paginatedArticles.map(art => (
                                    <article key={art.id} className="blog-article-item">
                                        <div className="blog-article-image" style={{ height: '200px', overflow: 'hidden', position: 'relative' }}>
                                            <img
                                                src={art.image}
                                                alt={art.title}
                                                style={{ width: '100%', height: '100%', objectFit: 'cover', cursor: 'zoom-in' }}
                                                onClick={(e) => { e.stopPropagation(); setLightboxImage(art.image); }}
                                            />
                                            <span style={{ position: 'absolute', top: '12px', left: '12px', background: 'rgba(15, 23, 42, 0.85)', backdropFilter: 'blur(4px)', color: 'var(--accent-color)', fontSize: '0.75rem', fontWeight: 700, padding: '4px 10px', borderRadius: '12px' }}>
                                                {art.category}
                                            </span>
                                        </div>

                                        <div className="blog-article-body">
                                            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
                                                {art.publishedAt} • {art.readTime}
                                            </div>
                                            <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.2rem', color: 'var(--text-primary)', margin: '0 0 10px 0', lineHeight: 1.35 }}>
                                                <Link to={`/blog/${art.slug}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                                                    {art.title}
                                                </Link>
                                            </h2>
                                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.86rem', lineHeight: 1.55, margin: '0 0 16px 0', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                                {art.excerpt}
                                            </p>

                                            {/* CRO: Related Products Tag Bar (Flex-Wrap + Compact Product Names) */}
                                            <div style={{ marginTop: 'auto', marginBottom: '16px', paddingTop: '12px', borderTop: '1px dashed var(--border-color)', display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center', width: '100%', boxSizing: 'border-box' }}>
                                                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)' }}>Related Products:</span>
                                                {getRelatedProducts(art).map((comp, cIdx) => (
                                                    <Link
                                                        key={cIdx}
                                                        to={`/products?detail=${encodeURIComponent(comp.name)}&q=${encodeURIComponent(comp.name)}`}
                                                        style={{
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            gap: '4px',
                                                            fontSize: '0.7rem',
                                                            fontWeight: 600,
                                                            padding: '3px 7px',
                                                            borderRadius: '4px',
                                                            backgroundColor: 'rgba(13, 148, 136, 0.08)',
                                                            color: 'var(--accent-color)',
                                                            border: '1px solid rgba(13, 148, 136, 0.2)',
                                                            textDecoration: 'none',
                                                            maxWidth: '100%',
                                                            boxSizing: 'border-box'
                                                        }}
                                                        title={`Order in-stock ${comp.name} (CAS ${comp.cas}) sample`}
                                                    >
                                                        <span>🧪 {comp.name}</span>
                                                        <span style={{ fontSize: '0.62rem', backgroundColor: 'var(--accent-color)', color: '#fff', padding: '0 3px', borderRadius: '2px', whiteSpace: 'nowrap' }}>In Stock</span>
                                                    </Link>
                                                ))}
                                            </div>

                                            {/* Article Action Footer */}
                                            <div style={{ paddingTop: '12px', borderTop: '1px solid var(--border-color)', width: '100%', textAlign: 'right' }}>
                                                <Link
                                                    to={`/blog/${art.slug}`}
                                                    style={{ color: 'var(--accent-color)', fontWeight: 700, textDecoration: 'none', fontSize: '0.82rem' }}
                                                >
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
                                        onClick={() => changePage(safePage - 1)}
                                        disabled={safePage <= 1}
                                        aria-label="Previous page"
                                        style={{
                                            padding: '8px 14px', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-color)',
                                            background: 'var(--bg-secondary)', color: 'var(--text-primary)', fontWeight: 600, fontSize: '0.85rem',
                                            cursor: safePage <= 1 ? 'not-allowed' : 'pointer', opacity: safePage <= 1 ? 0.4 : 1
                                        }}
                                    >
                                        &larr; Prev
                                    </button>

                                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                                        <button
                                            key={p}
                                            type="button"
                                            onClick={() => changePage(p)}
                                            aria-current={p === safePage ? 'page' : undefined}
                                            aria-label={`Page ${p}`}
                                            style={{
                                                minWidth: '36px', padding: '8px 0', borderRadius: 'var(--border-radius-sm)',
                                                border: p === safePage ? '1px solid var(--accent-color)' : '1px solid var(--border-color)',
                                                background: p === safePage ? 'var(--accent-color)' : 'var(--bg-secondary)',
                                                color: p === safePage ? '#ffffff' : 'var(--text-primary)',
                                                fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer'
                                            }}
                                        >
                                            {p}
                                        </button>
                                    ))}

                                    <button
                                        type="button"
                                        onClick={() => changePage(safePage + 1)}
                                        disabled={safePage >= totalPages}
                                        aria-label="Next page"
                                        style={{
                                            padding: '8px 14px', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-color)',
                                            background: 'var(--bg-secondary)', color: 'var(--text-primary)', fontWeight: 600, fontSize: '0.85rem',
                                            cursor: safePage >= totalPages ? 'not-allowed' : 'pointer', opacity: safePage >= totalPages ? 0.4 : 1
                                        }}
                                    >
                                        Next &rarr;
                                    </button>
                                </nav>
                            )}
                            </div>
                        )}
                    </div>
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
