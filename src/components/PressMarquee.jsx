import React, { useEffect, useRef, useState } from 'react';
import './PressMarquee.css';

/**
 * Verified third-party press coverage of peptide / GLP-1 science.
 * Every entry links to the original article on the outlet's own domain.
 * Coverage concerns the cited prescription medicines and studies only;
 * it does not constitute an endorsement of PEPMAKE.
 */
const pressMentions = [
    {
        id: 'cnn',
        name: 'CNN',
        domain: 'cnn.com',
        date: 'Mar 8, 2024',
        title: 'Weight-loss drug Wegovy can be marketed for heart benefits after FDA label update',
        summary:
            'The FDA cleared semaglutide (Wegovy) to lower the risk of heart attack, stroke or heart-related death — the first weight-loss drug approved with a cardiovascular indication.',
        url: 'https://www.cnn.com/2024/03/08/health/wegovy-heart-benefits/index.html'
    },
    {
        id: 'reuters',
        name: 'Reuters',
        domain: 'reuters.com',
        date: 'Mar 8, 2024',
        title: 'FDA approves Novo Nordisk\'s Wegovy use for reducing heart attack risks',
        summary:
            'Regulators backed Wegovy\'s expanded cardiac use after a 17,000-patient study showed a 20% lower risk of heart attack, stroke or cardiovascular death.',
        url: 'https://www.reuters.com/business/healthcare-pharmaceuticals/fda-approves-novo-nordisks-wegovy-use-reducing-heart-attack-risks-2024-03-08/'
    },
    {
        id: 'ap',
        name: 'Associated Press',
        domain: 'apnews.com',
        date: 'May 11, 2025',
        title: 'Zepbound beats Wegovy for weight loss in first head-to-head trial',
        summary:
            'In the first direct comparison of the two obesity drugs, tirzepatide (Zepbound) delivered ~20.2% weight loss versus 13.7% for semaglutide (Wegovy) over 72 weeks.',
        url: 'https://apnews.com/article/zepbound-wegovy-weight-loss-drugs-2df62bb4f1270bdfbeed61b7661f535e'
    },
    {
        id: 'cnbc',
        name: 'CNBC',
        domain: 'cnbc.com',
        date: 'Mar 8, 2024',
        title: 'Novo Nordisk\'s Wegovy wins FDA approval for heart health benefits',
        summary:
            'The heart-health approval could expand insurance coverage for Wegovy, positioning the GLP-1 medication as a cardiovascular treatment rather than a vanity weight-loss drug.',
        url: 'https://www.cnbc.com/2024/03/08/novo-nordisks-wegovy-wins-fda-approval-for-heart-health-benefits-in-move-that-could-expand-insurance-coverage.html'
    },
    {
        id: 'nbc',
        name: 'NBC News',
        domain: 'nbcnews.com',
        date: 'Mar 8, 2024',
        title: 'FDA approves Wegovy to reduce heart attack, stroke risk',
        summary:
            'Wegovy became the first weight-loss medication approved to help prevent serious cardiovascular events in adults with obesity or overweight and established heart disease.',
        url: 'https://www.nbcnews.com/health/health-news/fda-approves-wegovy-reduce-heart-attack-stroke-risk-rcna142534'
    },
    {
        id: 'bloomberg',
        name: 'Bloomberg',
        domain: 'bloomberg.com',
        date: 'Mar 8, 2024',
        title: 'Novo Nordisk\'s Wegovy wins US approval for heart benefits',
        summary:
            'Bloomberg covers the US approval extending Wegovy\'s label to heart-risk reduction, a milestone for the GLP-1 class\'s role in cardiometabolic care.',
        url: 'https://www.bloomberg.com/news/articles/2024-03-08/novo-nordisk-s-wegovy-wins-us-approval-for-heart-benefits'
    },
    {
        id: 'npr',
        name: 'NPR',
        domain: 'npr.org',
        date: 'Mar 8, 2024',
        title: 'Wegovy approved to lessen heart attack, stroke risk in overweight patients',
        summary:
            'The SELECT trial showed semaglutide cut the risk of major heart events by about 20% versus placebo in overweight or obese patients with heart disease.',
        url: 'https://www.npr.org/2024/03/08/1237133257/fda-approves-wegovy-heart-attack-stroke-risk'
    },
    {
        id: 'marketwatch',
        name: 'MarketWatch',
        domain: 'marketwatch.com',
        date: 'Mar 8, 2024',
        title: 'Wegovy gets FDA approval to reduce risk of heart issues in overweight adults',
        summary:
            'MarketWatch details the FDA label change allowing Wegovy to be marketed for cardiovascular risk reduction in adults with obesity or overweight.',
        url: 'https://www.marketwatch.com/story/wegovy-gets-fda-approval-to-reduce-risk-of-heart-issues-in-overweight-adults-0e980e79?mod=mw_rss_topstories'
    },
    {
        id: 'independent',
        name: 'The Independent',
        domain: 'independent.co.uk',
        date: 'Mar 8, 2024',
        title: 'Obesity drug Wegovy is approved to cut heart attack and stroke risk in overweight patients',
        summary:
            'Calling it "a major advance for public health," the report notes cardiologists see the GLP-1 class improving health outcomes beyond weight loss alone.',
        url: 'https://www.independent.co.uk/news/ap-novo-nordisk-americans-ozempic-european-union-b2509678.html'
    },
    {
        id: 'bbc-sf',
        name: 'BBC Science Focus',
        domain: 'sciencefocus.com',
        date: 'Aug 27, 2026',
        title: 'How the new generation of GLP-1s will change weight loss forever',
        summary:
            'A deep dive on next-generation peptide therapies — including retatrutide\'s triple GIP/GLP-1/glucagon action — aiming to preserve muscle while driving sustained fat loss.',
        url: 'https://www.sciencefocus.com/the-human-body/next-gen-weight-loss-drugs'
    }
];

