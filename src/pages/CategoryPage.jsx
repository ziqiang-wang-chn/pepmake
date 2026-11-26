import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useI18n } from '../i18n';
import { coaForPack, getProductDetails, parseSpec } from '../data/productDetails';
import '../styles/pages/products.css';

const CATEGORY_META_ES = {
    'glp-1-research': { name: 'Péptidos de investigación GLP-1', title: 'Péptidos de investigación GLP-1 — análogos GIP/GLP-1 | PEPMAKE', intro: 'Agonistas del receptor GLP-1 y compuestos de la vía incretina estudiados en modelos de investigación metabólica y endocrinológica, como semaglutida, tirzepatida y retatrutida.' },
    'tissue-repair-research': { name: 'Péptidos de investigación de reparación tisular', title: 'Péptidos de investigación de reparación tisular — BPC-157, TB-500 | PEPMAKE', intro: 'Péptidos investigados en modelos de remodelación tisular, angiogénesis y matriz extracelular, incluyendo BPC-157, TB-500 y GHK-Cu.' },
    'longevity-research': { name: 'Péptidos de investigación de longevidad', title: 'Péptidos de investigación de longevidad y celular | PEPMAKE', intro: 'Compuestos examinados en investigación de senescencia celular, función mitocondrial y longevidad.' },
    'metabolic-research': { name: 'Péptidos de investigación metabólica', title: 'Péptidos de investigación metabólica — AOD-9604, MOTS-C | PEPMAKE', intro: 'Péptidos relevantes para la investigación de vías metabólicas, incluyendo AOD-9604 y MOTS-C.' },
    'neuropeptide-research': { name: 'Péptidos de investigación neuropeptídica', title: 'Neuropeptidos de investigación — Selank, Semax | PEPMAKE', intro: 'Neuropeptidos utilizados en modelos de investigación neurocientífica y conductual.' },
    'nootropic-research': { name: 'Péptidos nootrópicos de investigación', title: 'Péptidos nootrópicos de investigación | PEPMAKE', intro: 'Compuestos peptídicos investigados en modelos de cognición y neurofisiología.' },
    'antioxidant-research': { name: 'Péptidos antioxidantes de investigación', title: 'Péptidos antioxidantes de investigación — Glutatión | PEPMAKE', intro: 'Péptidos y compuestos utilizados en investigación de estrés oxidativo y vías antioxidantes.' },
    'mitochondrial-research': { name: 'Péptidos de investigación mitocondrial', title: 'Péptidos de investigación mitocondrial — SS-31, MOTS-C | PEPMAKE', intro: 'Péptidos estudiados en biología mitocondrial, incluyendo SS-31 y MOTS-C.' },
    'antimicrobial-research': { name: 'Péptidos antimicrobianos de investigación', title: 'Péptidos antimicrobianos de investigación — LL-37 | PEPMAKE', intro: 'Péptidos antimicrobianos investigados en modelos de microbiología e inmunología.' },
    'copper-peptide-research': { name: 'Compuestos de péptidos de cobre', title: 'Compuestos de péptidos de cobre — GHK-Cu, AHK-Cu | PEPMAKE', intro: 'Péptidos de unión a cobre utilizados en modelos de investigación dérmica y matriz extracelular.' },
    'dermal-research': { name: 'Péptidos de investigación dérmica', title: 'Péptidos de investigación dérmica | PEPMAKE', intro: 'Péptidos relevantes para la investigación de la biología dérmica.' },
    'melanocortin-research': { name: 'Péptidos de investigación de melanocortina', title: 'Péptidos de investigación de melanocortina | PEPMAKE', intro: 'Ligandos del receptor de melanocortina utilizados en modelos de biología de receptores.' },
    'growth-hormone-research': { name: 'Péptidos de investigación de hormona de crecimiento', title: 'Péptidos de investigación de hormona de crecimiento — GHRP, análogos GHRH | PEPMAKE', intro: 'Secretagogos de hormona de crecimiento estudiados en modelos de endocrinología.' },
    'hormone-research': { name: 'Péptidos de investigación hormonal', title: 'Péptidos de investigación hormonal — HCG, análogos HMG | PEPMAKE', intro: 'Hormonas peptídicas y análogos utilizados en modelos de endocrinología.' },
    'research-blends': { name: 'Mezclas de péptidos de investigación', title: 'Mezclas de péptidos de investigación — BPC-157 + TB-500, GLOW | PEPMAKE', intro: 'Combinaciones pre-medidas de péptidos de investigación, incluyendo GLOW y KLOW.' },
    'lab-supplies': { name: 'Suministros y solventes de laboratorio', title: 'Suministros de laboratorio — Agua bacteriostática | PEPMAKE', intro: 'Solventes y suministros utilizados en protocolos de reconstitución y manejo de péptidos.' },
};

