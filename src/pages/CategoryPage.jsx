import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useI18n } from '../i18n';

const CATEGORY_META_ES = {
    'glp-1-research': { name: 'Péptidos de investigación GLP-1', title: 'Péptidos de investigación GLP-1 — análogos GIP/GLP-1 | PEPMAKE', description: 'Péptidos agonistas del receptor GLP-1 de grado investigación para estudios de vías metabólicas. Verificados por HPLC y MS.', intro: 'Agonistas del receptor GLP-1 y compuestos de la vía incretina estudiados en modelos de investigación metabólica y endocrinológica.' },
    'tissue-repair-research': { name: 'Péptidos de investigación de reparación tisular', title: 'Péptidos de investigación de reparación tisular — BPC-157, TB-500 | PEPMAKE', description: 'Péptidos estudiados en investigación de remodelación tisular y matriz extracelular, incluyendo BPC-157, TB-500 y GHK-Cu.', intro: 'Péptidos investigados en modelos de remodelación tisular, angiogénesis y matriz extracelular, incluyendo BPC-157, TB-500 y GHK-Cu.' },
    'longevity-research': { name: 'Péptidos de investigación de longevidad', title: 'Péptidos de investigación de longevidad y celular | PEPMAKE', description: 'Péptidos estudiados en modelos de senescencia celular, mitocondria y longevidad. Verificados por HPLC.', intro: 'Compuestos examinados en investigación de senescencia celular, función mitocondrial y longevidad.' },
    'metabolic-research': { name: 'Péptidos de investigación metabólica', title: 'Péptidos de investigación metabólica — AOD-9604, MOTS-C | PEPMAKE', description: 'Péptidos para estudios de vías metabólicas: AOD-9604, MOTS-C y relacionados. Verificados por HPLC.', intro: 'Péptidos relevantes para la investigación de vías metabólicas, incluyendo AOD-9604 y MOTS-C.' },
    'neuropeptide-research': { name: 'Péptidos de investigación neuropeptídica', title: 'Neuropeptidos de investigación — Selank, Semax | PEPMAKE', description: 'Compuestos neuropeptídicos de investigación incluyendo Selank, Semax, DSIP y oxitocina.', intro: 'Neuropeptidos utilizados en modelos de investigación neurocientífica y conductual.' },
    'nootropic-research': { name: 'Péptidos nootrópicos de investigación', title: 'Péptidos nootrópicos de investigación | PEPMAKE', description: 'Péptidos estudiados en modelos de investigación de función cognitiva. Pureza verificada por HPLC.', intro: 'Compuestos peptídicos investigados en modelos de cognición y neurofisiología.' },
    'antioxidant-research': { name: 'Péptidos antioxidantes de investigación', title: 'Péptidos antioxidantes de investigación — Glutatión | PEPMAKE', description: 'Péptidos para investigación del estrés oxidativo, incluyendo glutatión. Verificados por HPLC.', intro: 'Péptidos y compuestos utilizados en investigación de estrés oxidativo y vías antioxidantes.' },
    'mitochondrial-research': { name: 'Péptidos de investigación mitocondrial', title: 'Péptidos de investigación mitocondrial — SS-31, MOTS-C | PEPMAKE', description: 'Péptidos dirigidos a mitocondrias para investigación, incluyendo SS-31 y MOTS-C.', intro: 'Péptidos estudiados en biología mitocondrial, incluyendo SS-31 y MOTS-C.' },
    'antimicrobial-research': { name: 'Péptidos antimicrobianos de investigación', title: 'Péptidos antimicrobianos de investigación — LL-37 | PEPMAKE', description: 'Péptidos antimicrobianos para investigación microbiológica, incluyendo LL-37.', intro: 'Péptidos antimicrobianos investigados en modelos de microbiología e inmunología.' },
    'copper-peptide-research': { name: 'Compuestos de péptidos de cobre', title: 'Compuestos de péptidos de cobre — GHK-Cu, AHK-Cu | PEPMAKE', description: 'Péptidos de unión a cobre para investigación dérmica y tisular, incluyendo GHK-Cu y AHK-Cu.', intro: 'Péptidos de unión a cobre utilizados en modelos de investigación dérmica y matriz extracelular.' },
    'dermal-research': { name: 'Péptidos de investigación dérmica', title: 'Péptidos de investigación dérmica | PEPMAKE', description: 'Péptidos estudiados en modelos de biología dérmica y de la piel. Verificados por HPLC y MS.', intro: 'Péptidos relevantes para la investigación de la biología dérmica.' },
    'melanocortin-research': { name: 'Péptidos de investigación de melanocortina', title: 'Péptidos de investigación de melanocortina | PEPMAKE', description: 'Ligandos del receptor de melanocortina para estudios de laboratorio. Pureza verificada por HPLC.', intro: 'Ligandos del receptor de melanocortina utilizados en modelos de biología de receptores.' },
    'growth-hormone-research': { name: 'Péptidos de investigación de hormona de crecimiento', title: 'Péptidos de investigación de hormona de crecimiento — GHRP, análogos GHRH | PEPMAKE', description: 'Péptidos secretagogos de hormona de crecimiento: GHRP-2, GHRP-6, Ipamorelina y Sermorelina.', intro: 'Secretagogos de hormona de crecimiento estudiados en modelos de endocrinología.' },
    'hormone-research': { name: 'Péptidos de investigación hormonal', title: 'Péptidos de investigación hormonal — HCG, análogos HMG | PEPMAKE', description: 'Hormonas peptídicas y análogos para investigación endocrinológica. Verificados por HPLC.', intro: 'Hormonas peptídicas y análogos utilizados en modelos de endocrinología.' },
    'research-blends': { name: 'Mezclas de péptidos de investigación', title: 'Mezclas de péptidos de investigación — BPC-157 + TB-500, GLOW | PEPMAKE', description: 'Combinaciones de péptidos de investigación pre-medidas: BPC-157 + TB-500, GLOW y KLOW.', intro: 'Combinaciones pre-medidas de péptidos de investigación, incluyendo GLOW y KLOW.' },
    'lab-supplies': { name: 'Suministros y solventes de laboratorio', title: 'Suministros de laboratorio — Agua bacteriostática | PEPMAKE', description: 'Solventes y suministros de laboratorio para reconstitución de péptidos.', intro: 'Solventes y suministros utilizados en protocolos de reconstitución y manejo de péptidos.' },
};

