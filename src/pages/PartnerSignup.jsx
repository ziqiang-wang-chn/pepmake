import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';

export default function PartnerSignup({ showToast }) {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [socialPlatform, setSocialPlatform] = useState('WhatsApp');
    const [socialHandle, setSocialHandle] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [signupResult, setSignupResult] = useState(null);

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
                }),
            });
            const data = await res.json();

            if (data.success) {
                localStorage.setItem('pepmake_partner_logged', data.mainCode);
                if (data.token) {
                    localStorage.setItem('pepmake_partner_token', data.token);
                }
                setSignupResult(data);
                if (showToast) showToast(`Welcome, ${data.partnerName}! Your referral code: ${data.mainCode}`);
            } else {
                if (showToast) showToast(data.error || 'Registration failed. Please try again.');
            }
        } catch {
            if (showToast) showToast('Network error. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    // Already signed up successfully — show referral information
    if (signupResult) {
        const referralLink = `${window.location.origin}/checkout?ref=${signupResult.mainCode}`;
        const whatsappMsg = encodeURIComponent(
            `Hi! Use my referral code ${signupResult.mainCode} at PEPMAKE to get ${Math.round(signupResult.discountRate * 100)}% off premium peptides. Check it out: ${referralLink}`
        );

        return (
            <section className="page-hero" style={{ minHeight: '80vh' }}>
                <div className="section-container" style={{ maxWidth: '600px', margin: '0 auto', textAlign: 'center' }}>
                    <div className="success-card-panel" style={{
                        padding: '40px', backgroundColor: 'var(--bg-secondary)',
                        borderRadius: 'var(--border-radius-lg)', border: '1px solid var(--border-color)'
                    }}>
                        <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🎉</div>
                        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
                            You are a Partner Now!
                        </h2>
                        <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', lineHeight: '1.6' }}>
                            Your referral code is{' '}
                            <strong style={{ fontFamily: 'monospace', fontSize: '1.2rem', color: '#10b981' }}>
                                {signupResult.mainCode}
                            </strong>.
                            Customers using your code get <strong>{Math.round(signupResult.discountRate * 100)}% off</strong>,
                            and you earn <strong>{Math.round(signupResult.commissionRate * 100)}% commission</strong>.
                        </p>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'center' }}>
                            <button
                                type="button"
                                className="btn btn-primary"
                                style={{ width: '100%', maxWidth: '320px' }}
                                onClick={() => {
                                    navigator.clipboard.writeText(referralLink);
                                    if (showToast) showToast('Referral link copied!');
                                }}
                            >
                                📋 Copy Your Referral Link
                            </button>
                            <a
                                href={`https://wa.me/?text=${whatsappMsg}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-secondary"
                                style={{ width: '100%', maxWidth: '320px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                            >
                                💬 Share on WhatsApp
                            </a>
                            <Link to="/affiliate" className="btn btn-outline" style={{ width: '100%', maxWidth: '320px' }}>
                                → Go to Dashboard
                            </Link>
                        </div>
                    </div>
                </div>
            </section>
        );
    }

    // Registration form
    return (
        <>
            <Helmet>
                <title>Become a Partner | PEPMAKE — Register Your Affiliate Account</title>
                <meta name="description" content="Register as a PEPMAKE affiliate partner. Earn commissions promoting research peptides. Free registration, auto-generated referral codes, real-time dashboard." />
                <link rel="canonical" href="https://pepmake.pages.dev/signup" />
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
                            <label className="form-label">Email Address</label>
                            <input
                                type="email" className="form-input" placeholder="you@email.com"
                                value={email} onChange={(e) => setEmail(e.target.value)} required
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
                            By registering, your auto-generated referral code gives customers <strong>5% off</strong> and you earn <strong>5% commission</strong> per order. You can create custom codes with different rates from your dashboard after signing up.
                        </p>

                        <button type="submit" className="btn btn-primary" style={{ width: '100%' }}
                            disabled={isLoading}>
                            {isLoading ? 'Registering...' : 'Register as Partner'}
                        </button>

                        <p style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '16px' }}>
                            Already a partner? <Link to="/affiliate" style={{ color: 'var(--accent-color)', fontWeight: 600 }}>Sign In</Link>
                        </p>
                    </form>
                </div>
            </div>
        </section>
        </>
    );
}
