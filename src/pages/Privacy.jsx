import React from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';

export default function Privacy() {
    return (
        <>
            <Helmet>
                <title>Privacy Policy | PEPMAKE — GDPR & CCPA Compliant Data Protection</title>
                <meta name="description" content="PEPMAKE Privacy Policy: How we collect, use, store, and protect your personal data. GDPR and CCPA compliant. PBKDF2-SHA256 password hashing, TLS 1.3 encryption, D1 encryption at rest." />
                <link rel="canonical" href="https://pepmake.pages.dev/privacy" />
            </Helmet>
            <section style={{ padding: '120px 20px 80px 20px', minHeight: '80vh', backgroundColor: 'var(--bg-primary)' }}>
            <div style={{ maxWidth: '800px', margin: '0 auto' }}>
                <h1 style={{
                    fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)',
                    marginBottom: '8px', fontFamily: 'var(--font-heading)',
                }}>
                    Privacy Policy
                </h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '36px' }}>
                    Last updated: July 22, 2026 · Effective immediately
                </p>

                {/* Section */}
                <Section title="1. Information We Collect">
                    <p>
                        When you place an order or register as a partner on PEPMAKE, we collect the following
                        personal information necessary to fulfill your order and provide our services:
                    </p>
                    <ul>
                        <li><strong>Contact Information:</strong> Full name / institution name, email address, phone number.</li>
                        <li><strong>Shipping Information:</strong> Delivery address, postal code, and destination country.</li>
                        <li><strong>Order Information:</strong> Products purchased, quantities, order totals, and payment status.</li>
                        <li><strong>Partner Information:</strong> Social platform handles (if registering as a referral partner).</li>
                        <li><strong>Technical Data:</strong> IP address, browser user agent, and referral source (via Cloudflare analytics).</li>
                    </ul>
                </Section>

                <Section title="2. How We Use Your Information">
                    <p>We use your personal data strictly for the following purposes:</p>
                    <ul>
                        <li>Processing and fulfilling your orders (including customs documentation and logistics).</li>
                        <li>Sending order confirmations, payment receipts, and shipment tracking notifications via email.</li>
                        <li>Managing our partner referral program (attributing referrals and calculating commissions).</li>
                        <li>Improving website performance and security (via Cloudflare Web Analytics and D1 database auditing).</li>
                        <li>Complying with legal obligations, including tax reporting and anti-fraud measures.</li>
                    </ul>
                    <p>
                        We <strong>do not</strong> sell, rent, or share your personal data with third parties for their
                        own marketing purposes.
                    </p>
                </Section>

                <Section title="3. Legal Basis for Processing (GDPR)">
                    <p>For users in the European Economic Area (EEA), our legal basis for processing your data includes:</p>
                    <ul>
                        <li><strong>Contractual Necessity:</strong> Processing your order and delivering products you purchased.</li>
                        <li><strong>Legitimate Interest:</strong> Preventing fraud, securing our platform, and improving service quality.</li>
                        <li><strong>Consent:</strong> For optional cookies (analytics and marketing), which you may withdraw at any time.</li>
                    </ul>
                </Section>

                <Section title="4. Data Storage & Retention">
                    <ul>
                        <li>All data is stored in <strong>Cloudflare D1 (SQLite)</strong>, distributed across Cloudflare's global edge network.</li>
                        <li>Order records are retained for <strong>7 years</strong> to comply with tax and accounting regulations.</li>
                        <li>Partner referral data is retained for the duration of the partner relationship plus 2 years.</li>
                        <li>Cookie consent preferences are stored in your browser's localStorage and expire after 365 days.</li>
                        <li>You may request deletion of non-mandatory personal data by contacting us (see Section 9).</li>
                    </ul>
                </Section>

                <Section title="5. Cookies & Tracking Technologies">
                    <p>We use the following categories of cookies:</p>
                    <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '8px', fontSize: '0.88rem' }}>
                        <thead>
                            <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                                <th style={{ textAlign: 'left', padding: '10px 12px', color: 'var(--text-primary)' }}>Category</th>
                                <th style={{ textAlign: 'left', padding: '10px 12px', color: 'var(--text-primary)' }}>Purpose</th>
                                <th style={{ textAlign: 'left', padding: '10px 12px', color: 'var(--text-primary)' }}>Duration</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                                <td style={{ padding: '10px 12px', color: 'var(--text-secondary)' }}>Strictly Necessary</td>
                                <td style={{ padding: '10px 12px', color: 'var(--text-secondary)' }}>Session management, shopping cart, partner authentication</td>
                                <td style={{ padding: '10px 12px', color: 'var(--text-secondary)' }}>Session / 24h</td>
                            </tr>
                            <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                                <td style={{ padding: '10px 12px', color: 'var(--text-secondary)' }}>Analytics</td>
                                <td style={{ padding: '10px 12px', color: 'var(--text-secondary)' }}>Cloudflare Web Analytics (anonymous, no individual tracking)</td>
                                <td style={{ padding: '10px 12px', color: 'var(--text-secondary)' }}>Persistent</td>
                            </tr>
                            <tr>
                                <td style={{ padding: '10px 12px', color: 'var(--text-secondary)' }}>Referral & Marketing</td>
                                <td style={{ padding: '10px 12px', color: 'var(--text-secondary)' }}>Referral code attribution and partner click tracking</td>
                                <td style={{ padding: '10px 12px', color: 'var(--text-secondary)' }}>30 days</td>
                            </tr>
                        </tbody>
                    </table>
                    <p style={{ marginTop: '12px' }}>
                        You can manage your cookie preferences at any time by clearing your browser's localStorage
                        or using the cookie consent banner that appears at the bottom of our website.
                    </p>
                </Section>

                <Section title="6. Data Security Measures">
                    <p>We implement industry-standard security measures to protect your data:</p>
                    <ul>
                        <li>All API traffic is encrypted via HTTPS (TLS 1.3) with HSTS preload enabled.</li>
                        <li>Passwords are hashed using PBKDF2-SHA256 with 100,000 iterations and per-user salt.</li>
                        <li>Admin and partner authentication uses signed HMAC-SHA256 JWT tokens with short expiry.</li>
                        <li>Payment processing is handled by OxaPay — we never store or process credit card numbers.</li>
                        <li>Cloudflare D1 databases are encrypted at rest and in transit.</li>
                        <li>Content Security Policy (CSP) headers prevent XSS and content injection attacks.</li>
                        <li>Admin access is protected by IP rate limiting, JWT signatures, and audit logging.</li>
                    </ul>
                </Section>

                <Section title="7. Your Rights">
                    <p>Depending on your jurisdiction, you may have the following rights:</p>
                    <ul>
                        <li><strong>Access:</strong> Request a copy of your personal data we hold.</li>
                        <li><strong>Rectification:</strong> Correct inaccurate or incomplete data.</li>
                        <li><strong>Erasure:</strong> Request deletion of your data (subject to legal retention requirements).</li>
                        <li><strong>Portability:</strong> Receive your data in a structured, machine-readable format.</li>
                        <li><strong>Objection:</strong> Object to processing based on legitimate interests.</li>
                        <li><strong>Withdraw Consent:</strong> Withdraw cookie consent at any time via browser settings.</li>
                    </ul>
                    <p>
                        To exercise any of these rights, contact us at the email address below. We will respond
                        within 30 days as required by GDPR.
                    </p>
                </Section>

                <Section title="8. International Data Transfers">
                    <p>
                        PEPMAKE operates on Cloudflare's global edge network. Your data may be processed in data
                        centers located in the United States, European Union, and Asia-Pacific regions.
                        Cloudflare maintains certifications under the EU-US Data Privacy Framework (DPF),
                        UK Extension, and Swiss-US DPF for compliant cross-border data transfers.
                    </p>
                </Section>

                <Section title="9. Contact & Data Protection Officer">
                    <p>
                        For privacy-related inquiries, data access requests, or to exercise your rights, contact us:
                    </p>
                    <p style={{ lineHeight: 1.8 }}>
                        📧 <strong>Email:</strong> privacy@pepmake.com<br />
                        📧 <strong>Orders:</strong> orders@pepmake.com<br />
                        🌐 <strong>Website:</strong> https://pepmake.com
                    </p>
                    <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '8px' }}>
                        We aim to acknowledge all requests within 48 hours and resolve them within 30 calendar days.
                        If you believe your data protection rights have been violated, you have the right to lodge a
                        complaint with your local supervisory authority.
                    </p>
                </Section>

                <Section title="10. Changes to This Policy">
                    <p>
                        We may update this Privacy Policy from time to time to reflect changes in our practices,
                        legal requirements, or operational needs. We will notify registered users of material
                        changes via email. The "Last updated" date at the top of this page indicates when the
                        most recent changes took effect.
                    </p>
                </Section>

                {/* Footer */}
                <div style={{
                    marginTop: '48px', paddingTop: '24px',
                    borderTop: '1px solid var(--border-color)',
                    textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.82rem',
                }}>
                    <p>
                        PEPMAKE Research Compounds & Analytical Chemistry Labs<br />
                        © {new Date().getFullYear()} PEPMAKE. All rights reserved.
                    </p>
                    <div style={{ display: 'flex', gap: '20px', justifyContent: 'center', marginTop: '8px' }}>
                        <Link to="/privacy" style={{ color: 'var(--accent-color)', fontWeight: 600 }}>Privacy Policy</Link>
                        <Link to="/terms" style={{ color: 'var(--accent-color)', fontWeight: 600 }}>Terms of Service</Link>
                        <Link to="/contact" style={{ color: 'var(--accent-color)', fontWeight: 600 }}>Contact Us</Link>
                    </div>
                </div>
            </div>
        </section>
        </>
    );
}

/**
 * Reusable privacy policy section component.
 */
function Section({ title, children }) {
    return (
        <div style={{ marginBottom: '32px' }}>
            <h2 style={{
                fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)',
                marginBottom: '12px', paddingBottom: '8px',
                borderBottom: '1px solid var(--border-color)',
            }}>
                {title}
            </h2>
            <div style={{ color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: '0.9rem' }}>
                {children}
            </div>
        </div>
    );
}