const CATEGORY_META = {
    'glp-1-research': {
        name: 'GLP-1 Research Peptides',
        title: 'GLP-1 Research Peptides — GIP/GLP-1 Analogs | PEPMAKE',
        intro: 'GLP-1 receptor agonist and incretin pathway compounds studied in metabolic and endocrinology research models, including Semaglutide, Tirzepatide and Retatrutide.',
    },
    'tissue-repair-research': {
        name: 'Tissue Repair Research Peptides',
        title: 'Tissue Repair Research Peptides — BPC-157, TB-500 | PEPMAKE',
        intro: 'A selection of peptides investigated in tissue remodeling, angiogenesis, and extracellular matrix research models, including BPC-157, TB-500, and GHK-Cu.',
    },
    'longevity-research': {
        name: 'Longevity Research Peptides',
        title: 'Longevity & Cellular Research Peptides | PEPMAKE',
        intro: 'Compounds examined in cellular senescence, mitochondrial function, and longevity research workflows.',
    },
    'metabolic-research': {
        name: 'Metabolic Research Peptides',
        title: 'Metabolic Research Peptides — AOD-9604, MOTS-C | PEPMAKE',
        intro: 'Peptides relevant to metabolic pathway research, including AOD-9604, MOTS-C, and related compounds.',
    },
    'neuropeptide-research': {
        name: 'Neuropeptide Research Peptides',
        title: 'Neuropeptide Research Peptides — Selank, Semax | PEPMAKE',
        intro: 'Neuropeptides used in neuroscience and behavioral research models, including Selank, Semax, DSIP, and oxytocin.',
    },
    'nootropic-research': {
        name: 'Nootropic Research Peptides',
        title: 'Nootropic Research Peptides — Semax, Noopept Class | PEPMAKE',
        intro: 'Peptide compounds investigated in cognitive and neurophysiology research models.',
    },
    'antioxidant-research': {
        name: 'Antioxidant Research Peptides',
        title: 'Antioxidant Research Peptides — Glutathione | PEPMAKE',
        intro: 'Peptides and compounds used in oxidative stress and antioxidant pathway research.',
    },
    'mitochondrial-research': {
        name: 'Mitochondrial Research Peptides',
        title: 'Mitochondrial Research Peptides — SS-31, MOTS-C | PEPMAKE',
        intro: 'Peptides studied in mitochondrial biology research, including SS-31 and MOTS-C.',
    },
    'antimicrobial-research': {
        name: 'Antimicrobial Research Peptides',
        title: 'Antimicrobial Research Peptides — LL-37 | PEPMAKE',
        intro: 'Antimicrobial peptides investigated in microbiology and immunology research models, including LL-37.',
    },
    'copper-peptide-research': {
        name: 'Copper Peptide Research Compounds',
        title: 'Copper Peptide Research Compounds — GHK-Cu, AHK-Cu | PEPMAKE',
        intro: 'Copper-binding peptides used in dermal and extracellular matrix research models, including GHK-Cu and AHK-Cu.',
    },
    'dermal-research': {
        name: 'Dermal & Skin Research Peptides',
        title: 'Dermal Research Peptides | PEPMAKE',
        intro: 'Peptides relevant to dermal biology research.',
    },
    'melanocortin-research': {
        name: 'Melanocortin Research Peptides',
        title: 'Melanocortin Research Peptides | PEPMAKE',
        intro: 'Melanocortin receptor ligands used in receptor biology research models.',
    },
    'growth-hormone-research': {
        name: 'Growth Hormone Research Peptides',
        title: 'Growth Hormone Research Peptides — GHRP, GHRH Analogs | PEPMAKE',
        intro: 'Growth hormone secretagogue and related peptides studied in endocrinology research models, including GHRP-2, GHRP-6, Ipamorelin, and Sermorelin.',
    },
    'hormone-research': {
        name: 'Hormone Research Peptides',
        title: 'Hormone Research Peptides — HCG, HMG Analogs | PEPMAKE',
        intro: 'Peptide hormones and analogs used in endocrinology research models.',
    },
    'research-blends': {
        name: 'Research Peptide Blends',
        title: 'Research Peptide Blends — BPC-157 + TB-500, GLOW | PEPMAKE',
        intro: 'Pre-measured research peptide combinations, including BPC-157 + TB-500, GLOW, and KLOW blends.',
    },
    'lab-supplies': {
        name: 'Laboratory Supplies & Solvents',
        title: 'Laboratory Supplies & Solvents — Bacteriostatic Water | PEPMAKE',
        intro: 'Laboratory solvents and supplies used in peptide reconstitution and handling workflows.',
    },
};