const CATEGORY_META = {
    'glp-1-research': {
        name: 'GLP-1 Research Peptides',
        title: 'GLP-1 Research Peptides — GIP/GLP-1 Analogs | PEPMAKE',
        description: 'Research-grade GLP-1 receptor agonist peptides for metabolic pathway studies. HPLC & MS batch-verified, worldwide shipping.',
        intro: 'GLP-1 receptor agonist and incretin pathway compounds studied in metabolic and endocrinology research models. Every batch is HPLC and mass spectrometry verified, with a certificate of analysis included.',
    },
    'tissue-repair-research': {
        name: 'Tissue Repair Research Peptides',
        title: 'Tissue Repair Research Peptides — BPC-157, TB-500 | PEPMAKE',
        description: 'Peptides studied in tissue remodeling and extracellular matrix research, including BPC-157, TB-500, GHK-Cu. Research use only.',
        intro: 'A selection of peptides investigated in tissue remodeling, angiogenesis, and extracellular matrix research models, including BPC-157, TB-500, and GHK-Cu.',
    },
    'longevity-research': {
        name: 'Longevity Research Peptides',
        title: 'Longevity & Cellular Research Peptides | PEPMAKE',
        description: 'Peptides studied in cellular senescence, mitochondrial, and longevity research models. HPLC verified, laboratory research use only.',
        intro: 'Compounds examined in cellular senescence, mitochondrial function, and longevity research workflows. Purity is verified by HPLC.',
    },
    'metabolic-research': {
        name: 'Metabolic Research Peptides',
        title: 'Metabolic Research Peptides — AOD-9604, MOTS-C | PEPMAKE',
        description: 'Research peptides used in metabolic pathway studies: AOD-9604, MOTS-C, and related compounds. HPLC verified, research use only.',
        intro: 'Peptides relevant to metabolic pathway research, including AOD-9604, MOTS-C, and related compounds, with HPLC-verified purity.',
    },
    'neuropeptide-research': {
        name: 'Neuropeptide Research Peptides',
        title: 'Neuropeptide Research Peptides — Selank, Semax | PEPMAKE',
        description: 'Neuropeptide research compounds including Selank, Semax, DSIP, and oxytocin. HPLC & MS verified for laboratory research.',
        intro: 'Neuropeptides used in neuroscience and behavioral research models, including Selank, Semax, DSIP, and oxytocin.',
    },
    'nootropic-research': {
        name: 'Nootropic Research Peptides',
        title: 'Nootropic Research Peptides — Semax, Noopept Class | PEPMAKE',
        description: 'Peptides studied in cognitive function research models. HPLC verified purity. For laboratory research use only.',
        intro: 'Peptide compounds investigated in cognitive and neurophysiology research models, batch-verified by HPLC and mass spectrometry.',
    },
    'antioxidant-research': {
        name: 'Antioxidant Research Peptides',
        title: 'Antioxidant Research Peptides — Glutathione | PEPMAKE',
        description: 'Antioxidant peptides for oxidative stress research, including glutathione. HPLC verified, laboratory research use only.',
        intro: 'Peptides and compounds used in oxidative stress and antioxidant pathway research, verified by HPLC.',
    },
    'mitochondrial-research': {
        name: 'Mitochondrial Research Peptides',
        title: 'Mitochondrial Research Peptides — SS-31, MOTS-C | PEPMAKE',
        description: 'Mitochondria-targeted research peptides including SS-31 and MOTS-C. HPLC verified, research use only.',
        intro: 'Peptides studied in mitochondrial biology research, including SS-31 and MOTS-C, with HPLC-verified purity.',
    },
    'antimicrobial-research': {
        name: 'Antimicrobial Research Peptides',
        title: 'Antimicrobial Research Peptides — LL-37 | PEPMAKE',
        description: 'Antimicrobial peptides for microbiology research, including LL-37. HPLC verified, laboratory research use only.',
        intro: 'Antimicrobial peptides investigated in microbiology and immunology research models, including LL-37.',
    },
    'copper-peptide-research': {
        name: 'Copper Peptide Research Compounds',
        title: 'Copper Peptide Research Compounds — GHK-Cu, AHK-Cu | PEPMAKE',
        description: 'Copper-binding peptides for dermal and tissue research, including GHK-Cu and AHK-Cu. HPLC verified, research use only.',
        intro: 'Copper-binding peptides used in dermal and extracellular matrix research models, including GHK-Cu and AHK-Cu.',
    },
    'dermal-research': {
        name: 'Dermal & Skin Research Peptides',
        title: 'Dermal Research Peptides | PEPMAKE',
        description: 'Peptides studied in dermal biology and skin research models. HPLC & MS verified, laboratory research use only.',
        intro: 'Peptides relevant to dermal biology research, with HPLC and mass spectrometry batch verification.',
    },
    'melanocortin-research': {
        name: 'Melanocortin Research Peptides',
        title: 'Melanocortin Research Peptides | PEPMAKE',
        description: 'Melanocortin receptor research peptides for laboratory studies. HPLC verified purity, research use only.',
        intro: 'Melanocortin receptor ligands used in receptor biology research models, batch-verified by HPLC.',
    },
    'growth-hormone-research': {
        name: 'Growth Hormone Research Peptides',
        title: 'Growth Hormone Research Peptides — GHRP, GHRH Analogs | PEPMAKE',
        description: 'Growth hormone secretagogue research peptides including GHRP-2, GHRP-6, Ipamorelin, and Sermorelin. Research use only.',
        intro: 'Growth hormone secretagogue and related peptides studied in endocrinology research models, including GHRP-2, GHRP-6, Ipamorelin, and Sermorelin.',
    },
    'hormone-research': {
        name: 'Hormone Research Peptides',
        title: 'Hormone Research Peptides — HCG, HMG Analogs | PEPMAKE',
        description: 'Peptide hormones and analogs for endocrinology research. HPLC verified purity, laboratory research use only.',
        intro: 'Peptide hormones and analogs used in endocrinology research models, verified by HPLC.',
    },
    'research-blends': {
        name: 'Research Peptide Blends',
        title: 'Research Peptide Blends — BPC-157 + TB-500, GLOW | PEPMAKE',
        description: 'Pre-measured research peptide blends including BPC-157 + TB-500, GLOW, and KLOW. HPLC verified, research use only.',
        intro: 'Pre-measured research peptide combinations, including BPC-157 + TB-500, GLOW, and KLOW blends, with HPLC-verified purity.',
    },
    'lab-supplies': {
        name: 'Laboratory Supplies & Solvents',
        title: 'Laboratory Supplies & Solvents — Bacteriostatic Water | PEPMAKE',
        description: 'Laboratory solvents and supplies for peptide reconstitution, including bacteriostatic water and acetic acid solutions.',
        intro: 'Laboratory solvents and supplies used in peptide reconstitution and handling workflows.',
    },
};

