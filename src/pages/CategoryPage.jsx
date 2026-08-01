import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';

const CATEGORY_META = {
    'glp-1-research': {
        name: 'GLP-1 Research Peptides',
        title: 'GLP-1 Research Peptides — GIP/GLP-1 Analogs | PEPMAKE',
        description: 'Research-grade GLP-1 receptor agonist peptides for metabolic pathway studies. HPLC & MS batch-verified, COA included, worldwide shipping.',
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
        intro: 'Compounds examined in cellular senescence, mitochondrial function, and longevity research workflows. Purity is verified by HPLC with batch COA documentation.',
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
        description: 'Peptides studied in cognitive function research models. HPLC verified purity with COA. For laboratory research use only.',
        intro: 'Peptide compounds investigated in cognitive and neurophysiology research models, batch-verified by HPLC and mass spectrometry.',
    },
    'antioxidant-research': {
        name: 'Antioxidant Research Peptides',
        title: 'Antioxidant Research Peptides — Glutathione | PEPMAKE',
        description: 'Antioxidant peptides for oxidative stress research, including glutathione. HPLC verified, laboratory research use only.',
        intro: 'Peptides and compounds used in oxidative stress and antioxidant pathway research, verified by HPLC with COA.',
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
        intro: 'Peptide hormones and analogs used in endocrinology research models, verified by HPLC with COA.',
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
    const meta = CATEGORY_META[category] || null;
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
                <h1>Category Not Found</h1>
                <p style={{ color: 'var(--text-muted)' }}>This research category does not exist.</p>
                <Link to="/products" style={{ color: 'var(--accent-color)', fontWeight: 700 }}>Browse all research peptides →</Link>
            </div>
        );
    }

    return (
        <>
            <Helmet>
                <title>{meta.title}</title>
                <meta name="description" content={meta.description} />
            </Helmet>
            <section style={{ padding: '95px 16px 60px', backgroundColor: 'var(--bg-primary)' }}>
                <div className="section-container" style={{ maxWidth: '1200px' }}>
                    <nav aria-label="Breadcrumb" style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '14px' }}>
                        <Link to="/" style={{ color: 'var(--accent-color)' }}>Home</Link>
                        {' / '}
                        <Link to="/products" style={{ color: 'var(--accent-color)' }}>Research Peptides</Link>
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
                        <p style={{ color: 'var(--text-muted)' }}>Loading research compounds…</p>
                    ) : products.length === 0 ? (
                        <p style={{ color: 'var(--text-muted)' }}>No compounds currently listed in this category.</p>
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
                        ⚠️ For laboratory research use only. Not for human or animal consumption. Every batch is HPLC & mass spectrometry verified with a COA.
                    </div>
                </div>
            </section>
        </>
    );
}
