import React, { useState, useRef, useEffect } from 'react';
import { Link, useSearchParams, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useI18n } from '../i18n';
import { CONTACT_CONFIG, MESSENGER_USERNAME, getRandomWhatsAppNumber } from '../config/contactConfig';
import '../styles/pages/checkout.css';

// List of supported countries with shipping risk zones
const countriesList = [
    { code: 'US', name: 'United States', zone: 'standard' },
    { code: 'CA', name: 'Canada', zone: 'standard' },
    { code: 'GB', name: 'United Kingdom', zone: 'standard' },
    { code: 'AU', name: 'Australia', zone: 'high-risk' },
    { code: 'DE', name: 'Germany', zone: 'high-risk' },
    { code: 'SE', name: 'Sweden', zone: 'high-risk' },
    { code: 'NO', name: 'Norway', zone: 'high-risk' },
    { code: 'NZ', name: 'New Zealand', zone: 'high-risk' },
    { code: 'FR', name: 'France', zone: 'standard' },
    { code: 'IT', name: 'Italy', zone: 'standard' },
    { code: 'ES', name: 'Spain', zone: 'standard' },
    { code: 'NL', name: 'Netherlands', zone: 'standard' },
    { code: 'CH', name: 'Switzerland', zone: 'standard' },
    { code: 'JP', name: 'Japan', zone: 'standard' },
    { code: 'KR', name: 'South Korea', zone: 'standard' },
    { code: 'FI', name: 'Finland', zone: 'high-risk' },
    { code: 'DK', name: 'Denmark', zone: 'high-risk' },
    { code: 'IE', name: 'Ireland', zone: 'standard' },
    { code: 'PL', name: 'Poland', zone: 'standard' },
    { code: 'BE', name: 'Belgium', zone: 'standard' },
    { code: 'SG', name: 'Singapore', zone: 'standard' },
    { code: 'MY', name: 'Malaysia', zone: 'other' },
    { code: 'TH', name: 'Thailand', zone: 'other' },
    { code: 'VN', name: 'Vietnam', zone: 'other' },
    { code: 'IL', name: 'Israel', zone: 'other' },
    { code: 'BR', name: 'Brazil', zone: 'high-risk' },
    { code: 'MX', name: 'Mexico', zone: 'other' },
    { code: 'ZA', name: 'South Africa', zone: 'other' },
    { code: 'OTHER', name: 'Other / International (Stealth Clearance)', zone: 'other' }
];

// Removed static validReferrers and verifyReferrerCode
// Promo validation is now handled dynamically via backend API

// Helper to generate CAT No
const getCatNo = (item) => {
    const abbr = item.abbreviation || 'PEPM';
    if (/\d+$/.test(abbr)) {
        return abbr;
    }
    const specStr = item.spec || '';
    const match = specStr.match(/(\d+(\.\d+)?)/);
    const num = match ? match[1] : '';
    return `${abbr}${num}`;
};

// Helper to determine product unit weight
const getUnitWeight = (item) => {
    const cat = getCatNo(item);
    if (cat === 'BA3') return 0.15;
    if (cat === 'BA10') return 0.26;
    return 0.12; // Standard peptide kit (0.12 kg) / "粉"
};

// Cart merge helper: dedupe by id+spec, keep higher qty
function mergeCartItems(local, remote) {
    const map = new Map();
    for (const item of [...local, ...remote]) {
        const key = `${item.id}|${item.spec}`;
        const existing = map.get(key);
        map.set(key, existing ? { ...item, qty: Math.max(existing.qty, item.qty) } : item);
    }
    return Array.from(map.values());
}

// Official brand icons (inline SVG glyphs filled with brand color).
function WhatsAppIcon({ size = 26 }) {
    return (
        <svg viewBox="0 0 448 512" width={size} height={size} aria-hidden="true" style={{ flex: '0 0 auto' }}>
            <path fill="#25D366" d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z"/>
        </svg>
    );
}
function MessengerIcon({ size = 26 }) {
    return (
        <svg viewBox="0 0 512 512" width={size} height={size} aria-hidden="true" style={{ flex: '0 0 auto' }}>
            <path fill="#0084FF" d="M256 0C114.6 0 0 100.3 0 224c0 67.7 33.7 127.7 86.4 166.5-2.3 16.4-9.9 41.4-35.4 53.9-1.8 1-2.7 3.1-2.3 5.3.4 2.3 2.1 4.2 4.4 4.8 38.9 10 78.9 6.2 105.1-5.3 22.4 9.4 57.1 14.9 97.8 14.9 141.4 0 256-100.3 256-224S397.4 0 256 0zm-50 297.5l-129.5-91.1c-10.5-8.4-6.4-25.1 6.6-27.1l111.4-18.9c5-1 9.5-3.7 13-7.6l78.2-79.7c9.2-10.5 26.2-2.2 25.6 8.8l-9 116.2c-.4 5.5 1.5 10.9 5.2 14.9l89.7 91.1c10.9 11.1-.4 28.7-13.6 25.6l-112.7-25-4.9 1.2-66.2 126.8c-3.4 6.5-14.4 3.6-12.9-3.5l18.2-90.2c51.9-61.4 54.2-62.9 88-92.7z"/>
        </svg>
    );
}
function TelegramIcon({ size = 26 }) {
    return (
        <svg viewBox="0 0 496 512" width={size} height={size} aria-hidden="true" style={{ flex: '0 0 auto' }}>
            <path fill="#24A1DE" d="M248 8C111 8 0 119 0 256s111 248 248 248 248-111 248-248S385 8 248 8zm121.8 169.9l-40.7 191.8c-3 13.6-11.1 16.9-22.4 10.5l-62-45.7-29.9 28.8c-3.3 3.3-6.1 6.1-12.5 6.1l4.4-63.1 114.9-103.8c5-4.4-1.1-6.9-7.7-2.5l-142 89.4-61.2-19.1c-13.3-4.2-13.6-13.3 2.8-19.7l239.1-92.2c11.1-4 20.8 2.7 17.2 19.5z"/>
        </svg>
    );
}

