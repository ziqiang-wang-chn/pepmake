import React, { useState, useEffect } from 'react';

export default function InquiryModal({ isOpen, onClose, productName, selectedQty }) {
    const [userName, setUserName] = useState('');
    const [userEmail, setUserEmail] = useState('');
    const [userOrg, setUserOrg] = useState('');
    const [qty, setQty] = useState('');
    const [details, setDetails] = useState('');
    const [submittedEmail, setSubmittedEmail] = useState('');
    const [isSubmitted, setIsSubmitted] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setQty(selectedQty || '10mg');
            setDetails(`Requesting quote for 【${productName}】 (${selectedQty || '10mg'}). Please attach HPLC and MS batch report.`);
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
                <button className="modal-close" onClick={handleClose} aria-label="Close inquiry form">&times;</button>
                
                {!isSubmitted ? (
                    <>
                        <div className="inquiry-header">
                            <span className="section-tag">INQUIRY</span>
                            <h2 className="inquiry-title">Inquire Specifications</h2>
                            <p className="inquiry-desc">
                                Inquiring about <strong className="text-accent">{productName}</strong>. Your project manager will email a quote within 24 hours.
                            </p>
                        </div>
                        
                        <form className="inquiry-form" onSubmit={handleSubmit}>
                            <div className="form-row">
                                <div className="form-group">
                                    <label htmlFor="modalUserName" className="form-label">Name</label>
                                    <input 
                                        type="text" 
                                        id="modalUserName" 
                                        className="form-input" 
                                        placeholder="Your Name" 
                                        value={userName}
                                        onChange={(e) => setUserName(e.target.value)}
                                        required 
                                        autoFocus
                                    />
                                </div>
                                <div className="form-group">
                                    <label htmlFor="modalUserEmail" className="form-label">Email</label>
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
                                    <label htmlFor="modalUserOrg" className="form-label">Organization (Optional)</label>
                                    <input 
                                        type="text" 
                                        id="modalUserOrg" 
                                        className="form-input" 
                                        placeholder="Institute / Company" 
                                        value={userOrg}
                                        onChange={(e) => setUserOrg(e.target.value)}
                                    />
                                </div>
                                <div className="form-group">
                                    <label htmlFor="modalQty" className="form-label">Quantity</label>
                                    <input 
                                        type="text" 
                                        id="modalQty" 
                                        className="form-input" 
                                        placeholder="e.g., 10 vials / 100g" 
                                        value={qty}
                                        onChange={(e) => setQty(e.target.value)}
                                        required 
                                    />
                                </div>
                            </div>
                            
                            <div className="form-group">
                                <label htmlFor="modalDetails" className="form-label">Specifications / Requirements</label>
                                <textarea 
                                    id="modalDetails" 
                                    className="form-textarea" 
                                    rows="3" 
                                    placeholder="Solubility, aliquot sizes, HPLC report demands, etc." 
                                    value={details}
                                    onChange={(e) => setDetails(e.target.value)}
                                    required
                                />
                            </div>
                            
                            <div className="form-footer">
                                <button type="submit" className="btn btn-primary btn-submit">
                                    <span>Submit Inquiry</span>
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
                        <h3 className="success-title">Inquiry Submitted</h3>
                        <p className="success-desc">
                            Your quote and HPLC report will be sent to <span className="text-semibold">{submittedEmail}</span> within 24 hours.
                        </p>
                        <button type="button" className="btn btn-secondary modal-success-close" onClick={handleClose}>Close</button>
                    </div>
                )}
            </div>
        </div>
    );
}
