import React, { useState } from 'react';

export default function Contact() {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [socialType, setSocialType] = useState('WhatsApp');
    const [handle, setHandle] = useState('');
    const [message, setMessage] = useState('');
    const [submitted, setSubmitted] = useState(false);

    const handleSubmit = (e) => {
        e.preventDefault();
        setSubmitted(true);
    };

    return (
        <>
            <section className="page-hero">
                <div className="section-container">
                    <span className="badge">SUPPORT</span>
                    <h1 className="page-title">Contact Support & Community</h1>
                    <p className="page-subtitle">
                        Reach out to our scientific representatives or join our community channels for batch updates and volume inquiries.
                    </p>
                </div>
            </section>

            <section className="contact-details-section">
                <div className="section-container">
                    <div className="contact-layout-grid">
                        
                        {/* Left Side: Social & Instant Channels */}
                        <div className="contact-channels-info">
                            <h2 className="contact-sub-title">Direct Messaging Channels</h2>
                            <p className="contact-intro-text">
                                Connect with our local representatives for fast responses regarding custom synthesis orders, shipping estimates, or COA verifications.
                            </p>

                            <div className="channel-cards-list">
                                <a 
                                    href="https://wa.me/15550000000" 
                                    target="_blank" 
                                    rel="noopener noreferrer" 
                                    className="contact-channel-card whatsapp-card"
                                >
                                    <div className="card-icon-bubble">💬</div>
                                    <div className="card-detail-info">
                                        <h4>WhatsApp Support</h4>
                                        <span className="card-label">North America & Global</span>
                                        <p className="card-action-hint">Click to start direct chat with Dr. Sarah Jenkins</p>
                                    </div>
                                </a>

                                <a 
                                    href="https://wa.me/595900000000" 
                                    target="_blank" 
                                    rel="noopener noreferrer" 
                                    className="contact-channel-card whatsapp-card"
                                >
                                    <div className="card-icon-bubble">💬</div>
                                    <div className="card-detail-info">
                                        <h4>WhatsApp Support</h4>
                                        <span className="card-label">Latin America & Customs Support</span>
                                        <p className="card-action-hint">Click to start chat with Ing. Carlos Ortiz</p>
                                    </div>
                                </a>

                                <a 
                                    href="https://t.me/pepmake_support" 
                                    target="_blank" 
                                    rel="noopener noreferrer" 
                                    className="contact-channel-card telegram-card"
                                >
                                    <div className="card-icon-bubble">✈️</div>
                                    <div className="card-detail-info">
                                        <h4>Telegram Channel</h4>
                                        <span className="card-label">Official Support Desk</span>
                                        <p className="card-action-hint">Click to launch chat in Telegram client</p>
                                    </div>
                                </a>

                                <a 
                                    href="https://t.me/pepmake_community" 
                                    target="_blank" 
                                    rel="noopener noreferrer" 
                                    className="contact-channel-card community-card"
                                >
                                    <div className="card-icon-bubble">👥</div>
                                    <div className="card-detail-info">
                                        <h4>PepMake Community Group</h4>
                                        <span className="card-label">Batch Releases & HPLC Discussion</span>
                                        <p className="card-action-hint">Join group for community reviews & batch updates</p>
                                    </div>
                                </a>

                                <div className="contact-channel-card email-card">
                                    <div className="card-icon-bubble">📧</div>
                                    <div className="card-detail-info">
                                        <h4>Email Service</h4>
                                        <span className="card-label">support@pepmake.com</span>
                                        <p className="card-action-hint">We respond within 12 hours. Send documentation here.</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Right Side: Message Submission Form */}
                        <div className="contact-form-panel">
                            {!submitted ? (
                                <>
                                    <h3 className="contact-form-title">Send a Quick Message</h3>
                                    <p className="contact-form-desc">
                                        Leave your message below and a local representative will contact you via your preferred platform.
                                    </p>

                                    <form className="inquiry-form" onSubmit={handleSubmit}>
                                        <div className="form-group">
                                            <label className="form-label">Your Name</label>
                                            <input 
                                                type="text" 
                                                className="form-input" 
                                                placeholder="Dr. Alexander" 
                                                value={name}
                                                onChange={(e) => setName(e.target.value)}
                                                required 
                                            />
                                        </div>

                                        <div className="form-group">
                                            <label className="form-label">Email Address</label>
                                            <input 
                                                type="email" 
                                                className="form-input" 
                                                placeholder="alex@domain.edu" 
                                                value={email}
                                                onChange={(e) => setEmail(e.target.value)}
                                                required 
                                            />
                                        </div>

                                        <div className="form-row">
                                            <div className="form-group">
                                                <label className="form-label">Prefer Contact via</label>
                                                <select 
                                                    className="form-input"
                                                    value={socialType}
                                                    onChange={(e) => setSocialType(e.target.value)}
                                                >
                                                    <option value="WhatsApp">WhatsApp</option>
                                                    <option value="Telegram">Telegram</option>
                                                    <option value="Email">Email Only</option>
                                                </select>
                                            </div>
                                            <div className="form-group">
                                                <label className="form-label">Username / Handle / Number</label>
                                                <input 
                                                    type="text" 
                                                    className="form-input" 
                                                    placeholder="@handle or +123..." 
                                                    value={handle}
                                                    onChange={(e) => setHandle(e.target.value)}
                                                    required={socialType !== 'Email'}
                                                />
                                            </div>
                                        </div>

                                        <div className="form-group">
                                            <label className="form-label">Message details</label>
                                            <textarea 
                                                className="form-input" 
                                                rows="5"
                                                placeholder="Inquire about batch COAs, sample requests, or bulk order pricing..." 
                                                value={message}
                                                onChange={(e) => setMessage(e.target.value)}
                                                required
                                            ></textarea>
                                        </div>

                                        <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '16px' }}>
                                            Submit Message Request
                                        </button>
                                    </form>
                                </>
                            ) : (
                                <div className="submit-success-message" style={{ padding: '40px 20px' }}>
                                    <div className="success-icon">✓</div>
                                    <h3 className="success-title">Message Sent</h3>
                                    <p className="success-desc">
                                        Thank you, <span className="text-semibold">{name}</span>. A representative will contact you on <span className="text-bold">{socialType}</span> shortly.
                                    </p>
                                    <button 
                                        type="button" 
                                        className="btn btn-secondary" 
                                        onClick={() => setSubmitted(false)}
                                        style={{ marginTop: '20px' }}
                                    >
                                        Send Another Message
                                    </button>
                                </div>
                            )}
                        </div>

                    </div>
                </div>
            </section>
        </>
    );
}
