import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import '../styles/pages/affiliate.css';

// All partner data is now sourced from Cloudflare D1 via API.
// No hardcoded credentials or seed data remain in the frontend.

export default function Affiliate({ showToast }) {
    const [loginEmail, setLoginEmail] = useState('');
    const [loginPassword, setLoginPassword] = useState('');
    const [partnerCode, setPartnerCode] = useState(() => {
        return localStorage.getItem('pepmake_partner_logged') || '';
    });
    const [orders, setOrders] = useState([]);
    const [deductions, setDeductions] = useState([]);
    const [clicks, setClicks] = useState(0);
    const [partnerInfo, setPartnerInfo] = useState(null);
    const [phoneSearch, setPhoneSearch] = useState('');
    const [customCodes, setCustomCodes] = useState([]);
    const [newCodeSuffix, setNewCodeSuffix] = useState('');
    
    // New states for Custom Ratio model
    const [discountRate, setDiscountRate] = useState(10); // 0-20 (integer percent)
    const commissionRate = 20 - discountRate;
    const [validityType, setValidityType] = useState('permanent'); // permanent, time-bound, one-time
    const [validUntil, setValidUntil] = useState('');
    const [usageLimit, setUsageLimit] = useState('');

    const [dashboardLoading, setDashboardLoading] = useState(false);

    const activeTabState = useState('dashboard');
    const activeTab = activeTabState[0];
    const setActiveTab = activeTabState[1];

    // Load dashboard data from D1 via API whenever partnerCode changes
    useEffect(() => {
        if (!partnerCode) {
            setPartnerInfo(null);
            setOrders([]);
            setDeductions([]);
            setClicks(0);
            setCustomCodes([]);
            return;
        }
        setDashboardLoading(true);
        const token = localStorage.getItem('pepmake_partner_token');
        const headers = { 'Content-Type': 'application/json' };
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }
        fetch(`/api/partner/dashboard?code=${encodeURIComponent(partnerCode)}`, { headers })
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    setPartnerInfo(data.partner);
                    setClicks(data.partner.totalClicks);
                    setOrders(data.orders);
                    setDeductions(data.deductions);
                    // customCodes now uses the API /api/partner/codes endpoint instead, but we can clear it here.
                    fetchCodes(data.partner.mainCode);
                } else {
                    // Token expired or partner removed, force logout
                    localStorage.removeItem('pepmake_partner_logged');
                    setPartnerCode('');
                    showToast('Session expired. Please log in again.');
                }
            })
            .catch(() => showToast('Failed to load dashboard. Please check your connection.'))
            .finally(() => setDashboardLoading(false));
    }, [partnerCode]);

    const fetchCodes = (code) => {
        fetch(`/api/partner/codes?mainCode=${encodeURIComponent(code)}`)
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    setCustomCodes(data.codes);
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
                // Store JWT token (new) and mainCode (backward compat)
                if (data.token) {
                    localStorage.setItem('pepmake_partner_token', data.token);
                }
                localStorage.setItem('pepmake_partner_logged', data.partner.mainCode);
                setPartnerCode(data.partner.mainCode);
                showToast(`Welcome back, ${data.partner.name}!`);
            } else {
                showToast(data.error || 'Invalid Email or Password. Access Denied.');
            }
        } catch {
            showToast('Login failed. Please check your connection.');
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('pepmake_partner_logged');
        localStorage.removeItem('pepmake_partner_token');
        setPartnerCode('');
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
                headers: { 'Content-Type': 'application/json' },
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

    const copyReferralLink = (codeToCopy = partnerCode) => {
        const link = `${window.location.origin}${window.location.pathname}#/checkout?ref=${codeToCopy}`;
        navigator.clipboard.writeText(link);
        showToast(`Referral link for ${codeToCopy} copied to clipboard!`);
    };

    // Calculation of metrics
    const totalWeightReferred = orders.reduce((sum, o) => sum + o.weight, 0);
    const totalReferredSales = orders.reduce((sum, o) => sum + o.total, 0);
    const totalPendingCommission = orders.filter(o => o.status === 'Payment Pending').reduce((sum, o) => sum + o.commission, 0);
    const totalEarnedCommission = orders.filter(o => o.status === 'Completed').reduce((sum, o) => sum + o.commission, 0);
    const totalDeductionsUsed = deductions.reduce((sum, d) => sum + d.amount, 0);
    const availableBalance = totalEarnedCommission - totalDeductionsUsed;

    // Filter orders by phone search string
    const filteredOrders = orders.filter(o => {
        if (!phoneSearch.trim()) return true;
        const phone = o.customerPhone || '';
        return phone.toLowerCase().includes(phoneSearch.toLowerCase().trim());
    });

    if (!partnerCode) {
        return (
            <>
            <Helmet>
                <title>Partner Portal | PEPMAKE — Affiliate Program & Commission Tracking</title>
                <meta name="description" content="Join the PEPMAKE partner program. Earn commissions on peptide orders, track clicks and conversions, generate custom discount codes for your audience." />
                <link rel="canonical" href="https://pepmake.pages.dev/affiliate" />
            </Helmet>
            <section style={{ padding: '120px 16px 80px 16px', minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ maxWidth: '400px', width: '100%', padding: '32px', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-lg)', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-md)' }}>
                    <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                        <span style={{ fontSize: '3rem' }}>🔑</span>
                        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: '12px', color: 'var(--text-primary)' }}>Partner Portal</h2>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '6px' }}>Enter your credential code to view your referral statistics</p>
                    </div>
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
            </section>
            </>
        );
    }

    return (
        <section style={{ padding: '110px 16px 40px 16px', minHeight: '80vh' }}>
            <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
                
                {/* Dashboard Header Banner */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '32px', backgroundColor: 'var(--bg-secondary)', padding: '24px', borderRadius: 'var(--border-radius-lg)', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>Welcome, {partnerInfo?.name}</h2>
                            <span style={{ fontSize: '0.75rem', fontWeight: 600, backgroundColor: 'rgba(16, 185, 129, 0.1)', color: '#10b981', padding: '2px 8px', borderRadius: '12px' }}>
                                {partnerInfo?.role}
                            </span>
                        </div>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>Track your clinical referrals, parcel weight calculations, and pending payouts.</p>
                    </div>
                    <div style={{ display: 'flex', gap: '12px' }}>
                        <button onClick={handleLogout} className="btn btn-secondary" style={{ height: '40px', fontSize: '0.85rem' }}>
                            Logout
                        </button>
                    </div>
                </div>

                {/* Grid Overview Cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '32px' }}>
                    <div style={{ padding: '20px', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>TOTAL TRAFFIC CLICKS</div>
                        <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '8px' }}>{clicks}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>Unique page landings</div>
                    </div>
                    <div style={{ padding: '20px', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>REFERRED WEIGHT</div>
                        <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#10b981', marginTop: '8px' }}>{totalWeightReferred.toFixed(2)} kg</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>Total parcel volume</div>
                    </div>
                    <div style={{ padding: '20px', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>TOTAL REFERRED SALES</div>
                        <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '8px' }}>${totalReferredSales.toLocaleString()}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>Referred cart value</div>
                    </div>
                    <div style={{ padding: '20px', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>STORE CREDIT BALANCE</div>
                        <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#10b981', marginTop: '8px' }}>${availableBalance.toFixed(2)}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>Pending credit: ${totalPendingCommission.toFixed(2)}</div>
                    </div>
                </div>

                {/* Tabs Selector */}
                <div style={{ display: 'flex', gap: '16px', borderBottom: '1px solid var(--border-color)', marginBottom: '24px', paddingBottom: '2px', flexWrap: 'wrap' }}>
                    <button 
                        onClick={() => setActiveTab('dashboard')} 
                        style={{ 
                            padding: '10px 16px', 
                            background: 'none', 
                            border: 'none', 
                            borderBottom: activeTab === 'dashboard' ? '2px solid var(--primary-color)' : 'none', 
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
                            borderBottom: activeTab === 'deductions' ? '2px solid var(--primary-color)' : 'none', 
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
                            borderBottom: activeTab === 'links' ? '2px solid var(--primary-color)' : 'none',
                            color: activeTab === 'links' ? 'var(--text-primary)' : 'var(--text-secondary)',
                            fontWeight: 600,
                            cursor: 'pointer'
                        }}
                    >
                        My Campaign Links ({customCodes.length})
                    </button>
                    <button
                        onClick={() => setActiveTab('materials')}
                        style={{
                            padding: '10px 16px',
                            background: 'none',
                            border: 'none',
                            borderBottom: activeTab === 'materials' ? '2px solid var(--primary-color)' : 'none',
                            color: activeTab === 'materials' ? 'var(--text-primary)' : 'var(--text-secondary)',
                            fontWeight: 600,
                            cursor: 'pointer'
                        }}
                    >
                        📢 Promo Materials
                    </button>
                </div>

                {/* Tab Contents: Referral Orders */}
                {activeTab === 'dashboard' && (
                    <div>
                        {/* Search box for customer phone number */}
                        <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'flex-start' }}>
                            <input 
                                type="text" 
                                placeholder="🔍 Search by customer phone number..." 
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

                        <div style={{ backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)', padding: '20px', overflowX: 'auto', boxShadow: 'var(--shadow-sm)' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '700px' }}>
                                <thead>
                                    <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase' }}>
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
                                            <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)', fontSize: '0.9rem' }}>
                                                <td style={{ padding: '14px 8px', fontWeight: 600, fontFamily: 'monospace' }}>{o.id}</td>
                                                <td style={{ padding: '14px 8px', color: 'var(--text-secondary)' }}>{o.date}</td>
                                                <td style={{ padding: '14px 8px', fontWeight: 600, color: 'var(--text-primary)' }}>{o.customerName || 'Anonymous'}</td>
                                                <td style={{ padding: '14px 8px', fontWeight: 600 }}>${o.total.toFixed(2)}</td>
                                                <td style={{ padding: '14px 8px', fontWeight: 700, color: '#10b981' }}>${o.commission.toFixed(2)}</td>
                                                <td style={{ padding: '14px 8px' }}>
                                                    <span style={{ 
                                                        fontSize: '0.75rem', 
                                                        fontWeight: 600, 
                                                        padding: '2px 8px', 
                                                        borderRadius: '4px', 
                                                        backgroundColor: o.status === 'Completed' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)', 
                                                        color: o.status === 'Completed' ? '#10b981' : '#f59e0b' 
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
                    <div style={{ backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)', padding: '20px', overflowX: 'auto', boxShadow: 'var(--shadow-sm)' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '750px' }}>
                            <thead>
                                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase' }}>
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
                                        <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)', fontSize: '0.9rem' }}>
                                            <td style={{ padding: '14px 8px', fontWeight: 600, fontFamily: 'monospace' }}>{d.id}</td>
                                            <td style={{ padding: '14px 8px', color: 'var(--text-secondary)' }}>{d.date}</td>
                                            <td style={{ padding: '14px 8px', fontWeight: 700, color: '#10b981' }}>${d.amount.toFixed(2)}</td>
                                            <td style={{ padding: '14px 8px', color: 'var(--text-secondary)' }}>{d.method}</td>
                                            <td style={{ padding: '14px 8px' }}>
                                                <span style={{ 
                                                    fontSize: '0.75rem', 
                                                    fontWeight: 600, 
                                                    padding: '2px 8px', 
                                                    borderRadius: '4px', 
                                                    backgroundColor: 'rgba(16, 185, 129, 0.1)', 
                                                    color: '#10b981' 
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
                        <div style={{ backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)', padding: '24px', boxShadow: 'var(--shadow-sm)' }}>
                            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>Generate Custom Promo Code</h3>
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '24px' }}>Configure your margin split (Max 20% total) and usage limits to create powerful marketing campaigns.</p>
                            
                            <form onSubmit={handleGenerateCode} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                                
                                {/* 20% Slider */}
                                <div>
                                    <label className="form-label" style={{ fontSize: '0.85rem', fontWeight: 600, display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                                        <span>Margin Allocation (Total 20%)</span>
                                        <span style={{ color: 'var(--text-secondary)' }}>{discountRate}% Discount / {commissionRate}% Commission</span>
                                    </label>
                                    <input 
                                        type="range" 
                                        min="0" max="20" step="1" 
                                        value={discountRate} 
                                        onChange={(e) => setDiscountRate(parseInt(e.target.value))}
                                        style={{ width: '100%', cursor: 'pointer', accentColor: '#10b981' }} 
                                    />
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '8px', fontWeight: 600 }}>
                                        <span>Customer gets {discountRate}% Off</span>
                                        <span>You earn {commissionRate}% Comm</span>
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
                        <div style={{ backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)', padding: '20px', overflowX: 'auto', boxShadow: 'var(--shadow-sm)' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '700px' }}>
                                <thead>
                                    <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase' }}>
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
                                            <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)', fontSize: '0.9rem' }}>
                                                <td style={{ padding: '14px 8px', fontWeight: 600, fontFamily: 'monospace', color: '#10b981' }}>{code.campaign_code}</td>
                                                <td style={{ padding: '14px 8px', fontSize: '0.85rem' }}>
                                                    <span style={{ color: 'var(--text-primary)' }}>{Math.round(code.customer_discount_rate * 100)}%</span> / <span style={{ color: '#f59e0b', fontWeight: 600 }}>{Math.round(code.partner_commission_rate * 100)}%</span>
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
                                                        onClick={() => copyReferralLink(code.campaign_code)} 
                                                        className="btn btn-sm btn-outline" 
                                                        style={{ fontSize: '0.75rem', padding: '4px 10px', height: '28px' }}
                                                    >
                                                        Copy Link
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Tab Contents: Promo Materials */}
                {activeTab === 'materials' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                        <div style={{ backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)', padding: '24px', boxShadow: 'var(--shadow-sm)' }}>
                            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
                                📢 Share Your Referral Link
                            </h3>
                            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                                Copy your checkout referral link. When customers use it, they get a discount and you earn commission.
                            </p>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                                <code style={{ flex: 1, minWidth: '250px', padding: '10px 14px', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-sm)', fontSize: '0.85rem', fontFamily: 'monospace', wordBreak: 'break-all', color: '#10b981' }}>
                                    {window.location.origin}/#/checkout?ref={partnerCode}
                                </code>
                                <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    onClick={() => copyReferralLink(partnerCode)}
                                >
                                    📋 Copy
                                </button>
                            </div>
                        </div>

                        {/* WhatsApp Message Templates */}
                        <div style={{ backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)', padding: '24px', boxShadow: 'var(--shadow-sm)' }}>
                            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
                                💬 WhatsApp Message Templates
                            </h3>
                            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                                Pre-written messages optimized for conversion. Click to copy and paste into your chats.
                            </p>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                {[
                                    {
                                        label: 'Short pitch',
                                        text: `Hi! I've been using PEPMAKE for premium research peptides — 99%+ HPLC purity, verified COA reports, worldwide shipping. Use my code ${partnerCode} for a discount: ${window.location.origin}/#/checkout?ref=${partnerCode}`
                                    },
                                    {
                                        label: 'Scientist / Lab',
                                        text: `Lab recommendation: PEPMAKE does custom peptide synthesis with HPLC + MS validation per batch. If you need GMP-grade peptides for your research, use code ${partnerCode} for ${Math.round((partnerInfo?.commissionRate || 0.10) * 100)}% off: ${window.location.origin}/#/checkout?ref=${partnerCode}`
                                    },
                                    {
                                        label: 'Casual / Community',
                                        text: `Anyone into biohacking? PEPMAKE has been my go-to for peptides — purity is legit, shipping is discreet. Grab a discount with my code ${partnerCode}: ${window.location.origin}/#/checkout?ref=${partnerCode} 🔬`
                                    }
                                ].map((tmpl, idx) => (
                                    <div key={idx} style={{ padding: '16px', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-sm)' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                            <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-primary)' }}>{tmpl.label}</span>
                                            <button
                                                type="button"
                                                className="btn btn-sm btn-outline"
                                                style={{ fontSize: '0.72rem', padding: '4px 10px' }}
                                                onClick={() => {
                                                    const waLink = `https://wa.me/?text=${encodeURIComponent(tmpl.text)}`;
                                                    window.open(waLink, '_blank');
                                                }}
                                            >
                                                💬 Send
                                            </button>
                                        </div>
                                        <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: '1.6', margin: 0 }}>
                                            {tmpl.text}
                                        </p>
                                        <button
                                            type="button"
                                            className="btn btn-sm"
                                            style={{ marginTop: '8px', fontSize: '0.72rem', color: 'var(--accent-color)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                                            onClick={() => {
                                                navigator.clipboard.writeText(tmpl.text);
                                                showToast('Message copied to clipboard!');
                                            }}
                                        >
                                            📋 Copy message text
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Product Referral Links */}
                        <div style={{ backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)', padding: '24px', boxShadow: 'var(--shadow-sm)' }}>
                            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
                                🛍️ Product Referral Links
                            </h3>
                            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                                Share the full product catalog with your code attached. Customers browsing from your link will see your code pre-filled at checkout.
                            </p>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                                <code style={{ flex: 1, minWidth: '250px', padding: '10px 14px', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-sm)', fontSize: '0.85rem', fontFamily: 'monospace', wordBreak: 'break-all', color: '#0ea5e9' }}>
                                    {window.location.origin}/#/products?ref={partnerCode}
                                </code>
                                <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    onClick={() => {
                                        const url = `${window.location.origin}/#/products?ref=${partnerCode}`;
                                        navigator.clipboard.writeText(url);
                                        showToast('Product catalog link copied!');
                                    }}
                                >
                                    📋 Copy
                                </button>
                            </div>
                            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '12px' }}>
                                💡 Tip: Paste this link on Reddit, forums, or your bio. The ref code persists in the users browser and auto-applies at checkout.
                            </p>
                        </div>
                    </div>
                )}

            </div>
        </section>
    );
}
