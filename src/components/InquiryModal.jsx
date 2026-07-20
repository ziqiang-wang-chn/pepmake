import React, { useState, useEffect } from 'react';

export default function InquiryModal({ isOpen, onClose, productName, selectedQty }) {
    const [userName, setUserName] = useState('');
    const [userEmail, setUserEmail] = useState('');
    const [userOrg, setUserOrg] = useState('');
    const [qty, setQty] = useState('');
    const [details, setDetails] = useState('');
    const [submittedEmail, setSubmittedEmail] = useState('');
    const [isSubmitted, setIsSubmitted] = useState(false);

    // 当传入的 product 或 selectedQty 发生改变时，自动重置表单预填内容
    useEffect(() => {
        if (isOpen) {
            setQty(selectedQty || '10mg');
            setDetails(`你好，我正在为我的项目规划采购【${productName}】（规格：${selectedQty || '10mg'}）。请协助我核算针对该规格下的报价单，并随货提供专属检测的 HPLC 及质谱验证谱图。`);
            setIsSubmitted(false);
        }
    }, [isOpen, productName, selectedQty]);

    const handleSubmit = (e) => {
        e.preventDefault();
        setSubmittedEmail(userEmail);
        setIsSubmitted(true);
    };

    const handleClose = () => {
        // 重置状态并关闭
        setUserName('');
        setUserEmail('');
        setUserOrg('');
        setQty('');
        setDetails('');
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="modal active" onClick={(e) => e.target.classList.contains('modal') && handleClose()}>
            <div className="modal-content">
                <button className="modal-close" onClick={handleClose}>&times;</button>
                
                {!isSubmitted ? (
                    <>
                        <div className="inquiry-header">
                            <span className="section-tag">REQUEST A SCHEME</span>
                            <h2 className="inquiry-title">获取你的订购方案</h2>
                            <p className="inquiry-desc">
                                你正在针对 <strong className="text-accent">{productName}</strong> 进行规格咨询。请留下你的基本联系方式及你的具体数量、纯度要求，你的专属项目经理将在 24 小时内与你对接并发送报价。
                            </p>
                        </div>
                        
                        <form className="inquiry-form" onSubmit={handleSubmit}>
                            <div className="form-row">
                                <div className="form-group">
                                    <label htmlFor="modalUserName" className="form-label">如何称呼你？</label>
                                    <input 
                                        type="text" 
                                        id="modalUserName" 
                                        className="form-input" 
                                        placeholder="姓名 / 老师" 
                                        value={userName}
                                        onChange={(e) => setUserName(e.target.value)}
                                        required 
                                        autoFocus
                                    />
                                </div>
                                <div className="form-group">
                                    <label htmlFor="modalUserEmail" className="form-label">你的联系邮箱？</label>
                                    <input 
                                        type="email" 
                                        id="modalUserEmail" 
                                        className="form-input" 
                                        placeholder="name@domain.com" 
                                        value={userEmail}
                                        onChange={(e) => setUserEmail(e.target.value)}
                                        required 
                                    />
                                </div>
                            </div>
                            
                            <div className="form-row">
                                <div className="form-group">
                                    <label htmlFor="modalUserOrg" className="form-label">你代表的机构或企业 (选填)</label>
                                    <input 
                                        type="text" 
                                        id="modalUserOrg" 
                                        className="form-input" 
                                        placeholder="研发机构 / 企业 / 个人项目" 
                                        value={userOrg}
                                        onChange={(e) => setUserOrg(e.target.value)}
                                    />
                                </div>
                                <div className="form-group">
                                    <label htmlFor="modalQty" className="form-label">你期望的采购数量</label>
                                    <input 
                                        type="text" 
                                        id="modalQty" 
                                        className="form-input" 
                                        placeholder="例如：10支 冻干粉 / 100g 散装" 
                                        value={qty}
                                        onChange={(e) => setQty(e.target.value)}
                                        required 
                                    />
                                </div>
                            </div>
                            
                            <div className="form-group">
                                <label htmlFor="modalDetails" className="form-label">你的具体说明与定制要求</label>
                                <textarea 
                                    id="modalDetails" 
                                    className="form-textarea" 
                                    rows="3" 
                                    placeholder="例如：具体的应用方向、是否需要特定的分装规格、对 HPLC 检测报告的其他特别要求等..." 
                                    value={details}
                                    onChange={(e) => setDetails(e.target.value)}
                                    required
                                />
                            </div>
                            
                            <div className="form-footer">
                                <button type="submit" className="btn btn-primary btn-submit">
                                    <span>提交你的采购咨询</span>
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
                        <h3 className="success-title">你的方案申请已安全送达</h3>
                        <p className="success-desc">
                            我们的团队正在为你核算多肽原料的仓储规格与发运安排。专属顾问将在 24 小时内将专属你的订购方案及 HPLC 样品报告发送至你的邮箱：<span className="text-semibold">{submittedEmail}</span>。
                        </p>
                        <button type="button" className="btn btn-secondary modal-success-close" onClick={handleClose}>关闭窗口</button>
                    </div>
                )}
            </div>
        </div>
    );
}
