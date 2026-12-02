import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    getProductDetails,
    categoryLabel,
    parseSpec,
    formatMoney,
    productPackFaqs,
    specSheetRows,
    specSheetFaqs,
    articleMatchesProduct,
    loadArticles,
    GENERAL_GUIDES,
} from '../data/productDetails';

/**
 * Product detail sections: identity, sample reports, product Q&A, related products
 * and article relations. Every row, price and COA link is derived from the
 * product record itself — nothing is copied into per-product prose.
 */
export default function ProductResearchDetails({ product, products = [], selectedSpecIndex = 0, backendReports = [], reportsLoading = false }) {
    const details = getProductDetails(product.id);
    const [articles, setArticles] = useState([]);

    useEffect(() => {
        let cancelled = false;
        loadArticles().then((list) => {
            if (cancelled) return;
            setArticles(list);
        });
        return () => { cancelled = true; };
    }, [product.id]);

    const relatedArticles = useMemo(() => {
        if (details?.basicInfo) {
            const bySlug = new Map(articles.map(article => [article.slug, article]));
            return {
                items: details.relatedArticles.map(link => ({
                    ...bySlug.get(link.slug),
                    slug: link.slug,
                    title: link.title || bySlug.get(link.slug)?.title,
                    note: link.reason,
                })),
                general: false,
            };
        }
        const specific = articles
            .filter((article) => articleMatchesProduct(article, product, details))
            .map((article) => ({ ...article, note: details?.articles?.[article.slug] || article.legacy_slugs?.map(slug => details?.articles?.[slug]).find(Boolean) || article.search_description || article.excerpt }));
        if (specific.length) return { items: specific.slice(0, 4), general: false };
        const bySlug = new Map(articles.flatMap(article => [article.slug, ...(article.legacy_slugs || [])].map(slug => [slug, article])));
        const general = GENERAL_GUIDES.map((guide) => {
            const article = bySlug.get(guide.slug);
            return article ? { ...article, note: guide.note } : null;
        }).filter(Boolean);
        return { items: general, general: true };
    }, [articles, product, details]);

    const relatedProducts = useMemo(() => {
        if (!details?.related?.length) return [];
        const byId = new Map(products.map((item) => [item.id, item]));
        return details.related
            .map((relation) => ({ relation, item: byId.get(relation.id) }))
            .filter((entry) => entry.item);
    }, [details, products]);

    const selectedSpec = product.specs?.[selectedSpecIndex];
    const unassignedReports = details?.coa?.filter((report) => report.spec === null) || [];
    const identityRows = specSheetRows(product);
    const faqs = [...productPackFaqs(product, selectedSpec), ...specSheetFaqs(product)];
    const formatReportMeta = (report) => [
        report.strength,
        report.batch ? `Batch ${report.batch}` : null,
        report.purity,
        report.netContent,
        report.reported,
        report.labReportId ? `Report ${report.labReportId}` : null,
    ].filter(Boolean).join(' · ');

    return (
        <div className="section-container product-research-details">
            <section aria-labelledby="compound-identity">
                <h2 id="compound-identity">Product Identity &amp; Catalog Names</h2>
                <dl className="identity-grid">
                    <div>
                        <dt>Product name</dt>
                        <dd>{product.name}</dd>
                    </div>
                    <div>
                        <dt>Catalog code</dt>
                        <dd>{details?.catalogCode || product.id}</dd>
                    </div>
                    {details?.aliases?.length > 0 && <div>
                        <dt>Alternate designations</dt>
                        <dd>{details.aliases.join(', ')}</dd>
                    </div>}
                    {typeof product.isPowder === 'boolean' && <div>
                        <dt>Chemical form</dt>
                        <dd>{product.isPowder ? 'Powder' : 'Liquid solution'}</dd>
                    </div>}
                    {identityRows.map((row) => (
                        <div key={row.label}>
                            <dt>{row.label}</dt>
                            <dd>{row.value}</dd>
                        </div>
                    ))}
                    {details?.composition && (
                        <div>
                            <dt>Blend composition</dt>
                            <dd>{details.composition}</dd>
                        </div>
                    )}
                    <div>
                        <dt>Catalog category</dt>
                        <dd>{details?.category || categoryLabel(product.category)}</dd>
                    </div>
                </dl>
                {details?.identityNote && <p className="identity-note">{details.identityNote}</p>}
                {details?.productIdentity?.components?.length > 0 && (
                    <ul>
                        {details.productIdentity.components.map((component, index) => (
                            <li key={index}>{[component.compound, component.cas && `CAS ${component.cas}`].filter(Boolean).join(' · ')}</li>
                        ))}
                    </ul>
                )}
                {details?.usageStatement && <p>{details.usageStatement}</p>}
            </section>

            {details?.sources?.length > 0 && (
                <section aria-labelledby="product-source-references">
                    <h2 id="product-source-references">Source references</h2>
                    <ul>
                        {details.sources.map((source, index) => (
                            <li key={index}>
                                {/^https?:\/\//i.test(source.url)
                                    ? <a href={source.url} target="_blank" rel="noopener noreferrer">{source.title || source.label}</a>
                                    : source.title || source.label}
                                {source.reference && <span> · {source.reference}</span>}
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {backendReports.length > 0 && (
                <section aria-labelledby="product-coa-reports">
                    <h2 id="product-coa-reports">COA &amp; Laboratory Reports</h2>
                    <p>Results apply to the samples and lot numbers identified in each report. Ask for the COA for your lot before ordering.</p>
                    <ul className="detail-coa-report-list">
                        {backendReports.map((report) => {
                            const reportMeta = formatReportMeta(report);
                            return (
                                <li key={report.id} className="detail-coa-report">
                                    <div className="detail-coa-report-head">
                                        <a href={report.url} target="_blank" rel="noopener noreferrer">{report.title}</a>
                                        <Link to={`/quality?report=${encodeURIComponent(report.id)}#batch-certificates`}>View in COA library</Link>
                                        <span className="detail-coa-report-badge">{report.lab || 'Factory COA'}</span>
                                    </div>
                                    {reportMeta && <div className="detail-coa-report-meta">{reportMeta}</div>}
                                    {report.labResult && <p className="detail-coa-report-result">{report.labResult}</p>}
                                </li>
                            );
                        })}
                    </ul>
                </section>
            )}

            {!backendReports.length && !reportsLoading && unassignedReports.length > 0 && (
                <section aria-labelledby="archived-sample-reports">
                    <h2 id="archived-sample-reports">Archived Sample Reports</h2>
                    {unassignedReports.map((report) => (
                        <p className="identity-note" key={report.url}>
                            <a href={report.url} target="_blank" rel="noopener noreferrer">{report.label} (PDF)</a>
                            {' · Nominal pack size unspecified in the report.'}
                        </p>
                    ))}
                </section>
            )}

            <section aria-labelledby="product-faq">
                <h2 id="product-faq">{product.name} FAQ</h2>
                {faqs.map((faq) => (
                    <div className="product-faq-item" key={faq.q}>
                        <h3>{faq.q}</h3>
                        <p>{faq.a}</p>
                    </div>
                ))}
                <p className="faq-more">
                    Packaging, storage and compliance questions: <Link to="/faq">full FAQ</Link>
                </p>
            </section>

            {relatedProducts.length > 0 && (
                <section aria-labelledby="related-products">
                    <h2 id="related-products">Related Products</h2>
                    <ul className="related-product-list">
                        {relatedProducts.map(({ relation, item }) => {
                            const itemSpecs = (item.specs || []).map((spec) => parseSpec(spec));
                            const cheapest = itemSpecs.reduce((min, spec) => (spec.price != null && spec.price < min ? spec.price : min), Infinity);
                            return (
                                <li key={item.id}>
                                    <Link to={`/products/${encodeURIComponent(item.slug || item.id)}`}>{item.name}</Link>
                                    {Number.isFinite(cheapest) && (
                                        <span className="related-meta">
                                            From {formatMoney(cheapest)} per box
                                        </span>
                                    )}
                                    <p>{relation.reason}</p>
                                </li>
                            );
                        })}
                    </ul>
                </section>
            )}

            {(relatedArticles.items.length > 0) && (
                <section aria-labelledby="research-library">
                    <h2 id="research-library">Research Library</h2>
                    <p className="section-lede">
                        {relatedArticles.general
                            ? 'General guidance on reading laboratory documentation.'
                            : `Research background for ${product.name} and its listed components.`}
                    </p>
                    <ul className="related-article-list">
                        {relatedArticles.items.map((article) => (
                            <li key={article.slug}>
                                <Link to={`/blog/${encodeURIComponent(article.slug)}`}>{article.title}</Link>
                                <span className="related-meta">{article.category}</span>
                                {article.note && <p>{article.note}</p>}
                            </li>
                        ))}
                    </ul>
                    <p className="faq-more"><Link to="/blog">Browse the research library</Link></p>
                </section>
            )}
        </div>
    );
}