const LEGACY_CATEGORIES = {
    'glp-1-research': 'glp-1-agonists',
    'tissue-repair-research': 'recovery-peptides',
    'longevity-research': 'anti-aging',
    'metabolic-research': 'metabolic',
    'neuropeptide-research': 'neuropeptide',
    'nootropic-research': 'nootropic',
    'antioxidant-research': 'antioxidant',
    'mitochondrial-research': 'mitochondrial',
    'antimicrobial-research': 'antimicrobial',
    'copper-peptide-research': 'copper-peptides',
    'dermal-research': 'cosmetic',
    'melanocortin-research': 'melanocortin',
    'growth-hormone-research': 'growth-hormone',
    'hormone-research': 'hormone',
    'research-blends': 'blends',
    'lab-supplies': 'supplies',
};

export default function CategoryPage() {
    const { category } = useParams();
    const { lang, t } = useI18n();
    const meta = (lang === 'es' && CATEGORY_META_ES[category]) ? CATEGORY_META_ES[category] : (CATEGORY_META[category] || null);
    const es = lang === 'es';
    const prefix = es ? '/es' : '';
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const categoryProducts = products.filter(({ category: key }) => key === category || key === LEGACY_CATEGORIES[category]);

    useEffect(() => {
        let mounted = true;
        fetch('/api/products')
            .then(res => {
                if (!res.ok) throw new Error('Catalog unavailable');
                return res.json();
            })
            .then(data => {
                if (mounted) {
                    if (!data.success || !Array.isArray(data.products)) throw new Error('Catalog unavailable');
                    setProducts(data.products);
                    setLoading(false);
                }
            })
            .catch(() => {
                if (mounted) {
                    setLoadError(true);
                    setLoading(false);
                }
            });
        return () => { mounted = false; };
    }, []);

    if (!meta) {
        return (
            <div style={{ minHeight: '60vh', padding: '120px 20px', textAlign: 'center' }}>
                <Helmet><meta name="robots" content="noindex, nofollow" /></Helmet>
                <h1>{t('category.notFound')}</h1>
                <p style={{ color: 'var(--text-muted)' }}>{t('category.notFoundDesc')}</p>
                <Link to={prefix + "/products"} style={{ color: 'var(--text-primary)', fontWeight: 700 }}>{t('category.browseAll')}</Link>
            </div>
        );
    }

    const description = meta.intro + (es
        ? ' Compare las presentaciones, la cantidad por caja y la documentación disponible.'
        : ' Compare pack sizes, quantities per box and available quality documentation.');

    return (
        <>
            <Helmet>
                <title>{meta.title}</title>
                <meta name="description" content={description} />
                <script type="application/ld+json">
                    {JSON.stringify({
                        "@context": "https://schema.org",
                        "@type": "ItemList",
                        "name": meta.name,
                        "url": `https://pepmake.com${prefix}/category/${category}`,
                        "numberOfItems": categoryProducts.length,
                        "itemListElement": categoryProducts.map((p, i) => ({
                            "@type": "ListItem",
                            "position": i + 1,
                            "name": p.name,
                            "url": `https://pepmake.com${prefix}/products/${p.slug || p.id}`,
                        })),
                        "itemListOrder": "https://schema.org/ItemListOrderAscending",
                    })}
                </script>
            </Helmet>
            <section className="page-hero">
                <div className="section-container">
                    <nav aria-label="Breadcrumb" className="catalog-breadcrumb">
                        <Link to={prefix || "/"}>{t('category.breadcrumbHome')}</Link>
                        {' / '}
                        <Link to={prefix + "/products"}>{t('category.breadcrumbProducts')}</Link>
                        {' / '}
                        <span>{meta.name}</span>
                    </nav>
                    <h1 className="page-title">{meta.name}</h1>
                    <p className="page-subtitle">{meta.intro}</p>
                </div>
            </section>

            <section className="section-y">
                <div className="section-container">

                    {loading ? (
                        <p style={{ color: 'var(--text-muted)' }}>{t('category.loading')}</p>
                    ) : loadError ? (
                        <p role="status">{es ? 'No se pudo cargar el catálogo. Vuelve a cargar la página.' : 'The catalog could not load. Refresh the page to try again.'}</p>
                    ) : categoryProducts.length === 0 ? (
                        <p style={{ color: 'var(--text-muted)' }}>{t('category.empty')}</p>
                    ) : (
                        <div className="products-grid compact-grid category-grid">
                            {categoryProducts.map((product) => {
                                const productPath = prefix + '/products/' + encodeURIComponent(product.slug || product.id);
                                const specs = (product.specs || []).map(parseSpec).filter(({ label }) => label);
                                const details = getProductDetails(product.id);
                                const hasUnassignedReport = details?.coa?.some(({ spec }) => spec === null);
                                return (
                                    <article className="product-card compact-card category-card" key={product.id}>
                                        {product.image && (
                                            <Link to={productPath} className="product-image-wrapper compact-image-wrapper" tabIndex={-1} aria-hidden="true">
                                                <img src={product.image} alt="" loading="lazy" decoding="async" width="300" height="300" />
                                            </Link>
                                        )}
                                        <div className="compact-card-body category-card-body">
                                            <h2 className="category-card-title"><Link to={productPath}>{product.name}</Link></h2>
                                            {product.purity && category !== 'lab-supplies' && (
                                                <p className="category-card-chemical">{es ? 'Pureza de catálogo' : 'Catalog purity'} {product.purity}</p>
                                            )}
                                            {specs.length ? (
                                                <ul className="category-pack-list" aria-label={es ? 'Presentaciones disponibles' : 'Available packs'}>
                                                    {specs.map((pack, index) => {
                                                        const report = coaForPack(details, pack.label);
                                                        return (
                                                            <li key={index}>
                                                                <span>{pack.amount == null ? pack.label : (
                                                                    <>{pack.amount} {pack.unit} / vial · {pack.vials} {es ? (pack.vials === 1 ? 'vial por caja' : 'viales por caja') : (pack.vials === 1 ? 'vial per box' : 'vials per box')}</>
                                                                )}</span>
                                                                {report && <a href={report.url} aria-label={(es ? 'Informe de muestra para ' : 'Sample report for ') + product.name + ' ' + pack.label}>{es ? 'Informe de muestra' : 'Sample report'}</a>}
                                                            </li>
                                                        );
                                                    })}
                                                </ul>
                                            ) : <p className="category-card-chemical">{es ? 'Consultar presentaciones' : 'Ask about pack options'}</p>}
                                            <div className="category-card-actions">
                                                <Link to={productPath}>{es ? 'Ver producto' : 'View product'} <span aria-hidden="true">→</span></Link>
                                                <Link to={productPath + (hasUnassignedReport ? '#archived-sample-reports' : '#batch-documentation')}>
                                                    {hasUnassignedReport
                                                        ? (es ? 'Informes archivados' : 'Archived reports')
                                                        : (es ? 'Documentación de lote' : 'Lot documentation')}
                                                </Link>
                                            </div>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}

                    <div className="catalog-note is-bottom">
                        {t('common.ruo')}{' '}<Link to={prefix + '/quality#batch-certificates'}>{es ? 'Consultar certificados de análisis por lote' : 'Browse batch certificates of analysis'}</Link>
                    </div>
                </div>
            </section>
        </>
    );
}