export default function CategoryPage() {
    const { category } = useParams();
    const { lang, t } = useI18n();
    const meta = (lang === 'es' && CATEGORY_META_ES[category]) ? CATEGORY_META_ES[category] : (CATEGORY_META[category] || null);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let mounted = true;
        fetch('/api/products')
            .then(res => res.json())
            .then(data => {
                if (mounted) {
                    setProducts((data.products || []).filter(p => p.category === category));
                    setLoading(false);
                }
            })
            .catch(() => { if (mounted) setLoading(false); });
        return () => { mounted = false; };
    }, [category]);

    if (!meta) {
        return (
            <div style={{ minHeight: '60vh', padding: '120px 20px', textAlign: 'center' }}>
                <Helmet><meta name="robots" content="noindex, nofollow" /></Helmet>
                <h1>{t('category.notFound')}</h1>
                <p style={{ color: 'var(--text-muted)' }}>{t('category.notFoundDesc')}</p>
                <Link to="/products" style={{ color: 'var(--accent-color)', fontWeight: 700 }}>{t('category.browseAll')}</Link>
            </div>
        );
    }

    return (
        <>
            <Helmet>
                <title>{meta.title}</title>
                <meta name="description" content={meta.description} />
                <script type="application/ld+json">
                    {JSON.stringify({
                        "@context": "https://schema.org",
                        "@type": "ItemList",
                        "name": meta.name,
                        "url": `https://pepmake.com/category/${category}`,
                        "numberOfItems": products.length,
                        "itemListElement": products.map((p, i) => ({
                            "@type": "ListItem",
                            "position": i + 1,
                            "name": p.name,
                            "url": `https://pepmake.com/products/${p.slug || p.id}`,
                        })),
                        "itemListOrder": "https://schema.org/ItemListOrderAscending",
                    })}
                </script>
            </Helmet>
            <section style={{ padding: '95px 16px 60px', backgroundColor: 'var(--bg-primary)' }}>
                <div className="section-container" style={{ maxWidth: '1200px' }}>
                    <nav aria-label="Breadcrumb" style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '14px' }}>
                        <Link to="/" style={{ color: 'var(--accent-color)' }}>{t('category.breadcrumbHome')}</Link>
                        {' / '}
                        <Link to="/products" style={{ color: 'var(--accent-color)' }}>{t('category.breadcrumbProducts')}</Link>
                        {' / '}
                        <span>{meta.name}</span>
                    </nav>
                    <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '2.2rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 10px 0' }}>
                        {meta.name}
                    </h1>
                    <p style={{ color: 'var(--text-muted)', maxWidth: '780px', lineHeight: 1.7, margin: '0 0 30px 0' }}>
                        {meta.intro}
                    </p>

                    {loading ? (
                        <p style={{ color: 'var(--text-muted)' }}>{t('category.loading')}</p>
                    ) : products.length === 0 ? (
                        <p style={{ color: 'var(--text-muted)' }}>{t('category.empty')}</p>
                    ) : (
                        <div className="products-grid compact-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
                            {products.map(prod => (
                                <Link key={prod.id} to={`/products/${prod.slug || prod.id}`} style={{ textDecoration: 'none' }}>
                                    <div className="product-card compact-card" style={{ height: '100%' }}>
                                        <div className="product-image-wrapper compact-image-wrapper" style={{ height: '160px' }}>
                                            <img src={prod.image} alt={`${prod.name} research peptide`} loading="lazy" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                                        </div>
                                        <div className="compact-card-body">
                                            <div className="product-header" style={{ marginBottom: '8px' }}>
                                                <span className="product-purity">{prod.purity || '>99%'}</span>
                                                <span className="product-badge">{prod.badge || 'In Stock'}</span>
                                            </div>
                                            <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>{prod.name}</h2>
                                            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0 }}>{prod.chemical}</p>
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}

                    <div style={{ marginTop: '40px', padding: '16px', background: 'var(--bg-secondary)', borderRadius: '12px', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                        ⚠️ {t('common.ruo')} Every batch is HPLC & mass spectrometry verified with a COA.
                    </div>
                </div>
            </section>
        </>
    );
}
