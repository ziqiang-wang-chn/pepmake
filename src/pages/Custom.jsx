import React, { useState } from 'react';

const aaWeights = {
    'A': 71.08, 'R': 156.19, 'N': 114.10, 'D': 115.09, 'C': 103.14,
    'Q': 128.13, 'E': 129.12, 'G': 57.05,  'H': 137.14, 'I': 113.16,
    'L': 113.16, 'K': 128.17, 'M': 131.19, 'F': 147.18, 'P': 97.12,
    'S': 87.08,  'T': 101.10, 'W': 186.21, 'Y': 163.18, 'V': 99.13
};

const purityOptions = [
    { label: '98%+', desc: '研发推荐', val: '98%+ (高纯级)' },
    { label: '99%+', desc: '超高纯', val: '99%+ (精密级)' },
    { label: '95%', desc: '日常级', val: '95%+ (日常级)' },
    { label: '90%', desc: '粗级', val: '90%+ (粗级)' }
];

const quantityOptions = [
    { label: '1-4 mg', val: '1-4 mg' },
    { label: '5-9 mg', val: '5-9 mg' },
    { label: '10-14 mg', val: '10-14 mg' },
    { label: '15-19 mg', val: '15-19 mg' },
    { label: '定制大容量', val: '定制大包装 (20mg+ / 克级)' }
];

const modOptions = [
    { id: 'acet', label: 'N-Terminal Acetylation (N端乙酰化)', val: 'N端乙酰化 (Acetylation)' },
    { id: 'amid', label: 'C-Terminal Amidation (C端酰胺化)', val: 'C端酰胺化 (Amidation)' },
    { id: 'biot', label: 'Biotinylation (生物素标记)', val: '生物素化 (Biotinylation)' },
    { id: 'disu', label: 'Disulfide Bond (二硫键成环)', val: '二硫键成环 (Disulfide Bond)' },
    { id: 'fitc', label: 'FITC Labeling (荧光素标记)', val: '荧光标记 FITC' },
    { id: 'isot', label: 'Stable Isotope Labeling (稳定同位素)', val: '同位素标记 (Stable Isotope)' }
];

