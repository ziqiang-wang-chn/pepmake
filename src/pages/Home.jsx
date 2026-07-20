import React, { useEffect, useRef } from 'react';

export default function Home() {
    const chartRef = useRef(null);

    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('animate');
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.15 }
        );

        if (chartRef.current) {
            observer.observe(chartRef.current);
        }

        return () => observer.disconnect();
    }, []);

    // 自动定位到 #assurance 锚点（如果路由带有 #assurance）
    useEffect(() => {
        if (window.location.hash.includes('assurance')) {
            setTimeout(() => {
                const element = document.getElementById('assurance');
                if (element) {
                    element.scrollIntoView({ behavior: 'smooth' });
                }
            }, 100);
        }
    }, []);

    return (
        <>
            {/* 网页首屏 (Hero Section) */}
            <section className="hero">
                <div className="hero-bg-shapes">
                    <div className="shape shape-1"></div>
                    <div className="shape shape-2"></div>
                </div>
                <div className="hero-container-wide">
                    <div className="hero-grid">
                        <div className="hero-content">
                            <span className="badge">PRESCRIPTION & DISCOVERY</span>
                            <h1 className="hero-title">
                                解锁你的细胞潜能<br />
                                <span className="text-accent">加速你的研发与应用</span>
                            </h1>
                            <p className="hero-subtitle">
                                无论是为了你的活力与健康，还是为了你实验室的突破性研发，你都应该获得纯度不妥协（99%+）的多肽支持。PepMake 从你的目标出发，提供符合你严苛标准的精密多肽。
                            </p>
                            <div className="hero-actions">
                                <a href="#/products" className="btn btn-primary">浏览你的多肽产品</a>
                                <a href="#/custom" className="btn btn-secondary">开始你的定制合成</a>
                            </div>
                            <div className="hero-features">
                                <div className="hero-feature-item">
                                    <span className="feature-num">99%+</span>
                                    <span className="feature-label">为你承诺的最高纯度</span>
                                </div>
                                <div className="hero-feature-item">
                                    <span className="feature-num">HPLC</span>
                                    <span className="feature-label">为你附带的分析谱图</span>
                                </div>
                                <div className="hero-feature-item">
                                    <span className="feature-num">24h</span>
                                    <span className="feature-label">为你提供极速响应的专属评估</span>
                                </div>
                            </div>
                        </div>

                        {/* 右栏: 3D 悬浮多肽珠链 (拼写 P-E-P-M-A-K-E) */}
                        <div className="hero-visual">
                            <svg className="floating-peptide" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <defs>
                                    <filter id="glow-teal" x="-30%" y="-30%" width="160%" height="160%">
                                        <feGaussianBlur stdDeviation="8" result="blur" />
                                        <feComposite in="SourceGraphic" in2="blur" operator="over" />
                                    </filter>
                                    <filter id="glow-blue" x="-30%" y="-30%" width="160%" height="160%">
                                        <feGaussianBlur stdDeviation="10" result="blur" />
                                        <feComposite in="SourceGraphic" in2="blur" operator="over" />
                                    </filter>
                                </defs>
                                <g className="peptide-group">
                                    <line x1="70" y1="110" x2="130" y2="170" className="peptide-bond-line" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3 3" />
                                    <line x1="130" y1="170" x2="210" y2="120" className="peptide-bond-line" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3 3" />
                                    <line x1="210" y1="120" x2="290" y2="170" className="peptide-bond-line" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3 3" />
                                    <line x1="290" y1="170" x2="340" y2="120" className="peptide-bond-line" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3 3" />
                                    <line x1="340" y1="120" x2="270" y2="260" className="peptide-bond-line" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3 3" />
                                    <line x1="270" y1="260" x2="160" y2="280" className="peptide-bond-line" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3 3" />

                                    <path d="M 70 110 A 150 150 0 0 1 340 120" className="peptide-fold-curve" stroke="rgba(13, 148, 136, 0.12)" strokeWidth="1" strokeDasharray="2 3" fill="none" />
                                    <path d="M 130 170 A 120 120 0 0 0 160 280" className="peptide-fold-curve" stroke="rgba(14, 165, 233, 0.12)" strokeWidth="1" strokeDasharray="2 3" fill="none" />

                                    <circle cx="70" cy="110" r="16" className="node-circle node-teal" fill="#ffffff" stroke="#0d9488" strokeWidth="2" filter="url(#glow-teal)" />
                                    <circle cx="130" cy="170" r="18" className="node-circle node-blue" fill="#ffffff" stroke="#0ea5e9" strokeWidth="2" filter="url(#glow-blue)" />
                                    <circle cx="210" cy="120" r="16" className="node-circle node-dark" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
                                    <circle cx="290" cy="170" r="20" className="node-circle node-teal" fill="#ffffff" stroke="#0d9488" strokeWidth="2.5" filter="url(#glow-teal)" />
                                    <circle cx="340" cy="120" r="17" className="node-circle node-blue" fill="#ffffff" stroke="#0ea5e9" strokeWidth="2" filter="url(#glow-blue)" />
                                    <circle cx="270" cy="260" r="19" className="node-circle node-dark" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
                                    <circle cx="160" cy="280" r="18" className="node-circle node-blue" fill="#ffffff" stroke="#0ea5e9" strokeWidth="2" filter="url(#glow-blue)" />

                                    <text x="70" y="115" className="node-text">P</text>
                                    <text x="130" y="175" className="node-text">E</text>
                                    <text x="210" y="125" className="node-text">P</text>
                                    <text x="290" y="175" className="node-text">M</text>
                                    <text x="340" y="125" className="node-text">A</text>
                                    <text x="270" y="265" className="node-text">K</text>
                                    <text x="160" y="285" className="node-text">E</text>
                                </g>
                            </svg>
                        </div>
                    </div>
                </div>
            </section>

            {/* 品质验证面板 (Certificate & Verification) */}
            <section id="assurance" className="assurance-section">
                <div className="section-container">
                    <div className="assurance-grid">
                        <div className="assurance-content">
                            <span className="section-tag">QUALITY GUARANTEE</span>
                            <h2 className="section-title">你的高标准，不容一丝误差</h2>
                            <p className="assurance-text">
                                你收到的每一支多肽，都必须具备无可争议的纯度保证。这就是为什么我们为你的每一个订单都匹配了专属的 **HPLC（高效液相色谱）** 与 **MS（质谱）** 分析谱图。
                            </p>
                            <p className="assurance-text">
                                无需盲信，你的标准由数据亲自验证。在右侧色谱面板中，你可以悬停或触摸来查看我们如何检测并确保为你定制的 **99.82%** 巅峰纯度表现。
                            </p>
                            <div className="assurance-points">
                                <div className="point-item">
                                    <span className="point-icon">✓</span>
                                    <span><strong>你独特的单克隆纯度检测</strong>：确保无任何杂质干扰你的项目。</span>
                                </div>
                                <div className="point-item">
                                    <span className="point-icon">✓</span>
                                    <span><strong>你的分子量精准校准</strong>：质谱仪为你精确定位到分子结构级别。</span>
                                </div>
                            </div>
                        </div>

                        <div ref={chartRef} className="assurance-chart-container">
                            <div className="chart-header">
                                <div className="chart-title-group">
                                    <span className="chart-title">你的多肽品质分析图谱 (HPLC-UV 220nm)</span>
                                    <span className="chart-subtitle">批次代码: PM-2026-07 (已通过)</span>
                                </div>
                                <div className="chart-status">已验证 99.82%</div>
                            </div>

                            <div className="chart-body">
                                <svg className="hplc-chart" viewBox="0 0 500 250">
                                    <line x1="40" y1="20" x2="40" y2="210" stroke="#f1f5f9" strokeWidth="1" />
                                    <line x1="40" y1="210" x2="470" y2="210" stroke="#cbd5e1" strokeWidth="1.5" />
                                    <line x1="40" y1="160" x2="470" y2="160" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="2 4" />
                                    <line x1="40" y1="110" x2="470" y2="110" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="2 4" />
                                    <line x1="40" y1="60" x2="470" y2="60" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="2 4" />

                                    <text x="30" y="214" className="axis-label" textAnchor="end">0</text>
                                    <text x="30" y="164" className="axis-label" textAnchor="end">50</text>
                                    <text x="30" y="114" className="axis-label" textAnchor="end">100</text>
                                    <text x="30" y="64" className="axis-label" textAnchor="end">150</text>
                                    <text x="15" y="120" className="axis-title" transform="rotate(-90 15 120)">响应值 (mAU)</text>

                                    <text x="100" y="225" className="axis-label" textAnchor="middle">5.0</text>
                                    <text x="200" y="225" className="axis-label" textAnchor="middle">10.0</text>
                                    <text x="300" y="225" className="axis-label" textAnchor="middle">15.0</text>
                                    <text x="400" y="225" className="axis-label" textAnchor="middle">20.0</text>
                                    <text x="250" y="242" className="axis-title">保留时间 (Retention Time, min)</text>

                                    <path className="hplc-path" d="M 40 210 L 80 210 L 100 209 L 120 210 L 180 210 L 200 209.5 L 210 208 L 220 210 L 240 210 L 245 208 L 248 190 L 252 50 L 255 185 L 258 209 L 265 210 L 310 210 L 315 207 L 320 210 L 380 210 L 400 209 L 470 210" fill="none" stroke="url(#accent-gradient)" strokeWidth="2.5" strokeLinecap="round" />
                                    <path className="hplc-fill" d="M 40 210 L 80 210 L 100 209 L 120 210 L 180 210 L 200 209.5 L 210 208 L 220 210 L 240 210 L 245 208 L 248 190 L 252 50 L 255 185 L 258 209 L 265 210 L 310 210 L 315 207 L 320 210 L 380 210 L 400 209 L 470 210 L 470 210 L 40 210 Z" fill="url(#fill-gradient)" />

                                    <g className="chart-marker" transform="translate(252, 50)">
                                        <circle cx="0" cy="0" r="6" fill="#0d9488" />
                                        <circle cx="0" cy="0" r="14" className="marker-pulse" fill="#0d9488" opacity="0.4" />
                                        <g className="chart-tooltip">
                                            <rect x="-65" y="-55" width="130" height="45" rx="4" fill="#0f172a" />
                                            <text x="0" y="-38" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="bold">主峰纯度: 99.82%</text>
                                            <text x="0" y="-23" textAnchor="middle" fill="#94a3b8" fontSize="9">保留时间: 12.45 min</text>
                                            <polygon points="0,0 -5,-10 5,-10" fill="#0f172a" transform="translate(0, -10)" />
                                        </g>
                                    </g>

                                    <defs>
                                        <linearGradient id="accent-gradient" x1="0" y1="0" x2="1" y2="0">
                                            <stop offset="0%" stopColor="#0ea5e9" />
                                            <stop offset="50%" stopColor="#0d9488" />
                                            <stop offset="100%" stopColor="#0ea5e9" />
                                        </linearGradient>
                                        <linearGradient id="fill-gradient" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#0d9488" stopOpacity="0.18" />
                                            <stop offset="100%" stopColor="#0d9488" stopOpacity="0.0" />
                                        </linearGradient>
                                    </defs>
                                </svg>
                            </div>

                            <div className="chart-footer">
                                <div className="spec-detail">
                                    <span className="spec-label">检测仪器:</span>
                                    <span className="spec-val">Agilent 1260 Infinity II</span>
                                </div>
                                <div className="spec-detail">
                                    <span className="spec-label">分析柱型:</span>
                                    <span className="spec-val">C18 Reverse-Phase</span>
                                </div>
                                <div className="spec-detail">
                                    <span className="spec-label">你的批次状态:</span>
                                    <span className="spec-val text-success">验证合格</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 痛点互动诊断版块 */}
            <section className="challenges-section">
                <div className="section-container">
                    <div className="section-header">
                        <span className="section-tag">IDENTIFY YOUR CHALLENGES</span>
                        <h2 className="section-title">定位你的研发与健康瓶颈</h2>
                        <p className="section-desc">
                            选择你当前面临的生理状态或实验阻碍，悬停或触控卡片以获取为你量身配给的定制方案。
                        </p>
                    </div>

                    <div className="challenges-grid">
                        <div className="challenge-card">
                            <div className="card-inner">
                                <div className="card-front">
                                    <div className="card-badge">PHYSIOLOGICAL / 你的身体</div>
                                    <h4 className="challenge-text">机体自我修护周期延长</h4>
                                    <p className="challenge-sub">高强度工作或运动后，酸痛与机能复原进度迟缓，精力难以快速重归巅峰。</p>
                                    <span className="hover-tip">悬停获取诊断配给 →</span>
                                </div>
                                <div className="card-back">
                                    <div className="prescription-badge">DIAGNOSIS / 你的配给</div>
                                    <h4 className="prescription-title">机体自愈多肽 BPC-157</h4>
                                    <p className="prescription-text">靶向促进你的韧带、肌腱及组织黏膜自愈。加速细胞重建，让你安全重获高能动力。</p>
                                    <a href="#/products?product=BPC-157" className="btn btn-sm btn-primary prescription-btn">获取你的恢复方案</a>
                                </div>
                            </div>
                        </div>

                        <div className="challenge-card">
                            <div className="card-inner">
                                <div className="card-front">
                                    <div className="card-badge">PHYSIOLOGICAL / 你的身体</div>
                                    <h4 className="challenge-text">深层细胞生机与代谢变缓</h4>
                                    <p className="challenge-sub">睡眠结构碎片化，清晨醒来感到机体沉重，缺乏应有的细胞年轻态活力感。</p>
                                    <span className="hover-tip">悬停获取诊断配给 →</span>
                                </div>
                                <div className="card-back">
                                    <div className="prescription-badge">DIAGNOSIS / 你的配给</div>
                                    <h4 className="prescription-title">细胞生机多肽 Epitalon</h4>
                                    <p className="prescription-text">支持维持你的染色体端粒长度。修复你的生物钟深度睡眠，唤醒你身体的长效生机。</p>
                                    <a href="#/products?product=Epitalon" className="btn btn-sm btn-primary prescription-btn">获取你的年轻方案</a>
                                </div>
                            </div>
                        </div>

                        <div className="challenge-card">
                            <div className="card-inner">
                                <div className="card-front">
                                    <div className="card-badge">PHYSIOLOGICAL / 你的身体</div>
                                    <h4 className="challenge-text">皮肤屏障松弛与岁月痕迹</h4>
                                    <p class="challenge-sub">表皮屏障脆弱多变，受到外界光照及自由基侵害，细纹增多且弹性蛋白流失。</p>
                                    <span class="hover-tip">悬停获取诊断配给 →</span>
                                </div>
                                <div className="card-back">
                                    <div className="prescription-badge">DIAGNOSIS / 你的配给</div>
                                    <h4 className="prescription-title">蓝铜胜肽 GHK-Cu</h4>
                                    <p className="prescription-text">激发你皮下的胶原新生与弹性纤维自我生成。平滑你的肌肤岁月细纹，重筑紧致屏障。</p>
                                    <a href="#/products?product=GHK-Cu" className="btn btn-sm btn-primary prescription-btn">获取你的美肤方案</a>
                                </div>
                            </div>
                        </div>

                        <div className="challenge-card">
                            <div className="card-inner">
                                <div className="card-front">
                                    <div className="card-badge">ACADEMIC / 你的学术项目</div>
                                    <h4 className="challenge-text">学术项目纯度受限</h4>
                                    <p className="challenge-sub">你的学术论文或前沿课题要求极高精度数据，但常规多肽纯度波动干扰了实验结果。</p>
                                    <span className="hover-tip">悬停获取诊断配给 →</span>
                                </div>
                                <div className="card-back">
                                    <div className="prescription-badge">DIAGNOSIS / 你的配给</div>
                                    <h4 className="prescription-title">高纯度多肽定制合成</h4>
                                    <p className="prescription-text">我们根据你的学术规格进行单克隆高压纯化，提供 99.8%+ 超高纯度，消除杂峰干扰。</p>
                                    <a href="#/custom" className="btn btn-sm btn-primary prescription-btn">定制你的专属多肽</a>
                                </div>
                            </div>
                        </div>

                        <div className="challenge-card">
                            <div className="card-inner">
                                <div className="card-front">
                                    <div className="card-badge">RESEARCH / 你的实验</div>
                                    <h4 className="challenge-text">前沿多肽现货短缺</h4>
                                    <p className="challenge-sub">热门前沿多肽国内无库存，面临漫长进口等待期，延误你的项目交期与关键进度。</p>
                                    <span className="hover-tip">悬停获取诊断配给 →</span>
                                </div>
                                <div className="card-back">
                                    <div className="prescription-badge">DIAGNOSIS / 你的配给</div>
                                    <h4 className="prescription-title">前沿多肽现货库</h4>
                                    <p className="prescription-text">我们备齐了 Semaglutide、Tirzepatide 等高规格现货，为你提供即发即达的速发保障。</p>
                                    <a href="#/products" className="btn btn-sm btn-primary prescription-btn">浏览你的产品目录</a>
                                </div>
                            </div>
                        </div>

                        <div className="challenge-card">
                            <div className="card-inner">
                                <div className="card-front">
                                    <div className="card-badge">RESEARCH / 你的实验</div>
                                    <h4 class="challenge-text">中试量产质控瓶颈</h4>
                                    <p class="challenge-sub">多肽从毫克级走向中试和商业克级、公斤级开发时，杂质档案与工艺路线出现瓶颈，合规性缺失。</p>
                                    <span class="hover-tip">悬停获取诊断配给 →</span>
                                </div>
                                <div className="card-back">
                                    <div className="prescription-badge">DIAGNOSIS / 你的配给</div>
                                    <h4 className="prescription-title">高规格原料多肽生产</h4>
                                    <p className="prescription-text">为你定制一站式工艺放大与溶解盐转换服务。满足你的商业和工艺合规指标。</p>
                                    <a href="#/custom" className="btn btn-sm btn-primary prescription-btn">开启你的规模评估</a>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 本地联络网络 */}
            <section className="agents-section">
                <div className="section-container">
                    <div className="section-header">
                        <span className="section-tag">LOCAL TRUST</span>
                        <h2 className="section-title">你在当地的专属保障与联络网络</h2>
                        <p className="section-desc">
                            无论你在哪里开展生命科学探索或实施健康管理，我们本地的专属代表都在为你守护时效与合规。
                        </p>
                    </div>

                    <div className="agents-grid">
                        <div className="agent-card">
                            <div className="agent-header">
                                <div className="agent-meta">
                                    <span className="agent-country">Paraguay / 拉美地区</span>
                                    <h4 className="agent-name">Ing. Carlos Ortiz</h4>
                                    <span className="agent-title">拉美渠道主管</span>
                                </div>
                                <div className="agent-avatar">
                                    <span className="avatar-placeholder">CO</span>
                                </div>
                            </div>
                            <p className="agent-desc">
                                “专注于保障你南美自贸区海关的免税通关流程，并为你提供西班牙语本地化多肽溶解性测试的技术支持。”
                            </p>
                            <div className="agent-contacts">
                                <a href="https://wa.me/595900000000" target="_blank" rel="noopener noreferrer" className="btn-agent-whatsapp">
                                    <svg className="whatsapp-icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.503-5.733-1.464L0 24zm6.59-4.846c1.6.95 3.198 1.451 4.797 1.453 5.485.002 9.948-4.412 9.95-9.833.001-2.627-1.02-5.1-2.875-6.958C16.602 1.957 14.135.938 11.999.937A9.873 9.873 0 0 0 2.155 10.77c-.002 1.637.426 3.238 1.242 4.673l-.997 3.645 3.746-.981.18-.108c.001 0 0 0 0 0z" />
                                    </svg>
                                    <span>WhatsApp 沟通</span>
                                </a>
                                <a href="mailto:paraguay@pepmake.com" className="btn-agent-email" title="发送邮件">📧</a>
                            </div>
                        </div>

                        <div className="agent-card">
                            <div className="agent-header">
                                <div className="agent-meta">
                                    <span className="agent-country">United States / 北美区</span>
                                    <h4 className="agent-name">Dr. Sarah Jenkins</h4>
                                    <span className="agent-title">北美区项目经理</span>
                                </div>
                                <div className="agent-avatar">
                                    <span className="avatar-placeholder">SJ</span>
                                </div>
                            </div>
                            <p className="agent-desc">
                                “为你对接美国 FDA 清关流程与多肽的 USD 电汇结算，并依托 FedEx 冷链网点保障你的多肽快速交付。”
                            </p>
                            <div className="agent-contacts">
                                <a href="https://wa.me/15550000000" target="_blank" rel="noopener noreferrer" className="btn-agent-whatsapp">
                                    <svg className="whatsapp-icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.503-5.733-1.464L0 24zm6.59-4.846c1.6.95 3.198 1.451 4.797 1.453 5.485.002 9.948-4.412 9.95-9.833.001-2.627-1.02-5.1-2.875-6.958C16.602 1.957 14.135.938 11.999.937A9.873 9.873 0 0 0 2.155 10.77c-.002 1.637.426 3.238 1.242 4.673l-.997 3.645 3.746-.981.18-.108c.001 0 0 0 0 0z" />
                                    </svg>
                                    <span>WhatsApp 沟通</span>
                                </a>
                                <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="btn-agent-social" title="LinkedIn">
                                    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                                        <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                                    </svg>
                                </a>
                            </div>
                        </div>

                        <div className="agent-card">
                            <div className="agent-header">
                                <div className="agent-meta">
                                    <span className="agent-country">United Kingdom / 欧洲网络</span>
                                    <h4 className="agent-name">Dr. Oliver Brooks</h4>
                                    <span className="agent-title">欧洲本土项目负责人</span>
                                </div>
                                <div className="agent-avatar">
                                    <span className="avatar-placeholder">OB</span>
                                </div>
                            </div>
                            <p className="agent-desc">
                                “为你保障符合英国和欧盟大学的内部采购报销流程，确保数据安全完全符合本土 GDPR 严苛规范。”
                            </p>
                            <div className="agent-contacts">
                                <a href="https://wa.me/447000000000" target="_blank" rel="noopener noreferrer" className="btn-agent-whatsapp">
                                    <svg className="whatsapp-icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.503-5.733-1.464L0 24zm6.59-4.846c1.6.95 3.198 1.451 4.797 1.453 5.485.002 9.948-4.412 9.95-9.833.001-2.627-1.02-5.1-2.875-6.958C16.602 1.957 14.135.938 11.999.937A9.873 9.873 0 0 0 2.155 10.77c-.002 1.637.426 3.238 1.242 4.673l-.997 3.645 3.746-.981.18-.108c.001 0 0 0 0 0z" />
                                    </svg>
                                    <span>WhatsApp 沟通</span>
                                </a>
                                <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="btn-agent-social" title="LinkedIn">
                                    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                                        <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                                    </svg>
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </>
    );
}
