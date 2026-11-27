import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useI18n } from '../i18n';
import { coaForPack, getProductDetails, parseSpec } from '../data/productDetails';
import '../styles/pages/products.css';

import { categoryMeta } from '../data/categoryMeta';
import { localePath } from '../config/locales';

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
    const meta = categoryMeta(lang, category);
    const p = (path) => localePath(lang, path);
    const prefix = localePath(lang, '/') === '/' ? '' : localePath(lang, '/');
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const categoryProducts = products.filter(({ category: key }) => key === category || key === LEGACY_CATEGORIES[category]);

    useEffect(() => {
        let mounted = true;
        fetch(`/api/products?locale=${lang}`)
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
    }, [lang]);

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

    // Meta descriptions are capped at ~155 chars: longer copy is truncated on a
    // word boundary instead of being dropped entirely by the SERP.
    const rawDescription = meta.intro + t('category.descriptionSuffix');
    const description = rawDescription.length <= 158
        ? rawDescription
        : rawDescription.slice(0, 155).replace(/[\s,;:.–-]\S*$/, '') + '…';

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
                    <nav aria-label={t('category.breadcrumbLabel')} className="catalog-breadcrumb">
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
                <p role="status" style={{ color: 'var(--text-muted)' }}>{t('category.loadError')}</p>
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
                                                <p className="category-card-chemical">{t('products.catalogPurity', { purity: product.purity })}</p>
                                            )}
                                            {specs.length ? (
                                                <ul className="category-pack-list" aria-label={t('category.packsLabel')}>
                                                    {specs.map((pack, index) => {
                                                        const report = coaForPack(details, pack.label);
                                                        return (
                                                            <li key={index}>
                                                                <span>{pack.amount == null ? pack.label : (
                                                                    <>{pack.amount} {pack.unit} / {t('common.vial')} · {pack.vials} {pack.vials === 1 ? t('category.vialPerBoxOne') : t('category.vialsPerBox')}</>
                                                                )}</span>
                                                                {report && <a href={report.url} aria-label={t('category.sampleReportFor', { name: product.name, pack: pack.label })}>{t('category.sampleReport')}</a>}
                                                            </li>
                                                        );
                                                    })}
                                                </ul>
                                            ) : <p className="category-card-chemical">{t('category.askPacks')}</p>}
                                            <div className="category-card-actions">
                                                <Link to={productPath}>{t('category.viewProduct')} <span aria-hidden="true">→</span></Link>
                                                <Link to={productPath + (hasUnassignedReport ? '#archived-sample-reports' : '#batch-documentation')}>
                                                    {hasUnassignedReport
                                                        ? t('category.archivedReports')
                                                        : t('category.lotDocumentation')}
                                                </Link>
                                            </div>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}

                    <div className="catalog-note is-bottom">
                        {t('common.ruo')}{' '}<Link to={prefix + '/quality#batch-certificates'}>{t('category.browseBatchCoa')}</Link>
                    </div>
                </div>
            </section>
        </>
    );
}
