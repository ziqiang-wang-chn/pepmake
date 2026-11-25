import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    getProductDetails,
    categoryLabel,
    parseSpec,
    formatMoney,
    coaForPack,
    productPackFaqs,
    articleMatchesProduct,
    loadArticles,
    GENERAL_GUIDES,
} from '../data/productDetails';

/**
 * Product detail sections: identity, pack table, product Q&A, related products
 * and article relations. Every row, price and COA link is derived from the
 * product record itself — nothing is copied into per-product prose.
 */
export default function ProductResearchDetails({ product, products = [], selectedSpecIndex = 0, onSelectSpec }) {
    const details = getProductDetails(product.id);
    const specs = useMemo(() => (product.specs || []).map((spec) => parseSpec(spec)), [product]);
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
    const faqs = productPackFaqs(product, selectedSpec);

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
                    {details?.composition && (
                        <div>
                            <dt>Blend composition</dt>
                            <dd>{details.composition}</dd>
                        </div>
                    )}
                    <div>
                        <dt>Catalog category</dt>
                        <dd>{categoryLabel(product.category)}</dd>
                    </div>
                    {details?.sources?.length > 0 && <div>
                        <dt>Source references</dt>
                        <dd>
                            {details.sources.map((source) => (
                                <a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer">{source.label}</a>
                            ))}
                        </dd>
                    </div>}
                </dl>
                {details?.identityNote && <p className="identity-note">{details.identityNote}</p>}
            </section>

            <section aria-labelledby="pack-prices">
                <h2 id="pack-prices">Pack Specifications &amp; Pricing</h2>
                {specs.length ? (
                    <div className="product-research-table">
                        <table>
                            <caption>
                                {product.name} box prices in USD.
                            </caption>
                            <thead>
                                <tr>
                                    <th scope="col">Pack (per vial)</th>
                                    <th scope="col">Vials per box</th>
                                    <th scope="col">Total fill</th>
                                    <th scope="col">Price per box</th>
                                    <th scope="col">Per vial</th>
                                    <th scope="col">Per unit of fill</th>
                                    <th scope="col">Archived sample report</th>
                                </tr>
                            </thead>
                            <tbody>
                                {specs.map((spec, index) => {
                                    const coa = coaForPack(details, spec.label);
                                    const isSelected = index === selectedSpecIndex;
                                    return (
                                        <tr key={spec.label || index} className={isSelected ? 'is-selected' : undefined}>
                                            <th scope="row">
                                                <button
                                                    type="button"
                                                    className="pack-select"
                                                    onClick={() => onSelectSpec && onSelectSpec(index)}
                                                    aria-pressed={isSelected}
                                                    title={`Select the ${spec.label} pack`}
                                                >
                                                    {spec.label}
                                                </button>
                                            </th>
                                            <td>{spec.vials ?? '—'}</td>
                                            <td>{spec.total ? `${spec.total} ${spec.unit}` : '—'}</td>
                                            <td><strong>{formatMoney(spec.price)}</strong></td>
                                            <td>{spec.perVial ? formatMoney(spec.perVial) : '—'}</td>
                                            <td>{spec.perUnit != null ? `${formatMoney(spec.perUnit, spec.unit === 'IU' ? 4 : 2)} / ${spec.unit}` : '—'}</td>
                                            <td>
                                                {coa
                                                    ? <a href={coa.url} target="_blank" rel="noopener noreferrer">{coa.label} (PDF)</a>
                                                    : <span className="muted">Ask QA by lot</span>}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p>No pack data is listed for this product yet. Contact the team for a quotation.</p>
                )}
                {unassignedReports.map((report) => (
                    <p className="identity-note" key={report.url}>
                        <a href={report.url} target="_blank" rel="noopener noreferrer">{report.label} (PDF)</a>
                        {' · Nominal pack size unspecified in the report.'}
                    </p>
                ))}
            </section>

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
