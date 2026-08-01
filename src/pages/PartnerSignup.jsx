import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';

export default function PartnerSignup({ showToast }) {
    const navigate = useNavigate();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [socialPlatform, setSocialPlatform] = useState('WhatsApp');
    const [socialHandle, setSocialHandle] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleSignup = async (e) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            const res = await fetch('/api/partner/signup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: name.trim(),
                    email: email.trim(),
                    socialPlatform,
                    socialHandle: socialHandle.trim(),
                    password: password.trim() || undefined,
                }),
            });
            const data = await res.json();

            if (data.success) {
                if (showToast) showToast('Registration successful! Check your inbox and click the activation link, then log in.');
                navigate('/partner');
            } else {
                if (showToast) showToast(data.error || 'Registration failed. Please try again.');
            }
        } catch {
            if (showToast) showToast('Network error. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    // Registration form
    return (
        <>
            <Helmet>
                <title>Become a Partner | PEPMAKE — Register Your Partner Account</title>
                <meta name="description" content="Register as a PEPMAKE partner. Earn up to 20% commission promoting research peptides. Free registration, custom referral codes, real-time dashboard." />
                <link rel="canonical" href="https://pepmake.com/signup" />
            </Helmet>
            <section className="page-hero" style={{ minHeight: '80vh' }}>
            <div className="section-container" style={{ maxWidth: '500px', margin: '0 auto' }}>
                <div style={{ textAlign: 'center', marginBottom: '32px' }}>
                    <span className="badge">PARTNER PROGRAM</span>
                    <h1 className="page-title" style={{ fontSize: '1.8rem' }}>Become a Partner</h1>
                    <p className="page-subtitle" style={{ fontSize: '0.9rem' }}>
                        Earn 5% commission on every order from customers you refer.
                        Your referrals get 5% off — win-win.
                    </p>
                </div>

                <div style={{
                    padding: '32px', backgroundColor: 'var(--bg-secondary)',
                    borderRadius: 'var(--border-radius-lg)', border: '1px solid var(--border-color)'
                }}>
                    <form onSubmit={handleSignup} className="inquiry-form">
                        <div className="form-group">
                            <label className="form-label">Full Name</label>
                            <input
                                type="text" className="form-input" placeholder="Your name"
                                value={name} onChange={(e) => setName(e.target.value)} required
                            />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Email Address * <span style={{ fontSize: '0.72rem', color: '#f59e0b', fontWeight: 400 }}>(Your referral code, commission updates, and important notices will be sent here)</span></label>
                            <input
                                type="email" className="form-input" placeholder="you@email.com"
                                value={email} onChange={(e) => setEmail(e.target.value)} required
                            />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Password *</label>
                            <input
                                type="password" className="form-input" placeholder="Create a secure login password"
                                value={password} onChange={(e) => setPassword(e.target.value)}
                                autoComplete="new-password" required minLength={6}
                            />
                        </div>
                        <div className="form-row">
                            <div className="form-group">
                                <label className="form-label">Social Platform</label>
                                <select className="form-input" value={socialPlatform}
                                    onChange={(e) => setSocialPlatform(e.target.value)}>
                                    <option value="WhatsApp">WhatsApp</option>
                                    <option value="Telegram">Telegram</option>
                                    <option value="Twitter">Twitter / X</option>
                                    <option value="Reddit">Reddit</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Handle / Username</label>
                                <input
                                    type="text" className="form-input" placeholder="@yourhandle"
                                    value={socialHandle} onChange={(e) => setSocialHandle(e.target.value)}
                                />
                            </div>
                        </div>

                        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: '1.5', margin: '8px 0 16px 0' }}>
                            After registration, log in to your dashboard to create custom promo codes and earn <strong>up to 20% commission</strong> on every referred order.
                        </p>

                        <button type="submit" className="btn btn-primary" style={{ width: '100%' }}
                            disabled={isLoading}>
                            {isLoading ? 'Registering...' : 'Register as Partner'}
                        </button>

                        <p style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '16px' }}>
                            Already a partner? <Link to="/partner" style={{ color: 'var(--accent-color)', fontWeight: 600 }}>Sign In</Link>
                        </p>
                    </form>
                </div>
            </div>
        </section>
        </>
    );
}
