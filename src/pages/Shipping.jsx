import React from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';

const deliveryTimes = [
    { region: 'United States', eta: 'Up to 8 days' },
    { region: 'United Kingdom & Europe', eta: 'Within 1 week' },
    { region: 'South America', eta: '~12 days' },
    { region: 'Other regions', eta: 'Varies by destination — tracking number provided at dispatch' },
];

export default function Shipping() {
    return (
        <>
            <Helmet>
                <title>Shipping & Logistics Policy | PEPMAKE</title>
                <meta name="description" content="PEPMAKE shipping policy: 3-day dispatch with packing photos, partner logistics with tracking numbers, delivery times by region (US ~8 days, UK within a week, South America ~12 days), and damage claims support." />
                <link rel="canonical" href="https://pepmake.com/shipping" />
            </Helmet>
            <section style={{ padding: '110px 16px 60px 16px', minHeight: '80vh', backgroundColor: 'var(--bg-primary)' }}>
                <div style={{ maxWidth: '900px', margin: '0 auto' }}>

                    {/* Header */}
                    <div style={{ textAlign: 'center', marginBottom: '40px' }}>
                        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent-color)', textTransform: 'uppercase', letterSpacing: '0.15em' }}>PEPMAKE LOGISTICS</span>
                        <h1 style={{ fontSize: '2rem', fontWeight: 800, marginTop: '8px', color: 'var(--text-primary)' }}>Shipping &amp; Logistics Policy</h1>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginTop: '6px', maxWidth: '680px', marginLeft: 'auto', marginRight: 'auto' }}>
                            How your order is prepared, packed, shipped and tracked — and what happens if something is damaged in transit.
                        </p>
                    </div>

                    {/* How delivery works */}
                    <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '14px' }}>How Delivery Works</h2>
                    <ol style={{ lineHeight: '1.9', color: 'var(--text-secondary)', fontSize: '0.95rem', paddingLeft: '20px', marginBottom: '32px' }}>
                        <li><strong>Order confirmed</strong> — your order is received and processing begins.</li>
                        <li><strong>Within 3 days</strong> — we prepare the goods and send you packing photos before dispatch.</li>
                        <li><strong>Hand-off to logistics</strong> — the shipment is handed to our partner logistics company, which takes over packing and carriage.</li>
                        <li><strong>Tracking number</strong> — you receive a tracking number from the logistics provider to follow your parcel end-to-end.</li>
                    </ol>

                    {/* Delivery times by region */}
                    <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '14px' }}>Delivery Times by Region</h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: '1.7', marginBottom: '18px' }}>
                        Delivery time depends on the destination country. The estimates below are typical; actual times can vary with customs clearance.
                    </p>
                    <div style={{ overflowX: 'auto', marginBottom: '32px' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.92rem' }}>
                            <thead>
                                <tr style={{ background: 'var(--bg-secondary)' }}>
                                    <th style={{ textAlign: 'left', padding: '12px 16px', borderBottom: '1px solid var(--border-color)', color: 'var(--text-primary)' }}>Region</th>
                                    <th style={{ textAlign: 'left', padding: '12px 16px', borderBottom: '1px solid var(--border-color)', color: 'var(--text-primary)' }}>Estimated Delivery</th>
                                </tr>
                            </thead>
                            <tbody>
                                {deliveryTimes.map((row, idx) => (
                                    <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                        <td style={{ padding: '12px 16px', color: 'var(--text-secondary)' }}>{row.region}</td>
                                        <td style={{ padding: '12px 16px', color: 'var(--text-secondary)' }}>{row.eta}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Packaging */}
                    <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '14px' }}>Packaging</h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.8', marginBottom: '32px' }}>
                        Packaging is handled by our partner logistics company, which selects the appropriate packing method for international carriage. Vials are sealed and protected to survive transit; the logistics provider is responsible for the packaging they apply at dispatch.
                    </p>

                    {/* Tracking */}
                    <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '14px' }}>Tracking</h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.8', marginBottom: '32px' }}>
                        Every order ships with a tracking number provided by the logistics company. You can follow your parcel from hand-off to delivery and check its status at any time.
                    </p>

                    {/* Damage & claims */}
                    <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '14px' }}>Damage &amp; Claims</h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.8', marginBottom: '32px' }}>
                        If your parcel arrives damaged, we will assist you in filing a claim with the logistics company. Contact us with your order number and photos of the damaged parcel, and we will handle the claim process on our side to get it resolved.
                    </p>

                    {/* Logistics partners */}
                    <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '14px' }}>Our Logistics Partners</h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.8', marginBottom: '8px' }}>
                        Shipments are handled through our partner logistics companies:
                    </p>
                    <ul style={{ lineHeight: '1.9', color: 'var(--text-secondary)', fontSize: '0.95rem', paddingLeft: '20px', marginBottom: '32px' }}>
                        <li><strong>Ketong International</strong> — Building 6, Ma'anshan First Industrial Zone, Shajing, Bao'an, Shenzhen, China</li>
                        <li><strong>Shanghai Qiaochi International Logistics</strong> — Building A, No. 1, 359 Yinxi Road, Jiuting, Songjiang, Shanghai, China</li>
                    </ul>

                    {/* Contact / RUO */}
                    <div style={{ padding: '24px', border: '1px dashed var(--border-color)', borderRadius: 'var(--border-radius-md)', background: 'var(--bg-secondary)', textAlign: 'center' }}>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginBottom: '12px' }}>
                            Questions about a shipment, tracking, or a claim? Contact our logistics team.
                        </p>
                        <Link to="/contact" style={{ display: 'inline-block', padding: '10px 24px', background: 'var(--accent-color)', color: '#ffffff', textDecoration: 'none', borderRadius: 'var(--border-radius-sm)', fontWeight: 700, fontSize: '0.9rem' }}>
                            Go to Contact Page &rarr;
                        </Link>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '16px' }}>
                            For laboratory research use only.
                        </p>
                    </div>

                </div>
            </section>
        </>
    );
}
