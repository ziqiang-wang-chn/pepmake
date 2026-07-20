import React, { useState, useEffect } from 'react';

export default function InquiryModal({ isOpen, onClose, productName, selectedQty }) {
    const [userName, setUserName] = useState('');
    const [userEmail, setUserEmail] = useState('');
    const [userOrg, setUserOrg] = useState('');
    const [qty, setQty] = useState('');
    const [details, setDetails] = useState('');
    const [submittedEmail, setSubmittedEmail] = useState('');
    const [isSubmitted, setIsSubmitted] = useState(false);

    // Auto-prefill content in English when route parameters change
    useEffect(() => {
        if (isOpen) {
            setQty(selectedQty || '10mg');
            setDetails(`Hello, I am planning to purchase 【${productName}】 (specification: ${selectedQty || '10mg'}) for my project. Please assist me in calculating a quote for this specification, and provide the custom HPLC and MS validation spectra with the delivery.`);
            setIsSubmitted(false);
        }
    }, [isOpen, productName, selectedQty]);

    const handleSubmit = (e) => {
        e.preventDefault();
        setSubmittedEmail(userEmail);
        setIsSubmitted(true);
    };

    const handleClose = () => {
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
                            <h2 className="inquiry-title">Get Your Order Scheme</h2>
                            <p className="inquiry-desc">
                                You are inquiring about the specifications for <strong className="text-accent">{productName}</strong>. Please leave your basic contact info, specific quantity, and purity requirements. Your dedicated project manager will contact you within 24 hours to provide a quote.
                            </p>
                        </div>
                        
                        <form className="inquiry-form" onSubmit={handleSubmit}>
                            <div className="form-row">
                                <div className="form-group">
                                    <label htmlFor="modalUserName" className="form-label">How should we address you?</label>
                                    <input 
                                        type="text" 
                                        id="modalUserName" 
                                        className="form-input" 
                                        placeholder="Name / Contact Person" 
                                        value={userName}
                                        onChange={(e) => setUserName(e.target.value)}
                                        required 
                                        autoFocus
                                    />
                                </div>
                                <div className="form-group">
                                    <label htmlFor="modalUserEmail" className="form-label">Your contact email?</label>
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
                                    <label htmlFor="modalUserOrg" className="form-label">Your organization or company (Optional)</label>
                                    <input 
                                        type="text" 
                                        id="modalUserOrg" 
                                        className="form-input" 
                                        placeholder="R&D Institute / Enterprise / Personal Project" 
                                        value={userOrg}
                                        onChange={(e) => setUserOrg(e.target.value)}
                                    />
                                </div>
                                <div className="form-group">
                                    <label htmlFor="modalQty" className="form-label">Your expected quantity</label>
                                    <input 
                                        type="text" 
                                        id="modalQty" 
                                        className="form-input" 
                                        placeholder="e.g., 10 vials lyophilized powder / 100g bulk" 
                                        value={qty}
                                        onChange={(e) => setQty(e.target.value)}
                                        required 
                                    />
                                </div>
                            </div>
                            
                            <div className="form-group">
                                <label htmlFor="modalDetails" className="form-label">Your specific specifications and custom requirements</label>
                                <textarea 
                                    id="modalDetails" 
                                    className="form-textarea" 
                                    rows="3" 
                                    placeholder="e.g., specific application direction, special aliquot sizes needed, specific request for HPLC testing report, etc..." 
                                    value={details}
                                    onChange={(e) => setDetails(e.target.value)}
                                    required
                                />
                            </div>
                            
                            <div className="form-footer">
                                <button type="submit" className="btn btn-primary btn-submit">
                                    <span>Submit Your Inquiry</span>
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
                        <h3 className="success-title">Your Scheme Request Has Been Safely Delivered</h3>
                        <p className="success-desc">
                            Our team is calculating the stock specifications and shipment arrangements of your peptide raw materials. Your dedicated consultant will send your exclusive order scheme and HPLC sample report to your email within 24 hours: <span className="text-semibold">{submittedEmail}</span>.
                        </p>
                        <button type="button" className="btn btn-secondary modal-success-close" onClick={handleClose}>Close Window</button>
                    </div>
                )}
            </div>
        </div>
    );
}
