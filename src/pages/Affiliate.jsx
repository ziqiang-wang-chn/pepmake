import React, { useState, useEffect } from 'react';

// Hardcoded base seed stats and orders for the three referrers
const referrerSeedData = {
    'SARAH20': {
        name: 'Sarah Jenkins',
        role: 'Direct Partner',
        clicks: 142,
        baseOrders: [
            { id: 'PM-892104', date: '2026-07-18', weight: 0.72, total: 11400, commission: 1140.00, status: 'Completed', customerName: 'Dr. Alan Turing', customerPhone: '+15550101' },
            { id: 'PM-821092', date: '2026-07-19', weight: 0.36, total: 4200, commission: 420.00, status: 'Completed', customerName: 'Prof. Richard Feynman', customerPhone: '+15550102' },
            { id: 'PM-798102', date: '2026-07-20', weight: 1.20, total: 21500, commission: 2150.00, status: 'Payment Pending', customerName: 'Dr. Rosalind Franklin', customerPhone: '+15550103' }
        ],
        deductions: [
            { id: 'PM-DED-1029', date: '2026-07-01', amount: 500.00, method: 'Commission Offset', status: 'Applied' },
            { id: 'PM-DED-0892', date: '2026-06-01', amount: 350.00, method: 'Commission Offset', status: 'Applied' }
        ]
    },
    'CARLOS15': {
        name: 'Carlos Mendez',
        role: 'Senior Agent',
        clicks: 98,
        baseOrders: [
            { id: 'PM-841209', date: '2026-07-15', weight: 0.48, total: 6800, commission: 680.00, status: 'Completed', customerName: 'Dr. Albert Einstein', customerPhone: '+15550201' },
            { id: 'PM-811902', date: '2026-07-17', weight: 0.96, total: 14500, commission: 1450.00, status: 'Completed', customerName: 'Dr. Marie Curie', customerPhone: '+15550202' }
        ],
        deductions: [
            { id: 'PM-DED-0918', date: '2026-07-05', amount: 200.00, method: 'Commission Offset', status: 'Applied' }
        ]
    },
    'OLIVER10': {
        name: 'Oliver Hansen',
        role: 'Clinical Partner',
        clicks: 185,
        baseOrders: [
            { id: 'PM-876291', date: '2026-07-10', weight: 1.44, total: 28900, commission: 2890.00, status: 'Completed', customerName: 'Dr. Gregor Mendel', customerPhone: '+15550301' },
            { id: 'PM-832104', date: '2026-07-12', weight: 0.60, total: 9500, commission: 950.00, status: 'Completed', customerName: 'Dr. Louis Pasteur', customerPhone: '+15550302' },
            { id: 'PM-810982', date: '2026-07-16', weight: 0.84, total: 12800, commission: 1280.00, status: 'Completed', customerName: 'Dr. Alexander Fleming', customerPhone: '+15550303' }
        ],
        deductions: [
            { id: 'PM-DED-0982', date: '2026-07-01', amount: 420.00, method: 'Commission Offset', status: 'Applied' },
            { id: 'PM-DED-0811', date: '2026-06-01', amount: 380.00, method: 'Commission Offset', status: 'Applied' }
        ]
    }
};