export default function Checkout({ cart = [], cartTotalPrice = 0, clearCart, restoreCart, showToast }) {
    const { t } = useI18n();
    const [searchParams] = useSearchParams();
    const location = useLocation();
    const cartRef = useRef(cart);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [address, setAddress] = useState('');
    const [postcode, setPostcode] = useState('');
    const [notes, setNotes] = useState('');
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [orderId, setOrderId] = useState('');
    const [paymentConfirmed, setPaymentConfirmed] = useState(false);
    const [returnOrderId, setReturnOrderId] = useState('');
    const [orderInfo, setOrderInfo] = useState(null);
    const [ruoAccepted, setRuoAccepted] = useState(false);
    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('OxaPay');
    const [showCryptoPrompt, setShowCryptoPrompt] = useState(false);
    const [orderCopied, setOrderCopied] = useState(false);
    // Pick one WhatsApp agent once per page visit (avoid flicker on re-render).
    const randomWhatsAppRef = useRef(null);
    const [isLoadingPayment, setIsLoadingPayment] = useState(false);
    const checkoutAttemptRef = useRef(crypto.randomUUID());

    useEffect(() => {
        cartRef.current = cart;
    }, [cart]);

    // Referral states
    const [referrerCode, setReferrerCode] = useState(() => {
        return localStorage.getItem('pepmake_ref') || '';
    });
    const [isRefPreFilled] = useState(() => {
        return !!localStorage.getItem('pepmake_ref');
    });
    const [appliedPromo, setAppliedPromo] = useState(null);
    const [promoError, setPromoError] = useState('');
    const [isValidatingPromo, setIsValidatingPromo] = useState(false);

    // URL-based order recovery only (email links, OxaPay return)
    // localStorage recovery is handled separately — never blocks the checkout form
    useEffect(() => {
        const searchParams = new URLSearchParams(window.location.search);
        const urlOrderId = searchParams.get('orderId');
        const urlAction = searchParams.get('action');

        if (!urlOrderId) return;

        // action=manual: email link for Wise/PayPal proof upload
        if (urlAction === 'manual') return; // handled below in the action=manual block

        // action=pay or repay: OxaPay retry from email link
        if (urlAction === 'pay' || urlAction === 'repay') return; // handled below

        // OxaPay return (no action param but has orderId): check payment status
        if (!urlAction) {
            const orderIdParam = searchParams.get('orderId') || '';
            setOrderId(orderIdParam || 'PM-PAYMENT');
            setIsSubmitted(true);
            const accessToken = searchParams.get('accessToken') || '';
            const checkReturnedPayment = () => {
                fetch(`/api/checkout/status?orderId=${encodeURIComponent(orderIdParam || '')}&accessToken=${encodeURIComponent(accessToken)}`)
                    .then(res => res.json())
                    .then(data => {
                        if (!mounted || !data.success) return;
                        setOrderInfo(data.order);
                        if (data.order.paymentMethod) setSelectedPaymentMethod(data.order.paymentMethod);
                        const confirmed = data.order.paymentStatus === 'Paid' || data.order.paymentStatus === 'Completed';
                        setPaymentConfirmed(confirmed);
                        // Payment confirmed — the cart is no longer needed.
                        if (confirmed) clearCart();
                        if (!confirmed && data.order.paymentStatus === 'Pending') {
                            statusTimer = window.setTimeout(checkReturnedPayment, 3000);
                        }
                    })
                    .catch(() => {
                        if (mounted) statusTimer = window.setTimeout(checkReturnedPayment, 3000);
                    });
            };
            checkReturnedPayment();
        }
    }, []);

    // GAP #34: Cart merge dialog state
    const [mergeDialog, setMergeDialog] = useState(null);

    // Pending order recovery from localStorage (never blocks new checkout form)
    const [pendingRecovery, setPendingRecovery] = useState(null);
    const [recoveryDismissed, setRecoveryDismissed] = useState(false);
    const recoveryFetchedRef = useRef(false);

    // Check localStorage for an incomplete Wise/PayPal order
    // Does NOT auto-submit — only stores data for conditional rendering later
    useEffect(() => {
        if (recoveryFetchedRef.current) return;
        const searchParams = new URLSearchParams(window.location.search);
        if (searchParams.get('orderId')) return; // URL-driven flow takes priority
        try {
            const saved = JSON.parse(localStorage.getItem('pepmake_active_order') || 'null');
            if (saved && saved.orderId && (saved.paymentMethod === 'Wise' || saved.paymentMethod === 'PayPal')) {
                if (Date.now() - saved.timestamp < 24 * 60 * 60 * 1000) {
                    recoveryFetchedRef.current = true;
                    fetch(`/api/checkout/status?orderId=${encodeURIComponent(saved.orderId)}${saved.accessToken ? '&accessToken=' + encodeURIComponent(saved.accessToken) : ''}`)
                        .then(res => res.json())
                        .then(data => {
                            if (!data.success) { localStorage.removeItem('pepmake_active_order'); return; }
                            const status = data.order.paymentStatus;
                            // Only keep active statuses
                            if (status === 'Pending') {
                                setPendingRecovery({
                                    orderId: data.order.orderNumber,
                                    finalTotal: data.order.finalTotal,
                                    paymentMethod: data.order.paymentMethod || saved.paymentMethod,
                                    paymentStatus: status,
                                    accessToken: saved.accessToken || '',
                                    customerName: data.order.customerName,
                                    shippingAddress: data.order.shippingAddress,
                                    postalCode: data.order.postalCode,
                                    shippingCountry: data.order.shippingCountry,
                                });
                            } else {
                                localStorage.removeItem('pepmake_active_order');
                            }
                        })
                        .catch(() => {});
                } else {
                    localStorage.removeItem('pepmake_active_order');
                }
            }
        } catch {}
    }, []);

    // Helper: resume a recovered order into the submitted view
    const handleResumeRecovery = () => {
        if (!pendingRecovery) return;
        setOrderId(pendingRecovery.orderId);
        setOrderInfo({
            finalTotal: pendingRecovery.finalTotal,
            paymentMethod: pendingRecovery.paymentMethod,
            customerName: pendingRecovery.customerName,
            shippingAddress: pendingRecovery.shippingAddress,
            postalCode: pendingRecovery.postalCode,
            shippingCountry: pendingRecovery.shippingCountry,
            paymentStatus: pendingRecovery.paymentStatus,
        });
        setSelectedPaymentMethod(pendingRecovery.paymentMethod);
        if (pendingRecovery.customerName) {
            setName(pendingRecovery.customerName);
            setAddress(pendingRecovery.shippingAddress || '');
            setPostcode(pendingRecovery.postalCode || '');
        }
        if (pendingRecovery.paymentStatus === 'Paid' || pendingRecovery.paymentStatus === 'Confirmed') setPaymentConfirmed(true);
        setIsSubmitted(true);
        setPendingRecovery(null);
    };

    // Helper: dismiss the recovery prompt and clear LS
    const handleDismissRecovery = () => {
        localStorage.removeItem('pepmake_active_order');
        setPendingRecovery(null);
        setRecoveryDismissed(true);
    };

    // Validate Promo Code dynamically
    useEffect(() => {
        const validateCode = async () => {
            const codeToTest = referrerCode.trim();
            if (!codeToTest) {
                setAppliedPromo(null);
                setPromoError('');
                return;
            }
            setIsValidatingPromo(true);
            try {
                const res = await fetch(`/api/checkout/validate-code?code=${encodeURIComponent(codeToTest)}`);
                const data = await res.json();
                if (data.success && data.valid) {
                    setAppliedPromo(data);
                    setPromoError('');
                } else {
                    setAppliedPromo(null);
                    setPromoError(data.error || 'Invalid promo code');
                }
            } catch {
                setAppliedPromo(null);
                setPromoError(''); // Don't show network error loudly on typing
            } finally {
                setIsValidatingPromo(false);
            }
        };

        const timer = setTimeout(validateCode, 500); // Debounce
        return () => clearTimeout(timer);
    }, [referrerCode]);

    // Logged in partner credit offset states & helpers (D1 session-based)
    const [loggedPartner] = useState(() => {
        return localStorage.getItem('pepmake_partner_code') || '';
    });
    const [useCredit, setUseCredit] = useState(false);
    const [partnerBalance, setPartnerBalance] = useState(0);
    const [partnerBalanceLoaded, setPartnerBalanceLoaded] = useState(false);
    const [redirectingModal, setRedirectingModal] = useState(null);
    const [paymentIframeUrl, setPaymentIframeUrl] = useState(null);

    // Renew (unpaid order resume)
    const [isRenew, setIsRenew] = useState(false);
    const [renewOrderId, setRenewOrderId] = useState(null);

    // Fetch partner balance from D1 backend (Bearer auth via session token)
    useEffect(() => {
        if (!loggedPartner) {
            setPartnerBalance(0);
            setPartnerBalanceLoaded(true);
            return;
        }
        const token = localStorage.getItem('pepmake_partner_session');
        const headers = { 'Content-Type': 'application/json' };
        if (token) headers['Authorization'] = `Bearer ${token}`;
        fetch('/api/partner/dashboard', { headers })
            .then(res => res.json())
            .then(data => {
                if (data.success) setPartnerBalance(data.partner.availableBalance || 0);
                setPartnerBalanceLoaded(true);
            })
            .catch(() => setPartnerBalanceLoaded(true));
    }, [loggedPartner]);

    // Searchable dropdown state
    const [countrySearch, setCountrySearch] = useState('');
    const [selectedCountry, setSelectedCountry] = useState(null);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const dropdownRef = useRef(null);

    // Responsive summary state for mobile
    const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
    const [isSummaryExpanded, setIsSummaryExpanded] = useState(false);

    const [shippingInfo, setShippingInfo] = useState(null);

    // Calculate total weight (uses DB unitWeight from spec, fallback to 0.12)
    const totalWeight = cart.reduce((sum, item) => {
        const weight = item.unitWeight || 0.12;
        return sum + (weight * (item.qty || 1));
    }, 0);

    // Fetch dynamic shipping fee & rule breakdown from D1 API
    useEffect(() => {
        if (!selectedCountry) {
            setShippingInfo(null);
            return;
        }

        const countryCode = selectedCountry.code;
        const discountAmt = appliedPromo ? cartTotalPrice * appliedPromo.discountRate : 0;
        const subtotal = Math.max(0, cartTotalPrice - discountAmt);

        fetch(`/api/shipping/rates?country=${encodeURIComponent(countryCode)}&subtotal=${subtotal}&weight=${totalWeight}`)
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    setShippingInfo(data);
                }
            })
            .catch(err => console.error("Error loading shipping rates:", err));
    }, [selectedCountry, cartTotalPrice, totalWeight, appliedPromo]);

    const shippingFee = shippingInfo ? shippingInfo.shippingFee : (selectedCountry ? 15.0 : null);

    // Calculate discounts dynamically
    const discountAmount = appliedPromo ? cartTotalPrice * appliedPromo.discountRate : 0;
    const discountedSubtotal = cartTotalPrice - discountAmount;

    const subtotalWithShipping = shippingFee !== null ? discountedSubtotal + shippingFee : discountedSubtotal;
    const creditOffset = useCredit ? Math.min(partnerBalance, subtotalWithShipping) : 0;
    const finalTotal = subtotalWithShipping - creditOffset;

    // Filter countries based on search term
    const filteredCountries = countriesList.filter(c => 
        c.name.toLowerCase().includes(countrySearch.toLowerCase()) ||
        c.code.toLowerCase().includes(countrySearch.toLowerCase())
    );

    // Track responsive layout changes
    useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth <= 768);
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Show toast notification when shipping rate is loaded
    useEffect(() => {
        if (selectedCountry && shippingInfo) {
            const feeMsg = shippingInfo.isFreeShipping 
                ? `🎉 Free Shipping Applied for ${shippingInfo.rule.countryName}!`
                : `Shipping calculated (${shippingInfo.rule.channelName}): $${shippingInfo.shippingFee.toFixed(2)}`;
            showToast(feeMsg);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedCountry, shippingInfo?.shippingFee]);

    // Close dropdown when clicking outside
    useEffect(() => {
        function handleClickOutside(event) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsDropdownOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Handle renew (resume unpaid order) flow
    useEffect(() => {
        const renewParam = searchParams.get('renew');
        if (renewParam && /^PM-/.test(renewParam)) {
            setRenewOrderId(renewParam);
            setIsRenew(true);

            // Try to fill form from route state first (zero API calls)
            const routeState = location.state;
            if (routeState && routeState.pendingOrder && routeState.pendingOrder.customerName) {
                fillRenewForm(routeState.pendingOrder, renewParam);
                return;
            }

            // Fallback: fetch from API
            showToast(`🔄 Loading order ${renewParam}...`);
            fetch(`/api/checkout/status?orderId=${encodeURIComponent(renewParam)}`)
                .then(res => {
                    if (!res.ok) throw new Error(`HTTP ${res.status}`);
                    return res.json();
                })
                .then(data => {
                    if (data.success && data.order) {
                        if (data.order.paymentStatus !== 'Pending') {
                            showToast(`Order ${renewParam} is ${data.order.paymentStatus}. Cannot resume.`);
                            return;
                        }
                        fillRenewForm(data.order, renewParam);
                    } else {
                        showToast(`Order ${renewParam} not found. It may have been cancelled.`);
                    }
                })
                .catch((err) => {
                    console.error('[CHECKOUT] Renew load error:', err);
                    showToast('Failed to load order details. Please try again.');
                });
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchParams]);

    // Helper to fill form fields from order data
    function fillRenewForm(o, orderNumber) {
        setName(o.customerName || '');
        setEmail(o.customerEmail || '');
        setPhone(o.customerPhone || '');
        setAddress(o.shippingAddress || '');
        setPostcode(o.postalCode || '');
        if (o.shippingCountry) {
            const country = countriesList.find(c => c.code === o.shippingCountry);
            if (country) setSelectedCountry(country);
        }
        showToast(`🔄 Resuming unpaid order ${orderNumber}`);
    }

    // Handle Oxapay redirect success checks & email pay-button links (?orderId=PM-xxx&action=pay)
    useEffect(() => {
        let status = searchParams.get('status');
        let orderIdParam = searchParams.get('orderId');
        let actionParam = searchParams.get('action');
        let statusTimer = null;
        let mounted = true;

        if (status === 'success' || status === 'return') {
            setReturnOrderId(orderIdParam || 'PM-PAYMENT');
            setOrderId(orderIdParam || 'PM-PAYMENT');
            setIsSubmitted(true);
            const accessToken = searchParams.get('accessToken') || '';
            const checkReturnedPayment = () => {
                fetch(`/api/checkout/status?orderId=${encodeURIComponent(orderIdParam || '')}&accessToken=${encodeURIComponent(accessToken)}`)
                    .then(res => res.json())
                    .then(data => {
                        if (!mounted || !data.success) return;
                        setOrderInfo(data.order);
                        if (data.order.paymentMethod) setSelectedPaymentMethod(data.order.paymentMethod);
                        const confirmed = data.order.paymentStatus === 'Paid' || data.order.paymentStatus === 'Completed';
                        setPaymentConfirmed(confirmed);
                        // Payment confirmed — the cart is no longer needed.
                        if (confirmed) clearCart();
                        if (!confirmed && data.order.paymentStatus === 'Pending') {
                            statusTimer = window.setTimeout(checkReturnedPayment, 3000);
                        }
                    })
                    .catch(() => {
                        if (mounted) statusTimer = window.setTimeout(checkReturnedPayment, 3000);
                    });
            };
            checkReturnedPayment();
        } else if (orderIdParam && (actionParam === 'pay' || actionParam === 'repay')) {
            // Unpaid order email link opened — fetch fresh pay link and auto-redirect
            showToast(`Loading payment gateway for order ${orderIdParam}...`);
            const accessToken = searchParams.get('accessToken') || '';
            fetch(`/api/checkout/pay-link?orderId=${encodeURIComponent(orderIdParam)}&accessToken=${encodeURIComponent(accessToken)}`)
                .then(res => res.json())
                .then(data => {
                    if (data.isPaid) {
                        setOrderId(orderIdParam);
                        setIsSubmitted(true);
                        showToast(`Order ${orderIdParam} is already paid!`);
                    } else if (data.payLink) {
                        setRedirectingModal({
                            status: `Order ${orderIdParam} - pending payment`,
                            orderNumber: orderIdParam,
                            finalTotal: Number(data.finalTotal || 0),
                            payLink: data.payLink,
                        });
                        setPaymentIframeUrl(data.payLink);
                    } else {
                        showToast(data.error || "Unable to retrieve payment link.");
                    }
                })
                .catch(err => {
                    console.error("Pay link fetch error:", err);
                    showToast("Failed to load payment link.");
                });
        } else if (orderIdParam && actionParam === 'manual') {
            // Manual payment email link — load order and show proof upload
            const accessToken = searchParams.get('accessToken') || '';
            fetch(`/api/checkout/status?orderId=${encodeURIComponent(orderIdParam)}&accessToken=${encodeURIComponent(accessToken)}`)
                .then(res => res.json())
                .then(data => {
                    if (!data.success) { showToast('Order not found.'); return; }
                    const o = data.order;
                    setOrderId(orderIdParam);
                    setOrderInfo({
                        finalTotal: o.finalTotal, paymentMethod: o.paymentMethod || 'Wise',
                        customerName: o.customerName, shippingAddress: o.shippingAddress,
                        postalCode: o.postalCode, shippingCountry: o.shippingCountry,
                        paymentStatus: o.paymentStatus,
                    });
                    setSelectedPaymentMethod(o.paymentMethod || 'Wise');
                    // Pre-fill form state for copy button
                    if (o.customerName) {
                        setName(o.customerName || '');
                        setAddress(o.shippingAddress || '');
                        setPostcode(o.postalCode || '');
                    }
                    if (o.paymentStatus === 'Paid' || o.paymentStatus === 'Confirmed') {
                        setPaymentConfirmed(true);
                    }
                    // Only show submitted view for orders still in a relevant state
                    if (o.paymentStatus === 'Pending' || o.paymentStatus === 'ProofSubmitted' || o.paymentStatus === 'Paid' || o.paymentStatus === 'Confirmed' || o.paymentStatus === 'Completed') {
                        setIsSubmitted(true);
                    } else {
                        showToast(`Order ${orderIdParam} is ${o.paymentStatus}. Cannot continue.`);
                    }
                })
                .catch(() => showToast('Failed to load order.'));
        }
        return () => {
            mounted = false;
            if (statusTimer) window.clearTimeout(statusTimer);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchParams]);

    // ── Preserve checkout flow across language-switch remounts ──
    // Switching locale navigates /checkout ↔ /es/checkout, which remounts this
    // component and resets its state. Keep the step + entered fields in
    // sessionStorage so the customer is never kicked back to an empty form.
    const FLOW_KEY = 'pepmake_checkout_flow';
    useEffect(() => {
        let flow = null;
        try { flow = JSON.parse(sessionStorage.getItem(FLOW_KEY)); } catch {}
        if (!flow) return;
        if (flow.step === 'crypto') setShowCryptoPrompt(true);
        if (flow.name) setName(flow.name);
        if (flow.email) setEmail(flow.email);
        if (flow.phone) setPhone(flow.phone);
        if (flow.address) setAddress(flow.address);
        if (flow.postcode) setPostcode(flow.postcode);
        if (flow.countryCode) { const c = countriesList.find(x => x.code === flow.countryCode); if (c) setSelectedCountry(c); }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    useEffect(() => {
        try {
            const flow = { step: showCryptoPrompt ? 'crypto' : 'form', name, email, phone, address, postcode, countryCode: selectedCountry?.code };
            const hasData = showCryptoPrompt || name || email || phone || address || postcode || selectedCountry?.code;
            if (hasData) sessionStorage.setItem(FLOW_KEY, JSON.stringify(flow));
            else sessionStorage.removeItem(FLOW_KEY);
        } catch {}
    }, [showCryptoPrompt, name, email, phone, address, postcode, selectedCountry]);

    // GAP #34: Resume abandoned checkout from recovery link
    const resumeToken = searchParams.get('resume');
    useEffect(() => {
        if (!resumeToken) return;

        fetch(`/api/checkout/resume/${resumeToken}`)
            .then(res => res.json())
            .then(data => {
                if (!data.success) return;

                const remoteItems = data.cartItems || [];
                const currentCart = cartRef.current;

                if (currentCart.length > 0 && remoteItems.length > 0) {
                    // Both carts have items — show merge dialog
                    setMergeDialog({
                        localItems: [...currentCart],
                        remoteItems,
                        onMerge: () => {
                            const merged = mergeCartItems(currentCart, remoteItems);
                            restoreCart?.(merged);
                            setMergeDialog(null);
                        },
                        onReplace: () => {
                            restoreCart?.(remoteItems);
                            setMergeDialog(null);
                        },
                        onKeep: () => setMergeDialog(null),
                    });
                } else if (remoteItems.length > 0) {
                    restoreCart?.(remoteItems);
                }

                // Restore form fields
                const draft = data.draft;
                if (draft.customerName) setName(draft.customerName);
                if (draft.email) setEmail(draft.email);
                if (draft.phone) setPhone(draft.phone);
                if (draft.address) setAddress(draft.address);
                if (draft.postcode) setPostcode(draft.postcode);
                if (draft.countryCode) {
                    const country = countriesList.find(c => c.code === draft.countryCode);
                    if (country) setSelectedCountry(country);
                }
                if (draft.promoCode) setReferrerCode(draft.promoCode);
            })
            .catch(() => {});
    }, [resumeToken, restoreCart]);

    // GAP #34: Save checkout draft when country or promo changes (if email is filled)
    useEffect(() => {
        if (!email.trim()) return;

        const timer = setTimeout(async () => {
            try {
                await fetch('/api/checkout/save-draft', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        email: email.trim(),
                        customerName: name || undefined,
                        countryCode: selectedCountry?.code || undefined,
                        promoCode: referrerCode || undefined,
                        phone: phone || undefined,
                        address: address || undefined,
                        postcode: postcode || undefined,
                    })
                });
            } catch {}
        }, 1500);

        return () => clearTimeout(timer);
    }, [selectedCountry, appliedPromo, email, name, referrerCode, phone, address, postcode]);

    const handleFormSubmit = (e) => {
        e.preventDefault();
        if (!selectedCountry) {
            showToast("Please select your shipping destination from the list!");
            return;
        }
        if (!ruoAccepted) {
            showToast("You must accept the Research Use Only agreement before submitting!");
            return;
        }
        if (cart.length === 0) {
            showToast(t('checkout.cartEmpty'));
            return;
        }
        // Step 1 complete — ask whether the customer accepts crypto before creating an order.
        setShowCryptoPrompt(true);
    };

    // Step 2: customer accepted crypto → create the order + OxaPay session.
    const submitOrder = async () => {
        setIsLoadingPayment(true);
        setRedirectingModal({
            status: 'Securing order & generating crypto payment session...',
            orderNumber: 'Securing...',
            payLink: null
        });

        // Submit order to backend
        try {
            // Sync cart before checkout (non-blocking — continue even on conflict)
            fetch('/api/cart/sync', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    items: cart.map(item => ({
                        specId: item.specId || item.spec_id,
                        qty: item.qty,
                    })),
                }),
            }).catch(() => {}); // fire-and-forget

            const payload = {
                customerName: name,
                customerEmail: email,
                customerPhone: phone,
                shippingCountry: selectedCountry.code,
                shippingAddress: address,
                postalCode: postcode,
                promoCode: appliedPromo && appliedPromo.valid ? appliedPromo.campaignCode : null,
                useCredit: useCredit,
                checkoutAttemptId: checkoutAttemptRef.current,
                paymentMethod: 'OxaPay',
            };

            const token = localStorage.getItem('pepmake_partner_session');
            const submitHeaders = { 'Content-Type': 'application/json' };
            if (token) submitHeaders['Authorization'] = `Bearer ${token}`;

            let submitData;
            if (isRenew && renewOrderId) {
                // Renew mode: update existing order
                payload.orderId = renewOrderId;
                const res = await fetch('/api/checkout/renew', {
                    method: 'POST', headers: submitHeaders,
                    body: JSON.stringify(payload)
                });
                submitData = await res.json();
            } else {
                // New order mode
                const res = await fetch('/api/checkout/submit', {
                    method: 'POST', headers: submitHeaders,
                    body: JSON.stringify(payload)
                });
                submitData = await res.json();
            }

            if (!submitData.success) {
                showToast(submitData.detail ? `${submitData.error}: ${submitData.detail}` : (submitData.error || "Failed to submit order."));
                setIsLoadingPayment(false);
                setRedirectingModal(null);
                return;
            }

            const randId = submitData.orderNumber;
            const backendTotal = submitData.finalTotal;

            // Zero-total orders are confirmed by the server without opening OxaPay.
            if (backendTotal <= 0 && submitData.paymentStatus === 'Paid') {
                setOrderId(randId);
                setIsSubmitted(true);
                setPaymentConfirmed(true);
                setShowCryptoPrompt(false);
                clearCart();
                setIsLoadingPayment(false);
                setRedirectingModal(null);
                showToast("Order submitted successfully!");
                return;
            }

            if (!submitData.payLink) {
                showToast('Order saved, but the payment link could not be created. Please retry.');
                setIsLoadingPayment(false);
                setRedirectingModal(null);
                return;
            }

            // Show payment modal with 5-second polling. Cart stays until payment is confirmed.
            setShowCryptoPrompt(false);
            setIsRenew(false);
            setRedirectingModal({
                status: `Order ${randId} — pending payment`,
                orderNumber: randId,
                finalTotal: backendTotal,
                payLink: submitData.payLink
            });
            setPaymentIframeUrl(submitData.payLink);

        } catch (err) {
            console.error("Checkout submit error:", err);
            setIsLoadingPayment(false);
            setRedirectingModal(null);
            showToast(err.message || "An error occurred during checkout.");
        }
    };

    // Build a chat-ready order summary (products + total + customer info).
    const buildOrderText = () => {
        const items = (cart || []).map((item, i) => {
            const label = [item.name || item.productName || '', item.spec || item.specName || '']
                .filter(Boolean).join(' ');
            const qty = Number(item.qty || 1);
            const price = Number(item.price || item.unitPrice || 0);
            return `${i + 1}. ${label.trim()} × ${qty} @ $${price.toFixed(2)}`;
        }).join('\n');
        const total = Number(cartTotalPrice || 0).toFixed(2);
        const info = [
            name ? `Name: ${name}` : '',
            email ? `Email: ${email}` : '',
            phone ? `Phone: ${phone}` : '',
            address ? `Address: ${address}` : '',
            postcode ? `Postcode: ${postcode}` : '',
            selectedCountry?.name ? `Ship to: ${selectedCountry.name}` : '',
        ].filter(Boolean).join('\n');
        return `${t('checkout.copyGreeting')}\n\n${items}\n\nTotal: $${total}${info ? `\n\n${info}` : ''}`;
    };

    // Step 2: ask whether the customer accepts crypto; if not, contact us to arrange payment.
    if (showCryptoPrompt) {
        // WhatsApp: randomly route to one of the two support agents (stable per visit).
        if (randomWhatsAppRef.current == null) randomWhatsAppRef.current = getRandomWhatsAppNumber();
        const orderText = buildOrderText();
        const contactChannels = [
            { label: t('checkout.chWhatsApp'), desc: t('checkout.chWhatsAppDesc'), icon: <WhatsAppIcon />, url: CONTACT_CONFIG.whatsapp.getChatUrl(orderText, randomWhatsAppRef.current) },
            { label: t('checkout.chTelegram'), desc: t('checkout.chTelegramDesc'), icon: <TelegramIcon />, url: CONTACT_CONFIG.telegram.getChatUrl(orderText) },
            { label: t('checkout.chMessenger'), desc: t('checkout.chMessengerDesc'), icon: <MessengerIcon />, url: `https://m.me/${MESSENGER_USERNAME}?text=${encodeURIComponent(orderText)}` },
        ];
        const copyOrder = async () => {
            try {
                await navigator.clipboard.writeText(orderText);
                setOrderCopied(true);
                setTimeout(() => setOrderCopied(false), 2000);
            } catch {
                showToast(t('checkout.copyError'));
            }
        };
        return (
            <section className="page-hero" style={{ padding: '80px 16px 60px 16px', minHeight: '60vh' }}>
                <div style={{ maxWidth: '520px', margin: '0 auto', textAlign: 'center' }}>
                    <div style={{ fontSize: '3rem', marginBottom: '12px' }}>₿</div>
                    <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
                        {t('checkout.cryptoTitle')}
                    </h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.7, marginBottom: '20px' }}>
                        {t('checkout.cryptoDesc')}
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '14px', backgroundColor: 'rgba(13,148,136,0.08)', border: '1px solid rgba(13,148,136,0.28)', borderRadius: 'var(--border-radius-sm)', fontSize: '0.88rem', color: 'var(--text-primary)', textAlign: 'left', marginBottom: '18px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 600 }}>
                            <span style={{ fontSize: '1.2rem' }}>⚡</span>
                            <span dangerouslySetInnerHTML={{ __html: t('checkout.cryptoFaster') }} />
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 600 }}>
                            <span style={{ fontSize: '1.2rem' }}>🎁</span>
                            <span dangerouslySetInnerHTML={{ __html: t('checkout.cryptoGift') }} />
                        </div>
                    </div>
                    <div style={{ padding: '14px 20px', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', marginBottom: '18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                        <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>{t('checkout.orderTotal')}</span>
                        <span style={{ fontSize: '1.25rem', fontWeight: 800 }}>${(Number(finalTotal) || 0).toFixed(2)} <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 500 }}>USD</span></span>
                    </div>
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={submitOrder}
                        disabled={isLoadingPayment}
                        style={{ padding: '14px 32px', fontSize: '1rem', fontWeight: 700, cursor: isLoadingPayment ? 'not-allowed' : 'pointer', width: '100%', opacity: isLoadingPayment ? 0.75 : 1 }}
                    >
                        {isLoadingPayment ? t('checkout.processing') : t('checkout.yesPayCrypto')}
                    </button>
                    <div style={{ marginTop: '28px', paddingTop: '24px', borderTop: '1px solid var(--border-color)' }}>
                        <button
                            type="button"
                            onClick={copyOrder}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 22px', fontWeight: 700, fontSize: '0.9rem', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-sm)', backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)', cursor: 'pointer', marginBottom: '16px' }}
                        >
                            {orderCopied ? `✓ ${t('checkout.copied')}` : `📋 ${t('checkout.copyOrder')}`}
                        </button>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.7, marginBottom: '16px' }}>
                            {t('checkout.contactHint')}
                        </p>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            {contactChannels.map(c => (
                                <a
                                    key={c.label}
                                    href={c.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '14px 16px', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', textDecoration: 'none', color: 'var(--text-primary)', fontWeight: 700, fontSize: '0.9rem' }}
                                >
                                    <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '34px', height: '34px', borderRadius: '8px', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)' }}>{c.icon}</span>
                                    <span style={{ textAlign: 'left' }}>
                                        <span style={{ display: 'block' }}>{c.label}</span>
                                        <span style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 500 }}>{c.desc}</span>
                                    </span>
                                </a>
                            ))}
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => setShowCryptoPrompt(false)}
                        style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', marginTop: '20px', fontSize: '0.85rem', textDecoration: 'underline' }}
                    >
                        {t('checkout.backShipping')}
                    </button>
                </div>
            </section>
        );
    }

    if (isSubmitted) {
        const effectiveMethod = selectedPaymentMethod || orderInfo?.paymentMethod || 'OxaPay';
        const isManual = effectiveMethod === 'Wise' || effectiveMethod === 'PayPal';
        // Manual (Wise/PayPal) payments are no longer supported — crypto only.
        if (isManual) {
            return (
                <section className="page-hero" style={{ padding: '80px 16px 60px 16px', minHeight: '60vh' }}>
                    <div style={{ maxWidth: '520px', margin: '0 auto', textAlign: 'center', color: 'var(--text-primary)' }}>
                        <div style={{ fontSize: '3rem', marginBottom: '12px' }}>📤</div>
                        <h2 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '8px' }}>{t('checkout.manualUnsupported')}</h2>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6 }}>{t('checkout.manualUnsupportedBody')}</p>
                    </div>
                </section>
            );
        }
        const customerRef = localStorage.getItem('pepmake_ref') || '';
        const isPartnerLogged = !!localStorage.getItem('pepmake_partner_code');
        const shareLink = customerRef
            ? `${window.location.origin}/products?ref=${customerRef}`
            : `${window.location.origin}/signup`;
        const whatsappMsg = customerRef
            ? encodeURIComponent(`Check out PEPMAKE — premium peptides, 99%+ purity. Use my code ${customerRef} for a discount! 👨‍🔬 ${shareLink}`)
            : '';

        if (paymentConfirmed) {
            // View 1: Payment success screen (returned from OxaPay)
            const orderNum = orderInfo?.orderNumber || orderId || returnOrderId;
            return (
                <section className="checkout-page-section" style={{ padding: '60px 0', minHeight: '75vh' }}>
                    <div className="section-container" style={{ maxWidth: '640px', margin: '0 auto', textAlign: 'center' }}>
                        <div className="success-card-panel" style={{ padding: '40px', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-lg)', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-md)' }}>
                            <div style={{ width: '80px', height: '80px', borderRadius: '50%', backgroundColor: 'rgba(16, 185, 129, 0.12)', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2.8rem', margin: '0 auto 20px auto', boxShadow: '0 0 30px rgba(16, 185, 129, 0.2)' }}>
                                ✓
                            </div>
                            <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
                                Payment Successful! 🎉
                            </h2>
                            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '24px' }}>
                                Your payment has been confirmed. We're now processing your order.
                            </p>

                            {/* Order Summary Card */}
                            <div style={{ textAlign: 'left', padding: '20px 24px', backgroundColor: 'var(--bg-primary)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)', marginBottom: '24px' }}>
                                <div style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-primary)', marginBottom: '14px', paddingBottom: '10px', borderBottom: '1px solid var(--border-color)' }}>
                                    📋 Order Summary
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.85rem' }}>
                                    <span style={{ color: 'var(--text-muted)' }}>Order Number:</span>
                                    <span style={{ fontWeight: 700, color: 'var(--accent-color)', fontFamily: 'monospace' }}>{orderNum}</span>
                                </div>
                                {orderInfo?.finalTotal && (
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.85rem' }}>
                                        <span style={{ color: 'var(--text-muted)' }}>Amount Paid:</span>
                                        <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>${parseFloat(orderInfo.finalTotal).toFixed(2)} USD</span>
                                    </div>
                                )}
                                {orderInfo?.shippingCountry && (
                                    <>
                                        <div style={{ borderTop: '1px dashed var(--border-color)', margin: '12px 0', paddingTop: '12px' }}>
                                            <div style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-primary)', marginBottom: '10px' }}>
                                                🚚 Shipping Information
                                            </div>
                                            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                                                {orderInfo.shippingAddress && <div>{orderInfo.shippingAddress}</div>}
                                                <div>
                                                    {orderInfo.shippingCountry}
                                                    {orderInfo.postalCode ? `, ${orderInfo.postalCode}` : ''}
                                                </div>
                                            </div>
                                        </div>
                                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '12px', padding: '10px 14px', backgroundColor: 'rgba(13, 148, 136, 0.04)', borderRadius: 'var(--border-radius-sm)', border: '1px solid rgba(13, 148, 136, 0.1)' }}>
                                            📬 Your order is being prepared for shipment. You will receive a tracking number via email once dispatched.
                                        </div>
                                    </>
                                )}
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', flexWrap: 'wrap' }}>
                                <Link to="/products" className="btn btn-primary">Browse More Peptides</Link>
                                <Link to="/" className="btn btn-outline">Back to Home</Link>
                            </div>
                        </div>
                    </div>
                </section>
            );
        }

        // Check for non-pending payment statuses (Expired, Failed, Cancelled, etc.)
        const paymentStatus = orderInfo?.paymentStatus || '';
        const isNonPendingTerminal = paymentStatus && paymentStatus !== 'Pending' && paymentStatus !== 'Paid' && paymentStatus !== 'Completed' && paymentStatus !== 'ProofSubmitted';

        if (isNonPendingTerminal) {
            // View 2b: Order is in a non-pending, non-paid terminal state
            const statusMessages = {
                'Failed': { icon: '✕', title: 'Payment Failed', desc: `Payment for order ${orderId || ''} could not be completed.` },
                'Expired': { icon: '⏰', title: 'Payment Expired', desc: `The payment window for order ${orderId || ''} has expired.` },
                'Underpaid': { icon: '⚠️', title: 'Payment Underpaid', desc: `The payment received for order ${orderId || ''} was less than the required amount.` },
                'Cancelled': { icon: '🚫', title: 'Order Cancelled', desc: `Order ${orderId || ''} has been cancelled.` },
                'Refunded': { icon: '↩️', title: 'Order Refunded', desc: `Order ${orderId || ''} has been refunded.` },
                'ManualPending': { icon: '⏳', title: 'Manual Review Pending', desc: `Your payment proof for order ${orderId || ''} is under review.` },
            };
            const sm = statusMessages[paymentStatus] || { icon: '📋', title: `Order Status: ${paymentStatus}`, desc: `Order ${orderId || ''} is currently in "${paymentStatus}" status.` };
            return (
                <section className="checkout-page-section" style={{ padding: '60px 0', minHeight: '75vh' }}>
                    <div className="section-container" style={{ maxWidth: '640px', margin: '0 auto', textAlign: 'center' }}>
                        <div className="success-card-panel" style={{ padding: '40px', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-lg)', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-md)' }}>
                            <div style={{ width: '72px', height: '72px', borderRadius: '50%', backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2.5rem', margin: '0 auto 24px auto' }}>{sm.icon}</div>
                            <h2 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '12px' }}>{sm.title}</h2>
                            <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', lineHeight: '1.6', marginBottom: '24px' }}>{sm.desc}</p>
                            <div style={{ display: 'flex', justifyContent: 'center', gap: '16px' }}>
                                <Link to="/products" className="btn btn-primary">Browse Products</Link>
                                <Link to="/" className="btn btn-outline">Back to Home</Link>
                            </div>
                        </div>
                    </div>
                </section>
            );
        }

        // View 2: Order submitted successfully (pending payment — only reached when paymentStatus is Pending or empty)
        return (
            <section className="checkout-page-section" style={{ padding: '60px 0', minHeight: '75vh' }}>
                <div className="section-container" style={{ maxWidth: '640px', margin: '0 auto', textAlign: 'center' }}>
                    <div className="success-card-panel" style={{ padding: '40px', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-lg)', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-md)' }}>
                        <div className="success-icon" style={{ width: '72px', height: '72px', borderRadius: '50%', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2.5rem', margin: '0 auto 24px auto' }}>✓</div>
                        <h2 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '12px' }}>
                            {returnOrderId ? 'Waiting for Payment Confirmation' : 'Order Submitted Successfully'}
                        </h2>
                        <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', lineHeight: '1.6', marginBottom: '24px' }}>
                            {returnOrderId
                                ? <>Payment for order <strong style={{ color: 'var(--text-primary)' }}>{orderId}</strong> is still being confirmed by the payment provider. This page updates automatically.</>
                                : <>Order <strong style={{ color: 'var(--text-primary)' }}>{orderId}</strong> has been saved successfully.</>}
                        </p>

                        {/* Referral sharing section */}
                        {customerRef && (
                            <div style={{ margin: '0 0 28px 0', padding: '24px', backgroundColor: 'rgba(16, 185, 129, 0.04)', borderRadius: 'var(--border-radius-md)', border: '1px dashed rgba(16, 185, 129, 0.3)' }}>
                                <h4 style={{ fontSize: '1rem', fontWeight: 700, color: '#10b981', marginBottom: '8px' }}>
                                    🎁 Share & Earn
                                </h4>
                                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '16px', lineHeight: '1.5' }}>
                                    Your referral code <strong style={{ fontFamily: 'monospace', color: '#10b981' }}>{customerRef}</strong> is active.
                                    Share it with colleagues — they get a discount, and you earn rewards on future orders.
                                </p>
                                <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
                                    <button
                                        type="button"
                                        className="btn btn-primary btn-sm"
                                        onClick={() => {
                                            navigator.clipboard.writeText(shareLink);
                                            showToast('Referral link copied!');
                                        }}
                                    >
                                        📋 Copy Referral Link
                                    </button>
                                    {whatsappMsg && (
                                        <a
                                            href={`https://wa.me/?text=${whatsappMsg}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="btn btn-secondary btn-sm"
                                            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                                        >
                                            💬 Share via WhatsApp
                                        </a>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Become a partner nudge (if not already partner and no ref) */}
                        {!customerRef && !isPartnerLogged && (
                            <div style={{ margin: '0 0 28px 0', padding: '20px', backgroundColor: 'rgba(14, 165, 233, 0.04)', borderRadius: 'var(--border-radius-md)', border: '1px dashed rgba(14, 165, 233, 0.2)' }}>
                                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>
                                    💡 Love our products? <strong>Become a partner</strong> — refer friends and earn commission on every order.
                                </p>
                                <Link to="/signup" className="btn btn-primary btn-sm">Join Partner Program</Link>
                            </div>
                        )}

                        <div style={{ display: 'flex', justifyContent: 'center', gap: '16px' }}>
                            <Link to="/products" className="btn btn-primary">Browse More Peptides</Link>
                            <Link to="/" className="btn btn-outline">Back to Home</Link>
                        </div>
                    </div>
                </div>
            </section>
        );
    }

    // Renders either the empty-cart view or the pending-order recovery page
    const CartEmptyOrRecovery = () => {
        if (pendingRecovery) {
            return (
                <div style={{ padding: '60px 20px', textAlign: 'center', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)' }}>
                    <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📋</div>
                    <h3 style={{ fontSize: '1.25rem', color: 'var(--text-primary)', marginBottom: '8px' }}>
                        You have an unpaid order
                    </h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '6px' }}>
                        Order <strong style={{ color: 'var(--accent-color)' }}>{pendingRecovery.orderId}</strong>
                    </p>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '24px' }}>
                        ${parseFloat(pendingRecovery.finalTotal || 0).toFixed(2)} USD via {pendingRecovery.paymentMethod}
                        {pendingRecovery.paymentStatus === 'ProofSubmitted' ? ' — Awaiting review' : ' — Payment pending'}
                    </p>
                    <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
                        <button onClick={handleResumeRecovery} className="btn btn-primary">
                            {pendingRecovery.paymentStatus === 'ProofSubmitted' ? '📤 View Progress' : '💳 Complete Payment'}
                        </button>
                        <button onClick={handleDismissRecovery} className="btn btn-secondary">
                            🛒 Start New Order
                        </button>
                    </div>
                </div>
            );
        }
        return (
            <div style={{ padding: '60px 20px', textAlign: 'center', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🛒</div>
                <h3 style={{ fontSize: '1.25rem', color: 'var(--text-primary)', marginBottom: '8px' }}>Your quote list is empty</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '24px' }}>Choose peptide specifications from our catalogue to calculate your shipping quote.</p>
                <Link to="/products" className="btn btn-primary">Browse Catalogue</Link>
            </div>
        );
    };

    return (
        <>
            <Helmet>
                <title>Secure Checkout | PEPMAKE — Complete Your Peptide Order</title>
                <meta name="description" content="Complete your peptide order securely. Review your cart, enter shipping details, apply promo codes, and pay via encrypted OxaPay gateway." />
                <meta name="robots" content="noindex, nofollow" />
            </Helmet>
            <section className="checkout-page-section" style={{ padding: '100px 0 60px 0' }}>
            {/* GAP #35: Embedded OxaPay Payment Iframe Modal */}
            {redirectingModal && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    backgroundColor: 'rgba(15, 23, 42, 0.85)',
                    backdropFilter: 'blur(8px)', zIndex: 9999,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    padding: '20px'
                }}>
                    <div style={{
                        background: 'var(--bg-primary)',
                        borderRadius: 'var(--border-radius-lg)',
                        width: '100%', maxWidth: paymentIframeUrl ? '680px' : '480px',
                        maxHeight: paymentIframeUrl ? '90vh' : 'auto',
                        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
                        overflow: 'hidden',
                        border: '1px solid var(--border-color)',
                        display: 'flex', flexDirection: 'column'
                    }}>
                        {/* Header bar */}
                        <div style={{
                            padding: '14px 20px', borderBottom: '1px solid var(--border-color)',
                            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                            backgroundColor: 'var(--bg-secondary)'
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span style={{ fontSize: '1.1rem' }}>🔒</span>
                                <span style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                                    {paymentIframeUrl ? `Secure Payment — Order ${redirectingModal.orderNumber}` : 'Redirecting to Secure Payment'}
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={() => { setRedirectingModal(null); setPaymentIframeUrl(null); }}
                                style={{
                                    background: 'none', border: 'none', color: 'var(--text-muted)',
                                    cursor: 'pointer', fontSize: '1.3rem', lineHeight: 1,
                                    padding: '4px 8px', borderRadius: '4px'
                                }}
                                aria-label="Close payment"
                            >
                                ×
                            </button>
                        </div>

                        {paymentIframeUrl ? (
                            /* Payment confirmation with 5-second polling */
                            <PollingPaymentContent
                                orderNumber={redirectingModal.orderNumber}
                                finalTotal={redirectingModal.finalTotal}
                                payLink={paymentIframeUrl}
                                accessToken={searchParams.get('accessToken') || ''}
                                onClose={() => { setRedirectingModal(null); setPaymentIframeUrl(null); }}
                                showToast={showToast}
                                clearCart={clearCart}
                            />
                        ) : (
                            /* Loading state while generating payment link */
                            <div style={{ padding: '36px 24px', textAlign: 'center' }}>
                                <div style={{
                                    width: '48px', height: '48px', borderRadius: '50%',
                                    backgroundColor: 'rgba(13, 148, 136, 0.1)',
                                    color: 'var(--accent-color)', fontSize: '1.5rem',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    margin: '0 auto 20px auto'
                                }}>
                                    🔒
                                </div>
                                <h3 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
                                    Preparing Secure Payment
                                </h3>
                                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '20px' }}>
                                    {redirectingModal.status}
                                </p>
                                <div style={{
                                    backgroundColor: 'var(--bg-tertiary)', padding: '14px 18px',
                                    borderRadius: 'var(--border-radius-md)', marginBottom: '20px',
                                    fontSize: '0.85rem', border: '1px solid var(--border-color)'
                                }}>
                                    <div style={{ color: 'var(--text-muted)', marginBottom: '4px' }}>Order Reference:</div>
                                    <div style={{ color: '#10b981', fontWeight: 700, fontSize: '1.1rem', fontFamily: 'monospace' }}>
                                        {redirectingModal.orderNumber}
                                    </div>
                                    {redirectingModal.finalTotal && (
                                        <div style={{ color: 'var(--text-primary)', marginTop: '6px', fontWeight: 600 }}>
                                            Amount Due: ${redirectingModal.finalTotal.toFixed(2)} USD
                                        </div>
                                    )}
                                </div>
                                <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                                    <span className="spinner-border" style={{ display: 'inline-block', width: '12px', height: '12px', border: '2px solid currentColor', borderRightColor: 'transparent', borderRadius: '50%', animation: 'spin 0.75s linear infinite' }}></span>
                                    Generating payment portal link...
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Responsive layout styles — rendered as safe text content, not dangerouslySetInnerHTML */}
            <style>{`
                .checkout-flex-container {
                    display: flex;
                    gap: 32px;
                    max-width: 1100px;
                    margin: 0 auto;
                    align-items: flex-start;
                }
                .checkout-left-form {
                    flex: 1.3;
                    width: 100%;
                }
                .checkout-right-summary {
                    flex: 0.9;
                    position: sticky;
                    top: 90px;
                    width: 100%;
                }
                @media (max-width: 768px) {
                    .checkout-flex-container {
                        flex-direction: column-reverse;
                        gap: 24px;
                    }
                    .checkout-right-summary {
                        position: static;
                    }
                }

            `}</style>

            <div className="section-container" style={{ maxWidth: '1100px', margin: '0 auto', padding: '0 16px' }}>
                <h1 className="page-title" style={{ marginBottom: '24px', fontSize: isMobile ? '1.5rem' : '2rem' }}>Checkout & Customs Quota</h1>

                {cart.length === 0 ? (
                    <CartEmptyOrRecovery />
                ) : (
                    <div className="checkout-flex-container">
                        
                        {/* LEFT COLUMN: Shipping Form */}
                        <div className="checkout-left-form">
                            <div className="checkout-form-panel" style={{ backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-lg)', border: '1px solid var(--border-color)', padding: isMobile ? '20px' : '32px', boxShadow: 'var(--shadow-sm)' }}>

                                {isRenew && renewOrderId && (
                                    <div style={{ marginBottom: '20px', padding: '14px 18px', backgroundColor: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.25)', borderRadius: 'var(--border-radius-sm)', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                                        <span style={{ fontSize: '1.2rem' }}>🔄</span>
                                        <span>
                                            <strong style={{ color: 'var(--text-primary)' }}>Resuming unpaid order {renewOrderId}.</strong>
                                            {' '}You can modify the form below before submitting.
                                        </span>
                                    </div>
                                )}

                                {/* Pending order banner — cart has items but an old order exists in LS */}
                                {!isSubmitted && pendingRecovery && !recoveryDismissed && (
                                    <div style={{
                                        marginBottom: '20px',
                                        padding: '14px 18px',
                                        backgroundColor: 'rgba(13, 148, 136, 0.06)',
                                        border: '1px solid rgba(13, 148, 136, 0.2)',
                                        borderRadius: 'var(--border-radius-sm)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        gap: '12px',
                                        fontSize: '0.85rem',
                                        color: 'var(--text-secondary)',
                                        flexWrap: 'wrap'
                                    }}>
                                        <span>
                                            📋 You have an unpaid order{' '}
                                            <strong style={{ color: 'var(--accent-color)' }}>{pendingRecovery.orderId}</strong>
                                            {' '}({pendingRecovery.paymentMethod}, ${parseFloat(pendingRecovery.finalTotal || 0).toFixed(2)}
                                            {pendingRecovery.paymentStatus === 'ProofSubmitted' ? ', awaiting review' : ''})
                                        </span>
                                        <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                                            <button
                                                type="button"
                                                onClick={handleResumeRecovery}
                                                style={{
                                                    padding: '6px 14px',
                                                    fontSize: '0.8rem',
                                                    fontWeight: 700,
                                                    borderRadius: 'var(--border-radius-sm)',
                                                    border: 'none',
                                                    backgroundColor: 'var(--accent-color)',
                                                    color: '#fff',
                                                    cursor: 'pointer',
                                                    whiteSpace: 'nowrap'
                                                }}
                                            >
                                                Resume
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handleDismissRecovery}
                                                style={{
                                                    padding: '6px 14px',
                                                    fontSize: '0.8rem',
                                                    fontWeight: 600,
                                                    borderRadius: 'var(--border-radius-sm)',
                                                    border: '1px solid var(--border-color)',
                                                    backgroundColor: 'var(--bg-primary)',
                                                    color: 'var(--text-secondary)',
                                                    cursor: 'pointer',
                                                    whiteSpace: 'nowrap'
                                                }}
                                            >
                                                ✕ Dismiss
                                            </button>
                                        </div>
                                    </div>
                                )}

                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '24px', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px' }}>
                                    <span style={{ width: '4px', height: '18px', backgroundColor: 'var(--primary-color)', borderRadius: '2px', display: 'inline-block' }}></span>
                                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>{t('checkout.formHeading')}</h3>
                                </div>

                                <form className="inquiry-form" onSubmit={handleFormSubmit}>
                                    <div className="form-row" style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                                        <div className="form-group">
                                            <label className="form-label" style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', fontWeight: 600 }}>{t('checkout.name')}</label>
                                            <input
                                                type="text"
                                                className="form-input"
                                                placeholder={t('checkout.phName')}
                                                value={name}
                                                onChange={(e) => setName(e.target.value)}
                                                required
                                                autocomplete="name"
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label" style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', fontWeight: 600 }}>{t('checkout.email')}</label>
                                            <input
                                                type="email"
                                                className="form-input"
                                                placeholder={t('checkout.phEmail')}
                                                value={email}
                                                onChange={(e) => setEmail(e.target.value)}
                                                onBlur={async () => {
                                                    if (!email.trim()) return;
                                                    try {
                                                        await fetch('/api/checkout/save-draft', {
                                                            method: 'POST',
                                                            headers: { 'Content-Type': 'application/json' },
                                                            body: JSON.stringify({
                                                                email: email.trim(),
                                                                customerName: name || undefined,
                                                                countryCode: selectedCountry?.code || undefined,
                                                                promoCode: referrerCode || undefined,
                                                            })
                                                        });
                                                    } catch {}
                                                }}
                                                required
                                                autocomplete="email"
                                            />
                                        </div>
                                    </div>

                                    <div className="form-row" style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                                        <div className="form-group">
                                            <label className="form-label" style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', fontWeight: 600 }}>{t('checkout.phone')}</label>
                                            <input
                                                type="tel"
                                                className="form-input"
                                                placeholder={t('checkout.phPhone')}
                                                value={phone}
                                                onChange={(e) => setPhone(e.target.value)}
                                                required
                                                autocomplete="tel-national"
                                            />
                                        </div>

                                        {/* Searchable Country Selector Dropdown */}
                                        <div className="form-group" style={{ position: 'relative' }} ref={dropdownRef}>
                                            <label className="form-label" style={{ display: 'block', marginBottom: '6px', fontSize: '0.9rem', fontWeight: 700, color: 'var(--accent-color)' }}>📍 Please Select Your Country *</label>
                                            <div
                                                className="search-country-input-wrap"
                                                style={{ position: 'relative', display: 'flex', alignItems: 'center' }}
                                            >
                                                <input
                                                    type="text"
                                                    className="form-input"
                                                    placeholder={t('checkout.phCountry')}
                                                    value={isDropdownOpen ? countrySearch : (selectedCountry ? `${selectedCountry.flag || ''} ${selectedCountry.name.split(' (')[0]}` : '')}
                                                    onChange={(e) => {
                                                        setCountrySearch(e.target.value);
                                                        if (!isDropdownOpen) setIsDropdownOpen(true);
                                                    }}
                                                    onFocus={() => {
                                                        setIsDropdownOpen(true);
                                                        setCountrySearch('');
                                                    }}
                                                    required
                                                    autocomplete="country-name"
                                                />
                                                {selectedCountry && (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setSelectedCountry(null);
                                                            setCountrySearch('');
                                                        }}
                                                        aria-label="Clear country selection"
                                                        style={{ position: 'absolute', right: '12px', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.1rem' }}
                                                    >
                                                        &times;
                                                    </button>
                                                )}
                                            </div>

                                            {isDropdownOpen && (
                                                <div 
                                                    className="country-dropdown-popup"
                                                    style={{
                                                        position: 'absolute',
                                                        top: '100%',
                                                        left: 0,
                                                        right: 0,
                                                        zIndex: 100,
                                                        backgroundColor: 'var(--bg-secondary)',
                                                        border: '1px solid var(--border-color)',
                                                        borderRadius: 'var(--border-radius-md)',
                                                        boxShadow: 'var(--shadow-md)',
                                                        maxHeight: '220px',
                                                        overflowY: 'auto',
                                                        marginTop: '4px'
                                                    }}
                                                >
                                                    {filteredCountries.length === 0 ? (
                                                        <div style={{ padding: '12px', fontSize: '0.85rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                                                            No matching country found
                                                        </div>
                                                    ) : (
                                                        filteredCountries.map((c) => (
                                                            <div 
                                                                key={c.code}
                                                                onClick={() => {
                                                                    setSelectedCountry(c);
                                                                    setIsDropdownOpen(false);
                                                                }}
                                                                style={{
                                                                    padding: '10px 14px',
                                                                    fontSize: '0.9rem',
                                                                    cursor: 'pointer',
                                                                    borderBottom: '1px solid var(--border-color)',
                                                                    backgroundColor: selectedCountry?.code === c.code ? 'rgba(16, 185, 129, 0.08)' : 'transparent',
                                                                    transition: 'background-color 0.2s'
                                                                }}
                                                                className="country-option"
                                                                tabIndex={0}
                                                                role="option"
                                                            >
                                                                {c.name.split(' (')[0]} {c.zone === 'high-risk' && <span style={{ float: 'right', fontSize: '0.75rem', color: '#ef4444', backgroundColor: 'rgba(239, 68, 68, 0.1)', padding: '2px 6px', borderRadius: '4px' }}>Stealth Clearance</span>}
                                                            </div>
                                                        ))
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="form-row" style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                                        <div className="form-group">
                                            <label className="form-label" style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', fontWeight: 600 }}>{t('checkout.postal')}</label>
                                            <input
                                                type="text"
                                                className="form-input"
                                                placeholder={t('checkout.phPostal')}
                                                value={postcode}
                                                onChange={(e) => setPostcode(e.target.value)}
                                                required
                                                autocomplete="postal-code"
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label" style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', fontWeight: 600 }}>{t('checkout.address')}</label>
                                            <input
                                                type="text"
                                                className="form-input"
                                                placeholder={t('checkout.phAddress')}
                                                value={address}
                                                onChange={(e) => setAddress(e.target.value)}
                                                required
                                                autocomplete="street-address"
                                            />
                                        </div>
                                    </div>

                                    {/* Row 4: Referral Code */}
                                    <div className="form-row" style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '16px', marginBottom: '16px', alignItems: 'center' }}>
                                        <div className="form-group">
                                            <label className="form-label" style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', fontWeight: 600 }}>{t('checkout.promo')}</label>
                                            <div style={{ position: 'relative' }}>
                                                <input
                                                    type="text"
                                                    className="form-input"
                                                    placeholder={t('checkout.phPromo')}
                                                    value={referrerCode}
                                                    onChange={(e) => setReferrerCode(e.target.value.toUpperCase())}
                                                    disabled={isRefPreFilled}
                                                    autocomplete="off"
                                                    style={{
                                                        paddingRight: '40px',
                                                        backgroundColor: isRefPreFilled ? 'rgba(255,255,255,0.03)' : undefined,
                                                        cursor: isRefPreFilled ? 'not-allowed' : 'text',
                                                        fontFamily: 'monospace'
                                                    }}
                                                />
                                                {isRefPreFilled && (
                                                    <span style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', color: '#10b981', fontSize: '1rem' }} title="Referred by partner (Locked)">
                                                        🔒
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div style={{ fontSize: '0.85rem', marginTop: isMobile ? '0px' : '20px' }}>
                                            {isValidatingPromo ? (
                                                <span style={{ color: 'var(--text-secondary)' }}>Validating...</span>
                                            ) : appliedPromo ? (
                                                <span style={{ color: '#10b981', fontWeight: 600 }}>
                                                    ✓ Verified: {Math.round(appliedPromo.discountRate * 100)}% Off ({appliedPromo.partnerName})
                                                </span>
                                            ) : promoError ? (
                                                <span style={{ color: '#ef4444', fontWeight: 600 }}>
                                                    ⚠ {promoError}
                                                </span>
                                            ) : referrerCode ? (
                                                <span style={{ color: '#ef4444', fontWeight: 600 }}>
                                                    ⚠ Invalid Code
                                                </span>
                                            ) : null}
                                        </div>
                                    </div>

                                    {/* Special Instructions Textarea */}
                                    <div className="form-group" style={{ marginBottom: '24px' }}>
                                        <label className="form-label" style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', fontWeight: 600 }}>Special Delivery Instructions (Optional)</label>
                                        <textarea
                                            className="form-input"
                                            rows="3"
                                            placeholder={t('checkout.phNote')}
                                            value={notes}
                                            onChange={(e) => setNotes(e.target.value)}
                                            autocomplete="off"
                                        ></textarea>
                                    </div>

{/* RUO Disclaimer Checkbox */}
                                    <div style={{ marginBottom: '24px', display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                                        <input 
                                            type="checkbox" 
                                            id="ruo-checkbox"
                                            checked={ruoAccepted}
                                            onChange={(e) => setRuoAccepted(e.target.checked)}
                                            style={{ marginTop: '4px', cursor: 'pointer', width: '16px', height: '16px' }}
                                            required 
                                        />
                                        <label htmlFor="ruo-checkbox" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: '1.4', cursor: 'pointer', userSelect: 'none' }}>
                                            {t('checkout.ruoCheckbox')}
                                        </label>
                                    </div>

                                    {/* Quality Refund Guarantee */}
                                    <div style={{
                                        marginTop: '18px',
                                        padding: '10px 0',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '6px',
                                        fontSize: '0.82rem',
                                        fontWeight: 700,
                                        color: 'var(--accent-color)',
                                        textAlign: 'center'
                                    }}>
                                        🛡️ Not 99%+ Pure? Full Refund. Instantly.
                                    </div>

                                    {/* Centered Submit Button */}
                                    <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'center', width: '100%' }}>
                                        <button 
                                            type="submit" 
                                            className="btn btn-primary" 
                                            disabled={isLoadingPayment}
                                            style={{ 
                                                width: '100%', 
                                                maxWidth: '360px', 
                                                height: '52px', 
                                                fontSize: '0.95rem', 
                                                display: 'flex', 
                                                alignItems: 'center', 
                                                justifyContent: 'center',
                                                cursor: isLoadingPayment ? 'not-allowed' : 'pointer',
                                                opacity: isLoadingPayment ? 0.75 : 1
                                            }}
                                        >
                                            {isLoadingPayment ? (
                                                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <span className="spinner-border" style={{ display: 'inline-block', width: '14px', height: '14px', border: '2px solid currentColor', borderRightColor: 'transparent', borderRadius: '50%', animation: 'spin 0.75s linear infinite' }}></span>
                                                    Processing Order...
                                                </span>
                                            ) : (t('checkout.continue'))}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>

                        {/* RIGHT COLUMN: Sticky Order Summary & Price Breakdown */}
                        <div className="checkout-right-summary">
                            <div className="checkout-table-panel" style={{ backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-lg)', border: '1px solid var(--border-color)', padding: '24px', boxShadow: 'var(--shadow-sm)' }}>
                                <div 
                                    className="summary-header"
                                    onClick={() => isMobile && setIsSummaryExpanded(!isSummaryExpanded)}
                                    style={{ 
                                        display: 'flex', 
                                        justifyContent: 'space-between', 
                                        alignItems: 'center', 
                                        borderBottom: '1px solid var(--border-color)', 
                                        paddingBottom: '16px', 
                                        marginBottom: '16px',
                                        cursor: isMobile ? 'pointer' : 'default' 
                                    }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        <span style={{ width: '4px', height: '18px', backgroundColor: '#10b981', borderRadius: '2px', display: 'inline-block' }}></span>
                                        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>
                                            {isMobile ? t('checkout.showSummary') : t('checkout.quoteDetails')}
                                        </h3>
                                    </div>
                                    {isMobile && (
                                        <span style={{ fontSize: '0.85rem', color: '#10b981', fontWeight: 600 }}>
                                            ${finalTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })} {isSummaryExpanded ? '▴' : '▾'}
                                        </span>
                                    )}
                                </div>

                                {/* Render items: Always show on desktop, Collapsible on Mobile */}
                                {(!isMobile || isSummaryExpanded) && (
                                    <div className="summary-items-list" style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '20px' }}>
                                        {cart.map((item, index) => (
                                            <div key={index} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '12px', borderBottom: '1px solid var(--border-color-light, rgba(255,255,255,0.05))' }}>
                                                <div style={{ paddingRight: '12px' }}>
                                                    <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{item.name}</div>
                                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px', display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                                        <span style={{ fontFamily: 'monospace', fontWeight: 600, backgroundColor: 'rgba(16, 185, 129, 0.08)', color: '#10b981', padding: '1px 5px', borderRadius: '3px' }}>
                                                            {getCatNo(item)}
                                                        </span>
                                                        <span>{item.spec}</span>
                                                        <span>{(item.unitWeight || 0.12).toFixed(2)} kg</span>
                                                    </div>
                                                </div>
                                                <div style={{ textAlign: 'right', minWidth: '80px' }}>
                                                    <div style={{ fontWeight: 700, color: '#10b981', fontSize: '0.9rem' }}>
                                                        ${(item.price * item.qty).toFixed(2)}
                                                    </div>
                                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                                                        {item.qty} &times; ${item.price}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* Bill Totals Breakdown Panel */}
                                <div className="table-footer-summary" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                                        <span>Cart Subtotal:</span>
                                        <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>${cartTotalPrice.toFixed(2)}</span>
                                    </div>
                                    {appliedPromo && discountAmount > 0 && (
                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', color: '#10b981' }}>
                                            <span>Promo Discount ({Math.round(appliedPromo.discountRate * 100)}%):</span>
                                            <span style={{ fontWeight: 600 }}>-${discountAmount.toFixed(2)}</span>
                                        </div>
                                    )}
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                                        <span>Total Weight:</span>
                                        <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{totalWeight.toFixed(2)} kg</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                                        <span>Estimated Shipping:</span>
                                        {shippingFee !== null ? (
                                            <div style={{ textAlign: 'right' }}>
                                                <span style={{ color: shippingInfo?.isFreeShipping ? '#10b981' : 'var(--text-primary)', fontWeight: 600 }}>
                                                    {shippingInfo?.isFreeShipping ? 'FREE' : `$${shippingFee.toFixed(2)}`}
                                                </span>
                                                {shippingInfo?.rule && (
                                                    <small style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem', marginTop: '2px' }}>
                                                        {shippingInfo.rule.channelName} (${shippingInfo.rule.basePrice.toFixed(2)} / {shippingInfo.rule.baseWeight}kg + ${shippingInfo.rule.extraPrice.toFixed(2)} / {shippingInfo.rule.extraWeightUnit}kg)
                                                    </small>
                                                )}
                                            </div>
                                        ) : (
                                            <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', textAlign: 'right', maxWidth: '200px' }}>
                                                [Please select country to calculate shipping]
                                            </span>
                                        )}
                                    </div>

                                    {/* Partner Credit Offset Options — balance from D1 */}
                                    {loggedPartner && (
                                        <div style={{
                                            margin: '6px 0',
                                            padding: '12px',
                                            backgroundColor: 'rgba(16, 185, 129, 0.05)',
                                            border: '1px dashed rgba(16, 185, 129, 0.3)',
                                            borderRadius: 'var(--border-radius-md)'
                                        }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <label htmlFor="apply-credit-cb" style={{ fontSize: '0.85rem', color: '#10b981', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                    🎁 Offset with Store Credit
                                                    {partnerBalanceLoaded ? (
                                                        <span>({partnerBalance > 0 ? `$${partnerBalance.toFixed(2)}` : 'No balance'})</span>
                                                    ) : (
                                                        <span style={{ fontSize: '0.75rem', opacity: 0.6 }}>Loading from D1...</span>
                                                    )}
                                                </label>
                                                <input
                                                    type="checkbox"
                                                    id="apply-credit-cb"
                                                    checked={useCredit}
                                                    onChange={(e) => setUseCredit(e.target.checked)}
                                                    disabled={!partnerBalanceLoaded || partnerBalance <= 0}
                                                    style={{ cursor: partnerBalance > 0 ? 'pointer' : 'not-allowed', width: '16px', height: '16px' }}
                                                />
                                            </div>
                                            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                                                {partnerBalanceLoaded
                                                    ? (partnerBalance > 0 ? 'Deduct order using your earned commissions.' : 'Earn commissions first by referring customers.')
                                                    : 'Syncing balance from database...'}
                                            </div>
                                        </div>
                                    )}

                                    {useCredit && creditOffset > 0 && (
                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', color: '#10b981', fontWeight: 600 }}>
                                            <span>Store Credit Applied:</span>
                                            <span>-${creditOffset.toFixed(2)}</span>
                                        </div>
                                    )}

                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '8px', borderTop: '1px dashed var(--border-color)', paddingTop: '16px' }}>
                                        <span>Total Price:</span>
                                        <span style={{ color: '#10b981' }}>${finalTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                    </div>
                )}
            </div>
        </section>

        {/* GAP #34: Cart Merge Dialog */}
        {mergeDialog && (
            <div style={{
                position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
                backgroundColor: 'rgba(15,23,42,0.7)', backdropFilter: 'blur(4px)',
                zIndex: 100000, display: 'flex', alignItems: 'center', justifyContent: 'center',
                padding: '20px'
            }}>
                <div style={{
                    background: 'var(--bg-primary)', borderRadius: 'var(--border-radius-lg)',
                    padding: '32px', maxWidth: '480px', width: '100%',
                    boxShadow: '0 20px 50px rgba(0,0,0,0.3)', border: '1px solid var(--border-color)'
                }}>
                    <h3 style={{ margin: '0 0 8px 0', fontFamily: 'var(--font-heading)', fontSize: '1.3rem' }}>
                        Merge Shopping Carts?
                    </h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '20px', lineHeight: 1.6 }}>
                        You have <strong>{mergeDialog.localItems.length} item(s)</strong> in your
                        current cart and <strong>{mergeDialog.remoteItems.length} item(s)</strong>
                        {' '}from your saved cart. How would you like to proceed?
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <button onClick={mergeDialog.onMerge} className="btn btn-primary" style={{ width: '100%' }}>
                            Merge Both (Keep Higher Qty)
                        </button>
                        <button onClick={mergeDialog.onReplace} className="btn btn-secondary" style={{ width: '100%' }}>
                            Replace with Saved Cart
                        </button>
                        <button onClick={mergeDialog.onKeep} className="btn btn-outline" style={{ width: '100%' }}>
                            Keep Current Cart
                        </button>
                    </div>
                </div>
            </div>
        )}
        </>
    );
}

// PollingPaymentContent — shows pay link + polls every 5s for payment status
function PollingPaymentContent({ orderNumber, finalTotal, payLink, accessToken, onClose, showToast, clearCart }) {
    const [paymentStatus, setPaymentStatus] = useState('polling'); // polling | paid | failed
    const pollRef = useRef(null);

    useEffect(() => {
        let mounted = true;
        const poll = async () => {
            try {
                const res = await fetch(`/api/checkout/status?orderId=${encodeURIComponent(orderNumber)}&accessToken=${encodeURIComponent(accessToken || '')}`);
                const data = await res.json();
                if (!mounted) return;
                if (data.success) {
                    const status = data.order.paymentStatus;
                    if (status === 'Paid' || status === 'Completed') {
                        setPaymentStatus('paid');
                        if (pollRef.current) clearInterval(pollRef.current);
                        // Payment confirmed — clean up the cart (it was kept until now).
                        if (clearCart) clearCart();
                        showToast('✅ Payment received! Thank you.');
                        return;
                    } else if (status === 'Failed' || status === 'Expired' || status === 'Underpaid' || status === 'ManualPending' || status === 'ProofSubmitted' || status === 'ProofRejected') {
                        setPaymentStatus(status.toLowerCase());
                        if (pollRef.current) clearInterval(pollRef.current);
                        return;
                    } else if (status !== 'Pending') {
                        // Unrecognized non-pending status — stop polling and show the status
                        setPaymentStatus(status.toLowerCase());
                        if (pollRef.current) clearInterval(pollRef.current);
                        showToast(`Order status: ${status}`);
                        return;
                    }
                }
            } catch {}
        };

        // Initial check
        poll();
        // Poll every 5 seconds
        pollRef.current = setInterval(poll, 5000);

        return () => {
            mounted = false;
            if (pollRef.current) clearInterval(pollRef.current);
        };
    }, [orderNumber, accessToken, showToast]);

    if (paymentStatus === 'paid') {
        return (
            <div style={{ padding: '36px 24px', textAlign: 'center' }}>
                <div style={{
                    width: '80px', height: '80px', borderRadius: '50%',
                    backgroundColor: 'rgba(16, 185, 129, 0.12)',
                    color: '#10b981', fontSize: '2.8rem',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    margin: '0 auto 20px auto',
                    boxShadow: '0 0 30px rgba(16, 185, 129, 0.2)'
                }}>
                    ✓
                </div>
                <h3 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '10px' }}>
                    🎉 Payment Successful!
                </h3>
                <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '20px' }}>
                    Thank you! Your payment for order <strong style={{ color: 'var(--accent-color)' }}>{orderNumber}</strong> has been confirmed.
                </p>
                <div style={{
                    backgroundColor: 'var(--bg-tertiary)', padding: '16px 20px',
                    borderRadius: 'var(--border-radius-md)', marginBottom: '24px',
                    fontSize: '0.85rem', border: '1px solid var(--border-color)',
                    textAlign: 'left'
                }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Order:</span>
                        <span style={{ fontWeight: 700, color: 'var(--accent-color)', fontFamily: 'monospace' }}>{orderNumber}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Amount Paid:</span>
                        <span style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '1.1rem' }}>${finalTotal?.toFixed(2) || '0.00'} USD</span>
                    </div>
                </div>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '24px', lineHeight: 1.5, maxWidth: '400px', margin: '0 auto 24px auto' }}>
                    📬 Your order is being prepared for shipment. You will receive a tracking number via email once dispatched.
                </p>
                <div style={{ marginBottom: '16px', padding: '16px 18px', backgroundColor: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 'var(--border-radius-md)', textAlign: 'left', maxWidth: '400px', margin: '0 auto 16px auto' }}>
                    <div style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '6px' }}>🙌 Share &amp; earn</div>
                    <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.6, margin: '0 0 10px 0' }}>
                        Refer a friend and you <strong>both</strong> get a discount. Peptide stock moves fast — earn on your network:
                    </p>
                    <a href="/partner" target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block', padding: '9px 18px', fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', backgroundColor: '#f59e0b', borderRadius: 'var(--border-radius-sm)', textDecoration: 'none' }}>
                        Become a Partner &amp; Start Saving →
                    </a>
                </div>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '24px', lineHeight: 1.6 }}>
                    Reorder anytime from our <a href="/products" style={{ color: 'var(--accent-color)', fontWeight: 600, textDecoration: 'none' }}>catalogue</a>. Questions? Reply to your order email or reach support.
                </p>
                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={onClose}
                    style={{ padding: '12px 32px', fontSize: '0.95rem', fontWeight: 700, cursor: 'pointer' }}
                >
                    Continue Browsing
                </button>
            </div>
        );
    }

    if (paymentStatus === 'failed') {
        return (
            <div style={{ padding: '36px 24px', textAlign: 'center' }}>
                <div style={{
                    width: '64px', height: '64px', borderRadius: '50%',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    color: '#ef4444', fontSize: '2.5rem',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    margin: '0 auto 20px auto'
                }}>
                    ✕
                </div>
                <h3 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
                    Payment Failed
                </h3>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '24px' }}>
                    The payment for order <strong>{orderNumber}</strong> was not completed. You can try again or contact support.
                </p>
                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={onClose}
                    style={{ padding: '12px 32px', fontSize: '0.95rem', cursor: 'pointer' }}
                >
                    Close
                </button>
            </div>
        );
    }

    // Handle other non-polling terminal statuses (expired, underpaid, cancelled, refunded, manualpending, proofsubmitted, proofrejected, etc.)
    if (paymentStatus !== 'polling') {
        const statusLabels = {
            'expired': 'Payment Expired',
            'underpaid': 'Payment Underpaid',
            'cancelled': 'Order Cancelled',
            'refunded': 'Order Refunded',
            'manualpending': 'Manual Review Pending',
            'proofsubmitted': 'Proof Submitted',
            'proofrejected': 'Proof Rejected',
        };
        const label = statusLabels[paymentStatus] || `Order Status: ${paymentStatus}`;
        return (
            <div style={{ padding: '36px 24px', textAlign: 'center' }}>
                <div style={{
                    width: '64px', height: '64px', borderRadius: '50%',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    color: '#ef4444', fontSize: '2rem',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    margin: '0 auto 20px auto'
                }}>
                    ⚠
                </div>
                <h3 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
                    {label}
                </h3>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '24px' }}>
                    Order <strong>{orderNumber}</strong> is no longer pending payment. Current status: <strong>{paymentStatus}</strong>.
                </p>
                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={onClose}
                    style={{ padding: '12px 32px', fontSize: '0.95rem', cursor: 'pointer' }}
                >
                    Close
                </button>
            </div>
        );
    }

    // Polling state
    return (
        <div style={{ padding: '36px 24px', textAlign: 'center' }}>
            <div style={{
                width: '64px', height: '64px', borderRadius: '50%',
                backgroundColor: 'rgba(13, 148, 136, 0.1)',
                color: 'var(--accent-color)', fontSize: '1.2rem',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 20px auto',
                border: '2px solid var(--accent-color)'
            }}>
                <span className="spinner-border" style={{ display: 'inline-block', width: '20px', height: '20px', border: '2px solid currentColor', borderRightColor: 'transparent', borderRadius: '50%', animation: 'spin 0.75s linear infinite' }}></span>
            </div>
            <h3 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '12px' }}>
                Payment Required
            </h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '20px', lineHeight: 1.5 }}>
                Your order <strong style={{ color: 'var(--accent-color)' }}>{orderNumber}</strong> is ready for payment.
            </p>
            <div style={{
                backgroundColor: 'var(--bg-tertiary)', padding: '16px 20px',
                borderRadius: 'var(--border-radius-md)', marginBottom: '24px',
                fontSize: '0.85rem', border: '1px solid var(--border-color)',
                textAlign: 'left'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Order:</span>
                    <span style={{ fontWeight: 700, color: 'var(--accent-color)', fontFamily: 'monospace' }}>{orderNumber}</span>
                </div>
                {finalTotal && (
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Amount Due:</span>
                        <span style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '1.1rem' }}>${finalTotal.toFixed(2)} USD</span>
                    </div>
                )}
            </div>
            <a
                href={payLink}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
                style={{
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                    padding: '14px 32px', fontSize: '1rem', fontWeight: 700,
                    borderRadius: 'var(--border-radius-sm)',
                    textDecoration: 'none',
                    boxShadow: '0 4px 16px rgba(13, 148, 136, 0.3)',
                    marginBottom: '16px'
                }}
            >
                🔗 Pay Now via OxaPay
            </a>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.5, maxWidth: '400px', margin: '0 auto' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', marginBottom: '4px' }}>
                    <span className="spinner-border" style={{ display: 'inline-block', width: '10px', height: '10px', border: '2px solid var(--accent-color)', borderRightColor: 'transparent', borderRadius: '50%', animation: 'spin 0.75s linear infinite' }}></span>
                    <span>Waiting for payment confirmation...</span>
                </div>
                <p style={{ margin: '0' }}>Auto-detects payment every 5 seconds. The page will update automatically once confirmed.</p>
            </div>
        </div>
    );
}
