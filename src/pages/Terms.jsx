import React, { useState, useEffect } from 'react';

export default function Terms() {
    const [activeTab, setActiveTab] = useState('terms');

    useEffect(() => {
        // Parse tab from hash URL query params if any
        const getTabFromUrl = () => {
            const hash = window.location.hash;
            if (hash.includes('?')) {
                const query = hash.split('?')[1];
                const params = new URLSearchParams(query);
                const tab = params.get('tab');
                if (tab && ['terms', 'privacy', 'ruo'].includes(tab)) {
                    setActiveTab(tab);
                }
            }
        };
        getTabFromUrl();
        window.addEventListener('hashchange', getTabFromUrl);
        return () => window.removeEventListener('hashchange', getTabFromUrl);
    }, []);

    const handleTabChange = (tabName) => {
        setActiveTab(tabName);
        window.location.hash = `#/terms?tab=${tabName}`;
    };

    return (
        <section style={{ padding: '110px 16px 60px 16px', minHeight: '80vh', backgroundColor: 'var(--bg-primary)' }}>
            <div style={{ maxWidth: '900px', margin: '0 auto' }}>
                
                {/* Header Section */}
                <div style={{ textAlign: 'center', marginBottom: '40px' }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--primary-color)', textTransform: 'uppercase', letterSpacing: '0.15em' }}>PEPMAKE COMPLIANCE</span>
                    <h1 style={{ fontSize: '2rem', fontWeight: 800, marginTop: '8px', color: 'var(--text-primary)' }}>Legal & Regulatory Policies</h1>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '6px' }}>Please review our research guidelines, usage terms, and security protocols.</p>
                </div>

                {/* Tab Controls */}
                <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid var(--border-color)', marginBottom: '30px', paddingBottom: '2px', flexWrap: 'wrap' }}>
                    <button 
                        onClick={() => handleTabChange('terms')} 
                        style={{ 
                            padding: '10px 20px', 
                            background: 'none', 
                            border: 'none', 
                            borderBottom: activeTab === 'terms' ? '2px solid var(--primary-color)' : 'none', 
                            color: activeTab === 'terms' ? 'var(--text-primary)' : 'var(--text-secondary)', 
                            fontWeight: 600, 
                            cursor: 'pointer',
                            fontSize: '0.9rem'
                        }}
                    >
                        Terms of Service
                    </button>
                    <button 
                        onClick={() => handleTabChange('privacy')} 
                        style={{ 
                            padding: '10px 20px', 
                            background: 'none', 
                            border: 'none', 
                            borderBottom: activeTab === 'privacy' ? '2px solid var(--primary-color)' : 'none', 
                            color: activeTab === 'privacy' ? 'var(--text-primary)' : 'var(--text-secondary)', 
                            fontWeight: 600, 
                            cursor: 'pointer',
                            fontSize: '0.9rem'
                        }}
                    >
                        Privacy Policy
                    </button>
                    <button 
                        onClick={() => handleTabChange('ruo')} 
                        style={{ 
                            padding: '10px 20px', 
                            background: 'none', 
                            border: 'none', 
                            borderBottom: activeTab === 'ruo' ? '2px solid var(--primary-color)' : 'none', 
                            color: activeTab === 'ruo' ? 'var(--text-primary)' : 'var(--text-secondary)', 
                            fontWeight: 600, 
                            cursor: 'pointer',
                            fontSize: '0.9rem'
                        }}
                    >
                        Research Use Only (RUO)
                    </button>
                </div>

                {/* Policy Contents */}
                <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '32px', borderRadius: 'var(--border-radius-lg)', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)', lineHeight: '1.6', fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
                    
                    {activeTab === 'terms' && (
                        <div>
                            <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '16px' }}>1. Terms of Service</h2>
                            <p style={{ marginBottom: '16px' }}>Welcome to PEPMAKE. By accessing our website and ordering our laboratory reagents, you agree to comply with and be bound by the following terms and conditions of sale and usage.</p>
                            
                            <h3 style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-primary)', marginTop: '20px', marginBottom: '8px' }}>1.1 Purchasing Eligibility</h3>
                            <p style={{ marginBottom: '16px' }}>You represent and warrant that you are at least 21 years of age and possess the legal authority to buy scientific research compounds. Purchases are limited to institutions, laboratories, and qualified researchers.</p>
                            
                            <h3 style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-primary)', marginTop: '20px', marginBottom: '8px' }}>1.2 Ordering & Quotations</h3>
                            <p style={{ marginBottom: '16px' }}>All orders placed on our website represent an inquiry for wholesale allocation. Final invoices are processed manually after confirming the shipping address, destination customs risk, and clearing routes.</p>
                            
                            <h3 style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-primary)', marginTop: '20px', marginBottom: '8px' }}>1.3 Indemnification</h3>
                            <p style={{ marginBottom: '16px' }}>The buyer agrees to indemnify, defend, and hold harmless PEPMAKE, its directors, officers, employees, and affiliates from and against any and all claims, liabilities, damages, or costs arising out of the handling, storage, or misuse of the purchased chemical products.</p>
                        </div>
                    )}

                    {activeTab === 'privacy' && (
                        <div>
                            <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '16px' }}>2. Privacy Policy</h2>
                            <p style={{ marginBottom: '16px' }}>At PEPMAKE, we are committed to safeguarding the privacy and security of our scientific community. This policy outlines how we handle and protect your contact and delivery data.</p>
                            
                            <h3 style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-primary)', marginTop: '20px', marginBottom: '8px' }}>2.1 Data Collection</h3>
                            <p style={{ marginBottom: '16px' }}>We collect contact details (Name, Email, Phone) and delivery addresses solely for shipping calculations, custom declaration routing, and order verification. We do not store financial payment credentials on our servers.</p>
                            
                            <h3 style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-primary)', marginTop: '20px', marginBottom: '8px' }}>2.2 Stealth & Shipping Security</h3>
                            <p style={{ marginBottom: '16px' }}>To protect client privacy and guarantee clearing routes, all package labels are declared under neutral chemical naming conventions. We never sell, lease, or distribute shipping data to third parties.</p>
                            
                            <h3 style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-primary)', marginTop: '20px', marginBottom: '8px' }}>2.3 Cookies and Local Data</h3>
                            <p style={{ marginBottom: '16px' }}>We use local cookies and local storage (such as referral parameters and cart states) to store preferences, active theme settings, and partner referral codes to facilitate a frictionless checkout experience.</p>
                        </div>
                    )}

                    {activeTab === 'ruo' && (
                        <div>
                            <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '16px' }}>3. Research Use Only (RUO) Disclaimer</h2>
                            <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.04)', border: '1px solid rgba(239, 68, 68, 0.2)', padding: '16px', borderRadius: 'var(--border-radius-md)', marginBottom: '20px', color: '#ef4444', fontWeight: 600 }}>
                                ⚠️ IMPORTANT NOTICE: ALL PRODUCTS OFFERED ON THIS PORTAL ARE STRICTLY INTENDED FOR IN-VITRO LABORATORY RESEARCH AND DEVELOPMENT PURPOSES ONLY.
                            </div>
                            
                            <h3 style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-primary)', marginTop: '20px', marginBottom: '8px' }}>3.1 Scientific Usage Restrictions</h3>
                            <p style={{ marginBottom: '16px' }}>These compounds are not intended for human consumption, clinical diagnostic trials, therapeutic treatments, cosmetic applications, or veterinary use. Any human administration is strictly unauthorized and violates biochemical research compliance standards.</p>
                            
                            <h3 style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-primary)', marginTop: '20px', marginBottom: '8px' }}>3.2 Buyer Responsibility</h3>
                            <p style={{ marginBottom: '16px' }}>The buyer is solely responsible for confirming the regulatory status of these compounds in their jurisdiction and ensuring that their handling matches established biosafety protocols. Products will not be shipped to regions where biochemical compounds are restricted.</p>
                            
                            <h3 style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-primary)', marginTop: '20px', marginBottom: '8px' }}>3.3 Labeling Declarations</h3>
                            <p style={{ marginBottom: '16px' }}>All multi-peptide kits are manufactured and dispatched with "For Research Use Only" labeling. Any diversion of usage nullifies the seller's liability entirely.</p>
                        </div>
                    )}

                </div>

            </div>
        </section>
    );
}