// Affiliate Credential Database (Username and Password logins)
const partnerCredentials = {
    'sarah@pepmake.com': { password: 'sarah123', partnerCode: 'SARAH20' },
    'carlos@pepmake.com': { password: 'carlos123', partnerCode: 'CARLOS15' },
    'oliver@pepmake.com': { password: 'oliver123', partnerCode: 'OLIVER10' }
};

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

    const activeTabState = useState('dashboard');
    const activeTab = activeTabState[0];
    const setActiveTab = activeTabState[1];

    useEffect(() => {
        if (partnerCode && referrerSeedData[partnerCode]) {
            const data = referrerSeedData[partnerCode];
            setPartnerInfo(data);
            setClicks(data.clicks);
            
            // Fetch any real orders created in Checkout during this session
            const storedOrdersRaw = localStorage.getItem(`pepmake_affiliate_orders_${partnerCode}`);
            const storedOrders = storedOrdersRaw ? JSON.parse(storedOrdersRaw) : [];
            
            // Merge seed orders and actual user-submitted orders
            const mergedOrders = [...storedOrders, ...data.baseOrders];
            setOrders(mergedOrders);

            // Fetch any real deductions created in Checkout during this session
            const storedDeductionsRaw = localStorage.getItem(`pepmake_affiliate_deductions_${partnerCode}`);
            const storedDeductions = storedDeductionsRaw ? JSON.parse(storedDeductionsRaw) : [];
            const mergedDeductions = [...storedDeductions, ...data.deductions];
            setDeductions(mergedDeductions);

            // Load generated referral codes list (default is their main partner code)
            const storedCodesRaw = localStorage.getItem(`pepmake_partner_codes_${partnerCode}`);
            const storedCodes = storedCodesRaw ? JSON.parse(storedCodesRaw) : [partnerCode];
            setCustomCodes(storedCodes);
        } else {
            setPartnerInfo(null);
            setOrders([]);
            setDeductions([]);
            setClicks(0);
            setCustomCodes([]);
        }
    }, [partnerCode]);

    const handleLogin = (e) => {
        e.preventDefault();
        const email = loginEmail.toLowerCase().trim();
        const creds = partnerCredentials[email];
        if (creds && creds.password === loginPassword) {
            localStorage.setItem('pepmake_partner_logged', creds.partnerCode);
            setPartnerCode(creds.partnerCode);
            showToast(`Welcome back, ${referrerSeedData[creds.partnerCode].name}!`);
        } else {
            showToast("Invalid Email or Password. Access Denied.");
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('pepmake_partner_logged');
        setPartnerCode('');
        setLoginEmail('');
        setLoginPassword('');
        showToast("Logged out successfully.");
    };

    const handleGenerateCode = (e) => {
        e.preventDefault();
        const cleanSuffix = newCodeSuffix.toUpperCase().replace(/[^A-Z0-9]/g, '').trim();
        if (!cleanSuffix) {
            showToast("Suffix can only contain letters and numbers!");
            return;
        }
        const generatedCode = `${partnerCode}-${cleanSuffix}`;
        if (customCodes.includes(generatedCode)) {
            showToast("This referral code already exists!");
            return;
        }
        const updatedCodes = [...customCodes, generatedCode];
        setCustomCodes(updatedCodes);
        localStorage.setItem(`pepmake_partner_codes_${partnerCode}`, JSON.stringify(updatedCodes));
        setNewCodeSuffix('');
        showToast(`Referral code ${generatedCode} generated!`);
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
                        <button onClick={copyReferralLink} className="btn btn-outline" style={{ height: '40px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            🔗 Copy Referral Link
                        </button>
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
                            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>Generate New Referral Code</h3>
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>Create custom codes for different tracking channels (e.g. Reddit, TikTok, Forums).</p>
                            
                            <form onSubmit={handleGenerateCode} style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                                <div style={{ flex: '1', minWidth: '220px' }}>
                                    <label className="form-label" style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '6px' }}>
                                        Campaign Suffix (Letters and numbers only)
                                    </label>
                                    <div style={{ display: 'flex', alignItems: 'center' }}>
                                        <span style={{ padding: '10px 14px', backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', borderRight: 'none', borderRadius: 'var(--border-radius-sm) 0 0 var(--border-radius-sm)', fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 600, fontFamily: 'monospace' }}>
                                            {partnerCode}-
                                        </span>
                                        <input 
                                            type="text" 
                                            className="form-input" 
                                            placeholder="E.g., REDDIT, TIKTOK"
                                            value={newCodeSuffix}
                                            onChange={(e) => setNewCodeSuffix(e.target.value)}
                                            style={{ 
                                                borderRadius: '0 var(--border-radius-sm) var(--border-radius-sm) 0',
                                                fontFamily: 'monospace',
                                                textTransform: 'uppercase'
                                            }}
                                            required 
                                        />
                                    </div>
                                </div>
                                <button type="submit" className="btn btn-primary" style={{ height: '44px', padding: '0 24px', fontSize: '0.9rem' }}>
                                    Generate Campaign Code
                                </button>
                            </form>
                        </div>

                        {/* List of Active Campaign Links */}
                        <div style={{ backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)', padding: '20px', overflowX: 'auto', boxShadow: 'var(--shadow-sm)' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '700px' }}>
                                <thead>
                                    <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase' }}>
                                        <th style={{ padding: '12px 8px' }}>Referral Code</th>
                                        <th style={{ padding: '12px 8px' }}>Tracking Link</th>
                                        <th style={{ padding: '12px 8px', textAlign: 'right' }}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {customCodes.map((code, idx) => (
                                        <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)', fontSize: '0.9rem' }}>
                                            <td style={{ padding: '14px 8px', fontWeight: 600, fontFamily: 'monospace', color: '#10b981' }}>{code}</td>
                                            <td style={{ padding: '14px 8px', fontFamily: 'monospace', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                                                {`${window.location.origin}${window.location.pathname}#/checkout?ref=${code}`}
                                            </td>
                                            <td style={{ padding: '14px 8px', textAlign: 'right' }}>
                                                <button 
                                                    onClick={() => copyReferralLink(code)} 
                                                    className="btn btn-sm btn-outline" 
                                                    style={{ fontSize: '0.75rem', padding: '4px 10px', height: '28px' }}
                                                >
                                                    Copy Link
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

            </div>
        </section>
    );
}
