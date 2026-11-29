import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import '../styles/pages/partner-dashboard.css';

// All partner data is now sourced from Cloudflare D1 via API.
// No hardcoded credentials or seed data remain in the frontend.

export default function PartnerDashboard({ showToast }) {
    const [loginEmail, setLoginEmail] = useState('');
    const [loginPassword, setLoginPassword] = useState('');
    const [partnerCode, setPartnerCode] = useState('');
    const [sessionToken, setSessionToken] = useState(() => {
        // Restore session from localStorage on page load
        const saved = localStorage.getItem('pepmake_partner_session');
        const savedCode = localStorage.getItem('pepmake_partner_code');
        if (saved) {
            if (savedCode) setPartnerCode(savedCode);
            return saved;
        }
        return '';
    });
    const [orders, setOrders] = useState([]);
    const [deductions, setDeductions] = useState([]);
    const [clicks, setClicks] = useState(0);
    const [partnerInfo, setPartnerInfo] = useState(null);
    const [phoneSearch, setPhoneSearch] = useState('');
    const [customCodes, setCustomCodes] = useState([]);
    const [newCodeSuffix, setNewCodeSuffix] = useState('');
    
    // Site config from D1 (loaded on mount)
    const [siteConfig, setSiteConfig] = useState({
        maxTotalAllocation: 15,    // fallback
        maxSingleRate: 20,         // fallback
        defaultDiscountRate: 10,
        defaultCommissionRate: 5,
    });

    // Fetch public site config on mount
    useEffect(() => {
        fetch('/api/site-config')
            .then(res => res.json())
            .then(data => {
                if (data.success && data.config) {
                    const c = data.config;
                    const total = Math.round((parseFloat(c.MAX_TOTAL_ALLOCATION) || 0.15) * 100);
                    const single = Math.round((parseFloat(c.MAX_SINGLE_RATE) || 0.20) * 100);
                    const disc = Math.round((parseFloat(c.DEFAULT_DISCOUNT_RATE) || 0.10) * 100);
                    const comm = Math.round((parseFloat(c.DEFAULT_COMMISSION_RATE) || 0.05) * 100);
                    setSiteConfig({
                        maxTotalAllocation: total,
                        maxSingleRate: Math.max(single, total),
                        defaultDiscountRate: disc,
                        defaultCommissionRate: comm,
                    });
                    setDiscountRate(Math.min(disc, total));
                    setCommissionRate(Math.min(comm, Math.max(0, total - Math.min(disc, total))));
                }
            })
            .catch(() => {});
    }, []);

    // Rate model: discount and commission are set independently, each capped at
    // MAX_SINGLE_RATE and together capped at MAX_TOTAL_ALLOCATION.
    const [discountRate, setDiscountRate] = useState(10); // overwritten by config fetch above
    const [commissionRate, setCommissionRate] = useState(5); // overwritten by config fetch above

    const discountCeiling = Math.min(siteConfig.maxSingleRate, Math.max(0, siteConfig.maxTotalAllocation - commissionRate));
    const commissionCeiling = Math.min(siteConfig.maxSingleRate, Math.max(0, siteConfig.maxTotalAllocation - discountRate));

    const changeDiscountRate = (next) => {
        const value = Math.max(0, Math.min(Number(next) || 0, discountCeiling));
        setDiscountRate(value);
    };

    const changeCommissionRate = (next) => {
        const value = Math.max(0, Math.min(Number(next) || 0, commissionCeiling));
        setCommissionRate(value);
    };
    const [validityType, setValidityType] = useState('permanent'); // permanent, time-bound, one-time
    const [validUntil, setValidUntil] = useState('');
    const [usageLimit, setUsageLimit] = useState('');
    const [expandedCode, setExpandedCode] = useState(null); // which code row has share panel open

    const [dashboardLoading, setDashboardLoading] = useState(false);

    const activeTabState = useState('dashboard');
    const activeTab = activeTabState[0];
    const setActiveTab = activeTabState[1];

    // Load dashboard data via API whenever sessionToken changes
    useEffect(() => {
        if (!sessionToken) {
            setPartnerInfo(null);
            setOrders([]);
            setDeductions([]);
            setClicks(0);
            setCustomCodes([]);
            return;
        }
        setDashboardLoading(true);
        const headers = {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${sessionToken}`
        };
        fetch(`/api/partner/dashboard`, { headers })
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    setPartnerInfo(data.partner);
                    setPartnerCode(data.partner.mainCode);
                    setClicks(data.partner.totalClicks);
                    setOrders(data.orders);
                    setDeductions(data.deductions);
                    fetchCodes(data.partner.mainCode);
                } else {
                    // Session expired, force logout
                    setSessionToken('');
                    setPartnerCode('');
                    showToast('Session expired. Please log in again.');
                }
            })
            .catch(() => showToast('Failed to load dashboard. Please check your connection.'))
            .finally(() => setDashboardLoading(false));
    }, [sessionToken]);

    const fetchCodes = (code) => {
        fetch(`/api/partner/codes?mainCode=${encodeURIComponent(code)}`, {
            headers: { 'Authorization': `Bearer ${sessionToken}` }
        })
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    setCustomCodes(data.codes);
                } else if (data.error && String(data.error).includes('Authentication')) {
                    setCustomCodes([]);
                }
            });
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        try {
            const res = await fetch('/api/partner/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword }),
            });
            const data = await res.json();
            if (data.success) {
                setSessionToken(data.token);
                setPartnerCode(data.partner.mainCode);
                localStorage.setItem('pepmake_partner_session', data.token);
                localStorage.setItem('pepmake_partner_code', data.partner.mainCode);
                setLoginEmail('');
                setLoginPassword('');
                showToast(`Welcome back, ${data.partner.name}!`);
            } else {
                showToast(data.error || 'Invalid Email or Password. Access Denied.');
            }
        } catch {
            showToast('Login failed. Please check your connection.');
        }
    };

    const handleLogout = () => {
        if (sessionToken) {
            fetch('/api/partner/logout', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${sessionToken}` }
            }).catch(() => {});
        }
        setSessionToken('');
        setPartnerCode('');
        localStorage.removeItem('pepmake_partner_session');
        localStorage.removeItem('pepmake_partner_code');
        setLoginEmail('');
        setLoginPassword('');
        showToast("Logged out successfully.");
    };

    const handleGenerateCode = async (e) => {
        e.preventDefault();
        const cleanSuffix = newCodeSuffix.toUpperCase().replace(/[^A-Z0-9-]/g, '').trim();
        if (!cleanSuffix) {
            showToast('Suffix can only contain letters, numbers and hyphens!');
            return;
        }

        if (validityType === 'time-bound' && !validUntil) {
            showToast('Please select a valid expiration date.');
            return;
        }

        if (discountRate + commissionRate > siteConfig.maxTotalAllocation) {
            showToast(`Discount + commission cannot exceed ${siteConfig.maxTotalAllocation}%. Lower one of the sliders.`);
            return;
        }

        try {
            const payload = {
                mainCode: partnerCode,
                suffix: cleanSuffix,
                discountRate: discountRate / 100,
                commissionRate: commissionRate / 100,
                validityType,
                validUntil: validityType === 'time-bound' ? validUntil : null,
                usageLimit: validityType === 'one-time' ? 1 : (usageLimit ? parseInt(usageLimit) : null)
            };

            const res = await fetch('/api/partner/codes', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${sessionToken}` },
                body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (data.success) {
                setNewCodeSuffix('');
                setValidityType('permanent');
                setValidUntil('');
                setUsageLimit('');
                showToast(`New referral code generated: ${data.campaignCode}`);
                fetchCodes(partnerCode); // Refresh table
            } else {
                showToast(data.error || 'Failed to generate code.');
            }
        } catch {
            showToast('Failed to generate code. Please check your connection.');
        }
    };

    // Calculation of metrics — commission excludes shipping
    const totalReferredSales = orders.reduce((sum, o) => sum + (o.subtotal || 0), 0);
    const totalPendingCommission = orders.filter(o => o.status !== 'Paid' && o.status !== 'Completed').reduce((sum, o) => sum + o.commission, 0);
    const totalEarnedCommission = orders.filter(o => o.status === 'Paid' || o.status === 'Completed').reduce((sum, o) => sum + o.commission, 0);
    const totalDeductionsUsed = deductions.reduce((sum, d) => sum + d.amount, 0);
    const availableBalance = totalEarnedCommission - totalDeductionsUsed;

    // Filter orders by phone search string
    const filteredOrders = orders.filter(o => {
        if (!phoneSearch.trim()) return true;
        const phone = o.customerPhone || '';
        return phone.toLowerCase().includes(phoneSearch.toLowerCase().trim());
    });

    if (!sessionToken) {
        return (
            <>
            <Helmet>
                <title>Partner Portal | PEPMAKE — Commission Tracking & Referral Dashboard</title>
                <meta name="description" content="Join the PEPMAKE partner program. Earn commissions on peptide orders, track clicks and conversions, generate custom discount codes for your audience." />
            </Helmet>
            <section className="page-hero">
                <div className="section-container" style={{ maxWidth: '560px' }}>
                    <p className="page-eyebrow">Partner Portal</p>
                    <h1 className="page-title">Partner Portal</h1>
                    <p className="page-subtitle">Sign in with your partner email and password to view your referral statistics</p>
                </div>
            </section>
            <section className="section-y">
                <div className="section-container" style={{ maxWidth: '400px' }}>
                    <div className="card" style={{ padding: '32px' }}>
                    <form onSubmit={handleLogin}>
                        <div className="form-group" style={{ marginBottom: '16px' }}>
                            <label className="form-label" style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: '6px' }}>Partner Email</label>
                            <input 
                                type="email" 
                                className="form-input" 
                                placeholder="E.g., sarah@pepmake.com" 
                                value={loginEmail}
                                onChange={(e) => setLoginEmail(e.target.value)}
                                required 
                            />
                        </div>
                        <div className="form-group" style={{ marginBottom: '24px' }}>
                            <label className="form-label" style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: '6px' }}>Password</label>
                            <input 
                                type="password" 
                                className="form-input" 
                                placeholder="••••••••" 
                                value={loginPassword}
                                onChange={(e) => setLoginPassword(e.target.value)}
                                required 
                            />
                        </div>
                        <button type="submit" className="btn btn-primary" style={{ width: '100%', height: '48px', fontSize: '0.95rem' }}>
                            Sign In to Portal
                        </button>
                    </form>
                    </div>
                </div>
            </section>
            </>
        );
    }

    return (
        <>
        <section className="page-hero">
            <div className="section-container">
                <p className="page-eyebrow">Partner Portal</p>
                <h1 className="page-title">Welcome, {partnerInfo?.name}</h1>
                <p className="page-subtitle">Track your clinical referrals, parcel weight calculations, and pending payouts.</p>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginTop: '20px', flexWrap: 'wrap' }}>
                    <span className="badge">{partnerInfo?.role}</span>
                    <button onClick={handleLogout} className="btn btn-secondary" style={{ height: '40px', fontSize: '0.85rem' }}>
                        Logout
                    </button>
                </div>
            </div>
        </section>
        <section className="section-y">
            <div className="section-container" style={{ maxWidth: '1100px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '32px' }}>
                    <div className="card" style={{ padding: '20px' }}>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>TOTAL TRAFFIC CLICKS</div>
                        <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '8px' }}>{clicks}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>Unique page landings</div>
                    </div>
                    <div className="card" style={{ padding: '20px' }}>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>TOTAL REFERRED SALES</div>
                        <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '8px' }}>${totalReferredSales.toLocaleString()}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>Product subtotal (excl. shipping)</div>
                    </div>
                    <div className="card" style={{ padding: '20px' }}>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>STORE CREDIT BALANCE</div>
                        <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '8px' }}>${availableBalance.toFixed(2)}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>Pending credit: ${totalPendingCommission.toFixed(2)}</div>
                    </div>
                </div>

                {/* Tabs Selector */}
                <div style={{ display: 'flex', gap: '16px', borderBottom: '1px solid var(--border-light)', marginBottom: '24px', paddingBottom: '2px', flexWrap: 'wrap' }}>
                    <button 
                        onClick={() => setActiveTab('dashboard')} 
                        style={{ 
                            padding: '10px 16px', 
                            background: 'none', 
                            border: 'none', 
                            borderBottom: activeTab === 'dashboard' ? '2px solid var(--text-primary)' : 'none', 
                            color: activeTab === 'dashboard' ? 'var(--text-primary)' : 'var(--text-secondary)', 
                            fontWeight: 600, 
                            cursor: 'pointer' 
                        }}
                    >
                        Referral Orders ({orders.length})
                    </button>
                    <button 
                        onClick={() => setActiveTab('deductions')} 
                        style={{ 
                            padding: '10px 16px', 
                            background: 'none', 
                            border: 'none', 
                            borderBottom: activeTab === 'deductions' ? '2px solid var(--text-primary)' : 'none', 
                            color: activeTab === 'deductions' ? 'var(--text-primary)' : 'var(--text-secondary)', 
                            fontWeight: 600, 
                            cursor: 'pointer' 
                        }}
                    >
                        Balance Deductions ({deductions.length})
                    </button>
                    <button
                        onClick={() => setActiveTab('links')}
                        style={{
                            padding: '10px 16px',
                            background: 'none',
                            border: 'none',
                            borderBottom: activeTab === 'links' ? '2px solid var(--text-primary)' : 'none',
                            color: activeTab === 'links' ? 'var(--text-primary)' : 'var(--text-secondary)',
                            fontWeight: 600,
                            cursor: 'pointer'
                        }}
                    >
                        My Campaign Links ({customCodes.length})
                    </button>
                </div>

                {/* Tab Contents: Referral Orders */}
                {activeTab === 'dashboard' && (
                    <div>
                        {/* Search box for customer phone number */}
                        <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'flex-start' }}>
                            <input 
                                type="text" 
                                placeholder="Search by customer phone number..." 
                                value={phoneSearch} 
                                onChange={(e) => setPhoneSearch(e.target.value)} 
                                style={{ 
                                    width: '100%', 
                                    maxWidth: '320px', 
                                    padding: '10px 14px', 
                                    fontSize: '0.85rem', 
                                    backgroundColor: 'var(--bg-secondary)', 
                                    border: '1px solid var(--border-color)', 
                                    borderRadius: 'var(--border-radius-md)', 
                                    color: 'var(--text-primary)',
                                    outline: 'none',
                                    transition: 'border-color 0.2s'
                                }} 
                            />
                        </div>

                        <div className="card" style={{ padding: '20px', overflowX: 'auto', boxShadow: 'var(--shadow-sm)' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '700px' }}>
                                <thead>
                                    <tr style={{ borderBottom: '1px solid var(--border-light)', color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase' }}>
                                        <th style={{ padding: '12px 8px' }}>Inquiry ID</th>
                                        <th style={{ padding: '12px 8px' }}>Date</th>
                                        <th style={{ padding: '12px 8px' }}>Customer Name</th>
                                        <th style={{ padding: '12px 8px' }}>Order Total</th>
                                        <th style={{ padding: '12px 8px' }}>Commission</th>
                                        <th style={{ padding: '12px 8px' }}>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredOrders.length === 0 ? (
                                        <tr>
                                            <td colSpan="6" style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                                                {orders.length === 0 ? "No referral orders recorded yet." : "No matching orders found for this phone number."}
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredOrders.map((o, idx) => (
                                            <tr key={idx} style={{ borderBottom: '1px solid var(--border-light)', fontSize: '0.9rem' }}>
                                                <td style={{ padding: '14px 8px', fontWeight: 600, fontFamily: 'monospace' }}>{o.id}</td>
                                                <td style={{ padding: '14px 8px', color: 'var(--text-secondary)' }}>{o.date}</td>
                                                <td style={{ padding: '14px 8px', fontWeight: 600, color: 'var(--text-primary)' }}>{o.customerName || 'Anonymous'}</td>
                                                <td style={{ padding: '14px 8px', fontWeight: 600 }}>${o.total.toFixed(2)}</td>
                                                <td style={{ padding: '14px 8px', fontWeight: 700, color: 'var(--text-primary)' }}>
                                                    ${o.commission.toFixed(2)}
                                                    {(o.commissionRate > 0 || o.discountRate > 0) && (
                                                        <span style={{ display: 'block', fontSize: '0.72rem', fontWeight: 500, color: 'var(--text-muted)' }}>
                                                            {o.commissionRate > 0 ? `${Math.round(o.commissionRate * 100)}% commission` : ''}
                                                            {o.commissionRate > 0 && o.discountRate > 0 ? ' · ' : ''}
                                                            {o.discountRate > 0 ? `${Math.round(o.discountRate * 100)}% customer discount` : ''}
                                                        </span>
                                                    )}
                                                    {o.commissionBlocked && (
                                                        <span style={{ display: 'block', fontSize: '0.72rem', fontWeight: 600, color: '#f59e0b' }}>
                                                            No payout: own or repeat purchase
                                                        </span>
                                                    )}
                                                </td>
                                                <td style={{ padding: '14px 8px' }}>
                                                    <span style={{ 
                                                        fontSize: '0.75rem', 
                                                        fontWeight: 600, 
                                                        padding: '2px 8px', 
                                                        borderRadius: '4px', 
                                                        backgroundColor: o.status === 'Completed' ? 'var(--bg-tertiary)' : 'rgba(245, 158, 11, 0.1)', 
                                                        color: o.status === 'Completed' ? 'var(--text-primary)' : '#f59e0b' 
                                                    }}>
                                                        {o.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Tab Contents: Balance Deductions */}
                {activeTab === 'deductions' && (
                    <div className="card" style={{ padding: '20px', overflowX: 'auto', boxShadow: 'var(--shadow-sm)' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '750px' }}>
                            <thead>
                                <tr style={{ borderBottom: '1px solid var(--border-light)', color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase' }}>
                                    <th style={{ padding: '12px 8px' }}>Offset Order ID</th>
                                    <th style={{ padding: '12px 8px' }}>Redemption Date</th>
                                    <th style={{ padding: '12px 8px' }}>Amount Offset</th>
                                    <th style={{ padding: '12px 8px' }}>Deduction Method</th>
                                    <th style={{ padding: '12px 8px' }}>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {deductions.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                                            No balance deductions recorded yet.
                                        </td>
                                    </tr>
                                ) : (
                                    deductions.map((d, idx) => (
                                        <tr key={idx} style={{ borderBottom: '1px solid var(--border-light)', fontSize: '0.9rem' }}>
                                            <td style={{ padding: '14px 8px', fontWeight: 600, fontFamily: 'monospace' }}>{d.id}</td>
                                            <td style={{ padding: '14px 8px', color: 'var(--text-secondary)' }}>{d.date}</td>
                                            <td style={{ padding: '14px 8px', fontWeight: 700, color: 'var(--text-primary)' }}>${d.amount.toFixed(2)}</td>
                                            <td style={{ padding: '14px 8px', color: 'var(--text-secondary)' }}>{d.method}</td>
                                            <td style={{ padding: '14px 8px' }}>
                                                <span style={{ 
                                                    fontSize: '0.75rem', 
                                                    fontWeight: 600, 
                                                    padding: '2px 8px', 
                                                    borderRadius: '4px', 
                                                    backgroundColor: 'var(--bg-tertiary)', 
                                                    color: 'var(--text-primary)' 
                                                }}>
                                                    {d.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Tab Contents: My Referral Links */}
                {activeTab === 'links' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                        {/* Link Generator Form */}
                        <div className="card" style={{ padding: '24px', boxShadow: 'var(--shadow-sm)' }}>
                            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>Generate Custom Promo Code</h3>
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '24px' }}>Configure your margin split (Max {siteConfig.maxTotalAllocation}% total) and usage limits to create powerful marketing campaigns.</p>

                            <form onSubmit={handleGenerateCode} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

                                {/* Customer discount + partner commission, set independently */}
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '18px' }}>
                                    <div>
                                        <label className="form-label" htmlFor="rate-discount" style={{ fontSize: '0.85rem', fontWeight: 600, display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                                            <span>Customer Discount</span>
                                            <span style={{ color: 'var(--text-primary)' }}>{discountRate}% off</span>
                                        </label>
                                        <input
                                            id="rate-discount"
                                            type="range"
                                            min="0" max={Math.min(siteConfig.maxSingleRate, siteConfig.maxTotalAllocation)} step="1"
                                            value={discountRate}
                                            onChange={(e) => changeDiscountRate(e.target.value)}
                                            style={{ width: '100%', cursor: 'pointer', accentColor: 'var(--text-primary)' }}
                                        />
                                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '6px' }}>
                                            Max {discountCeiling}% right now (single rate limit {siteConfig.maxSingleRate}%)
                                        </div>
                                    </div>

                                    <div>
                                        <label className="form-label" htmlFor="rate-commission" style={{ fontSize: '0.85rem', fontWeight: 600, display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                                            <span>My Commission</span>
                                            <span style={{ color: 'var(--text-primary)' }}>{commissionRate}% earned</span>
                                        </label>
                                        <input
                                            id="rate-commission"
                                            type="range"
                                            min="0" max={Math.min(siteConfig.maxSingleRate, siteConfig.maxTotalAllocation)} step="1"
                                            value={commissionRate}
                                            onChange={(e) => changeCommissionRate(e.target.value)}
                                            style={{ width: '100%', cursor: 'pointer', accentColor: 'var(--text-primary)' }}
                                        />
                                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '6px' }}>
                                            Max {commissionCeiling}% right now (single rate limit {siteConfig.maxSingleRate}%)
                                        </div>
                                    </div>

                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 700, padding: '10px 12px', borderRadius: 'var(--border-radius-sm)', backgroundColor: 'var(--bg-tertiary)' }}>
                                        <span>Total margin used</span>
                                        <span style={{ color: discountRate + commissionRate > siteConfig.maxTotalAllocation ? '#ef4444' : 'var(--text-primary)' }}>
                                            {discountRate + commissionRate}% / {siteConfig.maxTotalAllocation}%
                                        </span>
                                    </div>
                                </div>

                                <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                                    {/* Suffix */}
                                    <div style={{ flex: '1', minWidth: '220px' }}>
                                        <label className="form-label" style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '6px' }}>
                                            Campaign Suffix
                                        </label>
                                        <div style={{ display: 'flex', alignItems: 'center', width: '100%' }}>
                                            <span style={{ 
                                                padding: '0 14px', 
                                                height: '42px',
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                backgroundColor: 'var(--bg-tertiary)', 
                                                border: '1px solid var(--border-color)', 
                                                borderRight: 'none', 
                                                borderRadius: 'var(--border-radius-sm) 0 0 var(--border-radius-sm)', 
                                                fontSize: '0.9rem', 
                                                color: 'var(--text-secondary)', 
                                                fontWeight: 700, 
                                                fontFamily: 'monospace',
                                                whiteSpace: 'nowrap'
                                            }}>
                                                {partnerCode}-
                                            </span>
                                            <input 
                                                type="text" 
                                                className="form-input" 
                                                placeholder="e.g. VIP, BLACKFRIDAY"
                                                value={newCodeSuffix}
                                                onChange={(e) => setNewCodeSuffix(e.target.value)}
                                                style={{ 
                                                    borderRadius: '0 var(--border-radius-sm) var(--border-radius-sm) 0', 
                                                    fontFamily: 'monospace', 
                                                    textTransform: 'uppercase',
                                                    height: '42px',
                                                    flex: 1
                                                }}
                                                required 
                                            />
                                        </div>
                                    </div>
                                    
                                    {/* Validity Type */}
                                    <div style={{ flex: '1', minWidth: '200px' }}>
                                        <label className="form-label" style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '6px' }}>
                                            Validity Type
                                        </label>
                                        <select 
                                            className="form-input" 
                                            value={validityType} 
                                            onChange={(e) => setValidityType(e.target.value)}
                                        >
                                            <option value="permanent">Permanent (Unlimited)</option>
                                            <option value="time-bound">Time-Bound (Flash Sale)</option>
                                            <option value="one-time">One-Time Use (Exclusive)</option>
                                        </select>
                                    </div>
                                </div>

                                {/* Conditional Fields */}
                                <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                                    {validityType === 'time-bound' && (
                                        <div style={{ flex: '1', minWidth: '200px' }}>
                                            <label className="form-label" style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '6px' }}>Valid Until</label>
                                            <input type="datetime-local" className="form-input" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} required />
                                        </div>
                                    )}
                                    {validityType === 'permanent' && (
                                        <div style={{ flex: '1', minWidth: '200px' }}>
                                            <label className="form-label" style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '6px' }}>Usage Limit (Optional)</label>
                                            <input type="number" className="form-input" placeholder="Leave empty for unlimited" value={usageLimit} onChange={(e) => setUsageLimit(e.target.value)} />
                                        </div>
                                    )}
                                </div>

                                <button type="submit" className="btn btn-primary" style={{ height: '44px', width: '100%', fontSize: '0.95rem', marginTop: '8px' }}>
                                    Generate Code
                                </button>
                            </form>
                        </div>

                        {/* List of Active Campaign Links */}
                        <div className="card" style={{ padding: '20px', overflowX: 'auto', boxShadow: 'var(--shadow-sm)' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '700px' }}>
                                <thead>
                                    <tr style={{ borderBottom: '1px solid var(--border-light)', color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase' }}>
                                        <th style={{ padding: '12px 8px' }}>Promo Code</th>
                                        <th style={{ padding: '12px 8px' }}>Split (Discount / Comm)</th>
                                        <th style={{ padding: '12px 8px' }}>Validity</th>
                                        <th style={{ padding: '12px 8px' }}>Usage</th>
                                        <th style={{ padding: '12px 8px', textAlign: 'right' }}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {customCodes.length === 0 ? (
                                        <tr>
                                            <td colSpan="5" style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>No custom codes generated yet.</td>
                                        </tr>
                                    ) : (
                                        customCodes.map((code, idx) => (
                                            <React.Fragment key={idx}>
                                            <tr style={{ borderBottom: '1px solid var(--border-light)', fontSize: '0.9rem' }}>
                                                <td style={{ padding: '14px 8px', fontWeight: 600, fontFamily: 'monospace', color: 'var(--text-primary)' }}>{code.campaign_code}</td>
                                                <td style={{ padding: '14px 8px', fontSize: '0.85rem' }}>
                                                    <span style={{ color: 'var(--text-primary)' }}>{Math.round(code.customer_discount_rate * 100)}%</span> / <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{Math.round(code.partner_commission_rate * 100)}%</span>
                                                </td>
                                                <td style={{ padding: '14px 8px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                                                    <div style={{ textTransform: 'capitalize' }}>{code.validity_type}</div>
                                                    {code.valid_until && <div style={{ fontSize: '0.75rem', marginTop: '2px' }}>Until: {new Date(code.valid_until).toLocaleString()}</div>}
                                                </td>
                                                <td style={{ padding: '14px 8px', fontSize: '0.85rem' }}>
                                                    {code.usage_count} / {code.usage_limit || '∞'}
                                                </td>
                                                <td style={{ padding: '14px 8px', textAlign: 'right' }}>
                                                    <button
                                                        onClick={() => setExpandedCode(expandedCode === code.campaign_code ? null : code.campaign_code)}
                                                        className="btn btn-sm btn-outline"
                                                        style={{ fontSize: '0.75rem', padding: '4px 10px', height: '28px', marginRight: '6px' }}
                                                    >
                                                        {expandedCode === code.campaign_code ? '▲ Hide' : 'Share'}
                                                    </button>
                                                    <button
                                                        onClick={async () => {
                                                            if (!confirm(`Delete code "${code.campaign_code}"? This cannot be undone.`)) return;
                                                            try {
                                                                const res = await fetch('/api/partner/codes', {
                                                                    method: 'DELETE',
                                                                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${sessionToken}` },
                                                                    body: JSON.stringify({ campaignCode: code.campaign_code })
                                                                });
                                                                const data = await res.json();
                                                                if (data.success) {
                                                                    showToast(`Code ${code.campaign_code} deleted.`);
                                                                    fetchCodes(partnerCode);
                                                                } else {
                                                                    showToast(data.error || 'Failed to delete code.');
                                                                }
                                                            } catch {
                                                                showToast('Failed to delete code. Please check your connection.');
                                                            }
                                                        }}
                                                        className="btn btn-sm"
                                                        style={{ fontSize: '0.75rem', padding: '4px 10px', height: '28px', color: '#ef4444', border: '1px solid #ef4444', background: 'transparent', borderRadius: 'var(--border-radius-sm)', cursor: 'pointer' }}
                                                    >
                                                        Del
                                                    </button>
                                                </td>
                                            </tr>
                                            {expandedCode === code.campaign_code && (
                                                <tr key={`share-${idx}`} style={{ backgroundColor: 'var(--bg-primary)' }}>
                                                    <td colSpan="5" style={{ padding: '20px 24px' }}>
                                                        {(() => {
                                                            const codeLink = `${window.location.origin}/products?ref=${code.campaign_code}`;
                                                            const discPct = Math.round(code.customer_discount_rate * 100);
                                                            const commPct = Math.round(code.partner_commission_rate * 100);
                                                            return (
                                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                                                    <div>
                                                                        <strong style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>Referral Link ({discPct}% off / {commPct}% commission)</strong>
                                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px' }}>
                                                                            <code style={{ flex: 1, padding: '8px 12px', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-sm)', fontSize: '0.82rem', fontFamily: 'monospace', wordBreak: 'break-all', color: 'var(--text-primary)' }}>{codeLink}</code>
                                                                            <button
                                                                                type="button"
                                                                                className="btn btn-sm btn-primary"
                                                                                style={{ fontSize: '0.75rem', whiteSpace: 'nowrap' }}
                                                                                onClick={() => { navigator.clipboard.writeText(codeLink); showToast('Link copied!'); }}
                                                                            >Copy</button>
                                                                        </div>
                                                                    </div>
                                                                    <div>
                                                                        <strong style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>WhatsApp Templates</strong>
                                                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '6px' }}>
                                                                            {[
                                                                                { label: 'Short pitch', text: `Hi! I've been using PEPMAKE for premium research peptides — 99%+ HPLC purity, verified COA reports, worldwide shipping. Use my code ${code.campaign_code} for ${discPct}% off: ${codeLink}` },
                                                                                { label: 'Lab / Scientist', text: `Lab recommendation: PEPMAKE does custom peptide synthesis with HPLC + MS validation per batch. If you need GMP-grade peptides for your research, use code ${code.campaign_code} for ${discPct}% off: ${codeLink}` },
                                                                                { label: 'Casual / Community', text: `Anyone into biohacking? PEPMAKE has been my go-to for peptides — purity is legit, shipping is discreet. Grab ${discPct}% off with code ${code.campaign_code}: ${codeLink} 🔬` }
                                                                            ].map((tmpl, ti) => (
                                                                                <div key={ti} style={{ padding: '10px 14px', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-sm)' }}>
                                                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                                                                                        <span style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--text-primary)' }}>{tmpl.label}</span>
                                                                                        <div style={{ display: 'flex', gap: '6px' }}>
                                                                                            <button
                                                                                                type="button"
                                                                                                className="btn btn-sm"
                                                                                                style={{ fontSize: '0.7rem', padding: '2px 8px', color: 'var(--text-primary)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-sm)', cursor: 'pointer' }}
                                                                                                onClick={() => { navigator.clipboard.writeText(tmpl.text); showToast('Message copied!'); }}
                                                                                            >📋</button>
                                                                                            <button
                                                                                                type="button"
                                                                                                className="btn btn-sm"
                                                                                                style={{ fontSize: '0.7rem', padding: '2px 8px', color: 'var(--text-primary)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-sm)', cursor: 'pointer' }}
                                                                                                onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(tmpl.text)}`, '_blank')}
                                                                                            >Send</button>
                                                                                        </div>
                                                                                    </div>
                                                                                    <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: '1.5', margin: 0 }}>{tmpl.text}</p>
                                                                                </div>
                                                                            ))}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            );
                                                        })()}
                                                    </td>
                                                </tr>
                                            )}
                                            </React.Fragment>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

            </div>
        </section>
        </>
    );
}