export default function Custom() {
    const [sequence, setSequence] = useState('');
    const [purity, setPurity] = useState(purityOptions[0].val);
    const [quantity, setQuantity] = useState(quantityOptions[0].val);
    const [mods, setMods] = useState([]);
    
    // 询价表单字段
    const [userName, setUserName] = useState('');
    const [userEmail, setUserEmail] = useState('');
    const [userOrg, setUserOrg] = useState('');
    const [instructions, setInstructions] = useState('');
    
    const [submittedEmail, setSubmittedEmail] = useState('');
    const [isSubmitted, setIsSubmitted] = useState(false);

    // 输入清洗逻辑
    const handleSeqChange = (e) => {
        const cleaned = e.target.value.toUpperCase().replace(/[^A-Z]/g, '');
        setSequence(cleaned);
    };

    // 选择修饰逻辑
    const handleModChange = (val) => {
        setMods(prev => 
            prev.includes(val) ? prev.filter(m => m !== val) : [...prev, val]
        );
    };

    // 计算统计数据
    const len = sequence.length;
    const weight = len === 0 ? 0.00 : (18.02 + sequence.split('').reduce((sum, char) => sum + (aaWeights[char] || 110.00), 0));

    const handleSubmit = (e) => {
        e.preventDefault();
        setSubmittedEmail(userEmail);
        setIsSubmitted(true);
    };

    const handleReset = () => {
        setSequence('');
        setPurity(purityOptions[0].val);
        setQuantity(quantityOptions[0].val);
        setMods([]);
        setUserName('');
        setUserEmail('');
        setUserOrg('');
        setInstructions('');
        setIsSubmitted(false);
    };

    // 渲染多肽可视化节点
    const maxNodes = 12;
    const renderVisualNodes = () => {
        if (len === 0) {
            return <span className="visual-placeholder">请在上方输入氨基酸序列以观察你的多肽结构...</span>;
        }

        const nodesCount = Math.min(len, maxNodes);
        const elements = [];

        for (let i = 0; i < nodesCount; i++) {
            const char = sequence[i];
            const isColored = ['C', 'K', 'H', 'Y'].includes(char);
            
            elements.push(
                <div key={`node-${i}`} className={`peptide-node ${isColored ? 'peptide-node-colored' : ''}`}>
                    {char}
                </div>
            );

            // 连接键
            if (i < nodesCount - 1) {
                elements.push(<div key={`bond-${i}`} className="peptide-bond"></div>);
            }
        }

        // 超出12个显示“+N”
        if (len > maxNodes) {
            elements.push(<div key="bond-extra" className="peptide-bond"></div>);
            elements.push(
                <div key="node-extra" className="peptide-node node-extra">
                    +{len - maxNodes}
                </div>
            );
        }

        return elements;
    };

    return (
        <>
            {/* 定制首屏 */}
            <section className="page-hero">
                <div className="section-container">
                    <span className="badge">CUSTOM SYNTHESIS</span>
                    <h1 className="page-title">定制你的专属多肽序列</h1>
                    <p className="page-subtitle">
                        你的创新设计，值得以最精准的手法在无菌 cleanroom 中还原。在此键入并设计你所构想的多肽序列，我们将配合你对纯度、修饰与规模的特定要求，为你快速交付。
                    </p>
                </div>
            </section>

            {/* 定制表单与可视化区 */}
            <section className="customizer-section">
                <div className="section-container">
                    <div className="customizer-grid">
                        
                        {/* 左半：序列设计与参数选择 */}
                        <div className="customizer-builder">
                            <h2 className="block-title">1. 设计你的序列与参数</h2>
                            
                            <div className="form-group">
                                <label htmlFor="peptideSeq" className="form-label">键入你的单字母序列 (A-Z)</label>
                                <textarea 
                                    id="peptideSeq" 
                                    className="form-textarea sequence-input" 
                                    rows="3" 
                                    placeholder="例如: ACDEFGHIKLMNPQRSTVWY..." 
                                    style={{ textTransform: 'uppercase', fontFamily: 'monospace', letterSpacing: '0.1em', fontSize: '1.1rem', fontWeight: 600 }}
                                    value={sequence}
                                    onChange={handleSeqChange}
                                />
                            </div>

                            {/* 多肽链可视化 */}
                            <div className="peptide-visual-wrapper">
                                <span className="visual-label">你的多肽链分子示意 (实时生成)</span>
                                <div id="peptideVisualChain" className="peptide-visual-chain">
                                    {renderVisualNodes()}
                                </div>
                                <div className="sequence-stats">
                                    <div className="stat-item">
                                        <span className="stat-lbl">氨基酸长度:</span>
                                        <span id="seqLen" className="stat-val">{len}</span>
                                    </div>
                                    <div className="stat-item">
                                        <span className="stat-lbl">估算分子量:</span>
                                        <span id="seqWeight" className="stat-val">{weight.toFixed(2)} M.W.</span>
                                    </div>
                                </div>
                            </div>

                            {/* 参数选择 */}
                            <div className="parameters-group">
                                {/* 纯度 */}
                                <div className="parameter-item">
                                    <label className="form-label">你所需的纯度标准</label>
                                    <div className="btn-group-selector" id="puritySelector">
                                        {purityOptions.map((opt) => (
                                            <button 
                                                key={opt.val}
                                                type="button" 
                                                className={`btn-selector ${purity === opt.val ? 'active' : ''}`}
                                                onClick={() => setPurity(opt.val)}
                                            >
                                                {opt.label} <small>{opt.desc}</small>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* 数量 */}
                                <div className="parameter-item">
                                    <label className="form-label">你需要的成品规格数量</label>
                                    <div className="btn-group-selector" id="quantitySelector">
                                        {quantityOptions.map((opt) => (
                                            <button 
                                                key={opt.val}
                                                type="button" 
                                                className={`btn-selector ${quantity === opt.val ? 'active' : ''}`}
                                                onClick={() => setQuantity(opt.val)}
                                            >
                                                {opt.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* 修饰 */}
                                <div className="parameter-item">
                                    <label className="form-label">你需要的分子修饰与标记 (多选)</label>
                                    <div className="checkbox-grid">
                                        {modOptions.map((opt) => (
                                            <label key={opt.id} className="checkbox-container">
                                                <input 
                                                    type="checkbox" 
                                                    name="modification" 
                                                    value={opt.val}
                                                    checked={mods.includes(opt.val)}
                                                    onChange={() => handleModChange(opt.val)}
                                                />
                                                <span className="checkmark"></span>
                                                {opt.label}
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 右半：询价表单 */}
                        <div className="customizer-form-card">
                            <h2 className="block-title">2. 提交你的定制方案</h2>
                            
                            {!isSubmitted ? (
                                <>
                                    <p className="form-intro">
                                        设计完成你的序列参数后，请在此留下你的联系方式。你的项目经理和专属技术顾问将在 24 小时内对你的序列进行合成可行性评估，并将详细的工艺路线和精准报价单回复至你的信箱。
                                    </p>

                                    <form id="customInquiryForm" className="inquiry-form" onSubmit={handleSubmit}>
                                        <div className="form-group">
                                            <label htmlFor="customUserName" className="form-label">如何称呼你？</label>
                                            <input 
                                                type="text" 
                                                id="customUserName" 
                                                className="form-input" 
                                                placeholder="姓名 / 老师" 
                                                value={userName}
                                                onChange={(e) => setUserName(e.target.value)}
                                                required 
                                            />
                                        </div>

                                        <div className="form-group">
                                            <label htmlFor="customUserEmail" className="form-label">你的联系邮箱？</label>
                                            <input 
                                                type="email" 
                                                id="customUserEmail" 
                                                className="form-input" 
                                                placeholder="name@domain.com" 
                                                value={userEmail}
                                                onChange={(e) => setUserEmail(e.target.value)}
                                                required 
                                            />
                                        </div>

                                        <div className="form-group">
                                            <label htmlFor="customUserOrg" className="form-label">你代表的机构或企业 (选填)</label>
                                            <input 
                                                type="text" 
                                                id="customUserOrg" 
                                                className="form-input" 
                                                placeholder="研发机构 / 企业 / 个人研发项目" 
                                                value={userOrg}
                                                onChange={(e) => setUserOrg(e.target.value)}
                                            />
                                        </div>

                                        <div className="form-group">
                                            <label htmlFor="customNotes" className="form-label">你的特别制备要求与项目背景说明</label>
                                            <textarea 
                                                id="customNotes" 
                                                className="form-textarea" 
                                                rows="3" 
                                                placeholder="例如：该序列的溶解度偏好、具体的盐分限制（是否脱盐 TFA-free），或是该多肽在特定体外细胞模型中的浓度要求等..." 
                                                value={instructions}
                                                onChange={(e) => setInstructions(e.target.value)}
                                            />
                                        </div>

                                        <div className="form-footer">
                                            <button type="submit" className="btn btn-primary btn-submit" style={{ width: '100%' }}>
                                                <span>提交你的专属多肽序列</span>
                                                <svg className="submit-icon" width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                    <path d="M1 8H15M15 8L8 1M15 8L8 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                                </svg>
                                            </button>
                                        </div>
                                    </form>
                                </>
                            ) : (
                                <div className="submit-success-message">
                                    <div className="success-icon">✓</div>
                                    <h3 className="success-title">你的定制序列已提交评估</h3>
                                    <p className="success-desc">
                                        我们的合成室已经收到了你所设计的序列规范。专属项目顾问将开始研究合成路线与溶解盐保障，评估结果和精准报价将在 24 小时内发送到你的邮箱：<span className="text-semibold">{submittedEmail}</span>。
                                    </p>
                                    <button type="button" className="btn btn-secondary btn-sm" style={{ width: '100%', marginTop: '20px' }} onClick={handleReset}>设计并提交新序列</button>
                                </div>
                            )}
                        </div>

                    </div>
                </div>
            </section>
        </>
    );
}