export function PressMarquee() {
    const viewportRef = useRef(null);
    const [activeId, setActiveId] = useState(pressMentions[0].id);

    // Keep the outlet whose logo sits closest to the viewport center in sync
    // with the summary panel below the marquee.
    useEffect(() => {
        let raf;
        const update = () => {
            const vp = viewportRef.current;
            if (vp) {
                const vpRect = vp.getBoundingClientRect();
                const center = vpRect.left + vpRect.width / 2;
                const items = vp.querySelectorAll('.press-logo-item');
                let bestId = null;
                let bestDist = Infinity;
                items.forEach((el) => {
                    const r = el.getBoundingClientRect();
                    if (r.width === 0) return;
                    const itemCenter = r.left + r.width / 2;
                    const dist = Math.abs(itemCenter - center);
                    if (dist < bestDist) {
                        bestDist = dist;
                        bestId = el.dataset.id;
                    }
                });
                if (bestId) {
                    setActiveId((prev) => (prev === bestId ? prev : bestId));
                }
            }
            raf = requestAnimationFrame(update);
        };
        raf = requestAnimationFrame(update);
        return () => cancelAnimationFrame(raf);
    }, []);

    const active = pressMentions.find((m) => m.id === activeId) || pressMentions[0];

    const renderGroup = (duplicate) => (
        <div
            key={String(duplicate)}
            className="press-logo-group"
            aria-hidden={duplicate || undefined}
        >
            {pressMentions.map((m) => (
                <div
                    key={m.id}
                    data-id={m.id}
                    className={`press-logo-item${m.id === activeId ? ' is-active' : ''}`}
                >
                    <img
                        src={`https://www.google.com/s2/favicons?domain=${m.domain}&sz=128`}
                        alt={`${m.name} logo`}
                        width="34"
                        height="34"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="press-logo-img"
                    />
                    <span className="press-logo-name">{m.name}</span>
                </div>
            ))}
        </div>
    );

    return (
        <section className="press-marquee" aria-labelledby="press-marquee-heading">
            <div className="section-container">
                <div className="press-marquee-header">
                    <span className="press-eyebrow">Global Media Coverage of Peptide Science</span>
                    <h2 id="press-marquee-heading" className="press-title">
                        Peptide Research Featured Across Major Outlets
                    </h2>
                </div>

                <div className="press-viewport" ref={viewportRef}>
                    <div className="press-track">
                        {renderGroup(false)}
                        {renderGroup(true)}
                    </div>
                </div>

                <div className="press-summary" aria-live="polite">
                    <div key={active.id} className="press-summary-inner">
                        <div className="press-summary-meta">
                            <span className="press-summary-outlet">{active.name}</span>
                            <span className="press-summary-date">{active.date}</span>
                        </div>
                        <h3 className="press-summary-title">{active.title}</h3>
                        <p className="press-summary-text">{active.summary}</p>
                        <a
                            className="press-summary-link"
                            href={active.url}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            Read original report <span aria-hidden="true">↗</span>
                        </a>
                    </div>
                </div>

                <p className="press-disclaimer">
                    Third-party coverage concerns the cited peptide medications and studies.
                    Names and logos belong to their respective owners; inclusion does not imply
                    endorsement of PEPMAKE.
                </p>
            </div>
        </section>
    );
}
