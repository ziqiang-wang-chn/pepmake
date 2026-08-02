import React, { useState, useRef, useEffect } from 'react';
import { Link, useSearchParams, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useI18n } from '../i18n';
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
    const [manualPaymentSubmitted, setManualPaymentSubmitted] = useState(false);
    const [cryptoHelpOpen, setCryptoHelpOpen] = useState(false);
    const [uploadingProof, setUploadingProof] = useState(false);
    const [proofFiles, setProofFiles] = useState([]);
    const [proofNote, setProofNote] = useState('');
    const [transferAmount, setTransferAmount] = useState('');
    const [transactionRef, setTransactionRef] = useState('');
    const [isLoadingPayment, setIsLoadingPayment] = useState(false);
    const checkoutAttemptRef = useRef(crypto.randomUUID());
    const [siteConfig, setSiteConfig] = useState(null);

    useEffect(() => {
        cartRef.current = cart;
    }, [cart]);

    // Load public site configuration (Wise/PayPal receiving details are
    // stored in D1 site_config, never hardcoded in the frontend).
    useEffect(() => {
        fetch('/api/site-config')
            .then(res => res.json())
            .then(data => {
                if (data && data.success) setSiteConfig(data.config || {});
            })
            .catch(() => {});
    }, []);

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
                        const isManual = data.order.paymentMethod === 'Wise' || data.order.paymentMethod === 'PayPal';
                        const confirmed = data.order.paymentStatus === 'Paid' || data.order.paymentStatus === 'Completed';
                        if (isManual && data.order.paymentStatus === 'ProofSubmitted') setManualPaymentSubmitted(true);
                        setPaymentConfirmed(confirmed);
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
        if (pendingRecovery.paymentStatus === 'ProofSubmitted') setManualPaymentSubmitted(true);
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
                        const isManual = data.order.paymentMethod === 'Wise' || data.order.paymentMethod === 'PayPal';
                        const confirmed = data.order.paymentStatus === 'Paid' || data.order.paymentStatus === 'Completed';
                        if (isManual && data.order.paymentStatus === 'ProofSubmitted') setManualPaymentSubmitted(true);
                        setPaymentConfirmed(confirmed);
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
                    } else if (o.paymentStatus === 'ProofSubmitted') {
                        setManualPaymentSubmitted(true);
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
                    })
                });
            } catch {}
        }, 1500);

        return () => clearTimeout(timer);
    }, [selectedCountry, appliedPromo, email, name, referrerCode]);

    const handleUploadProof = async () => {
        if (proofFiles.length === 0) { showToast('Please select at least one payment proof image.'); return; }
        setUploadingProof(true);
        try {
            const formData = new FormData();
            formData.append('orderNumber', orderId);
            for (const file of proofFiles) {
                formData.append('proof', file);
            }
            formData.append('note', proofNote);
            formData.append('transferAmount', transferAmount);
            formData.append('transactionRef', transactionRef);
            const res = await fetch('/api/checkout/upload-proof', {
                method: 'POST', body: formData, credentials: 'same-origin',
            });
            const data = await res.json();
            if (data.success) {
                setManualPaymentSubmitted(true);
                // Update localStorage recovery with new status
                try {
                    const saved = JSON.parse(localStorage.getItem('pepmake_active_order') || 'null');
                    if (saved) { saved.status = 'ProofSubmitted'; localStorage.setItem('pepmake_active_order', JSON.stringify(saved)); }
                } catch {}
                showToast('Payment proof submitted! We will review and confirm your order shortly.');
            } else {
                showToast(data.error || 'Failed to upload proof.');
            }
        } catch {
            showToast('Network error while uploading proof.');
        } finally {
            setUploadingProof(false);
        }
    };

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        if (!selectedCountry) {
            showToast("Please select your shipping destination from the list!");
            return;
        }
        if (!ruoAccepted) {
            showToast("You must accept the Research Use Only agreement before submitting!");
            return;
        }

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
                paymentMethod: selectedPaymentMethod,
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
                clearCart();
                setIsLoadingPayment(false);
                setRedirectingModal(null);
                showToast("Order submitted successfully!");
                return;
            }

            // Manual payment (Wise/PayPal): no payLink, show instructions + proof upload
            if (submitData.paymentMethod === 'Wise' || submitData.paymentMethod === 'PayPal') {
                setOrderId(randId);
                setOrderInfo({ finalTotal: backendTotal, paymentMethod: submitData.paymentMethod });
                setIsSubmitted(true);
                setManualPaymentSubmitted(false);
                // Persist to localStorage for page refresh recovery
                const recovery = { orderId: randId, paymentMethod: submitData.paymentMethod, finalTotal: backendTotal, accessToken: submitData.manualAccessToken || '', timestamp: Date.now() };
                localStorage.setItem('pepmake_active_order', JSON.stringify(recovery));
                // Update browser URL so refresh + email link both work
                if (submitData.manualAccessToken) {
                    const newUrl = `${window.location.pathname}?orderId=${encodeURIComponent(randId)}&action=manual&accessToken=${encodeURIComponent(submitData.manualAccessToken)}`;
                    window.history.replaceState(null, '', newUrl);
                }
                clearCart();
                setIsLoadingPayment(false);
                setRedirectingModal(null);
                return;
            }

            if (!submitData.payLink) {
                showToast('Order saved, but the payment link could not be created. Please retry.');
                setIsLoadingPayment(false);
                setRedirectingModal(null);
                return;
            }

            // Show payment modal with 5-second polling
            clearCart();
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

    if (isSubmitted) {
        const effectiveMethod = selectedPaymentMethod || orderInfo?.paymentMethod || 'OxaPay';
        const isManual = effectiveMethod === 'Wise' || effectiveMethod === 'PayPal';

        // Manual payment — show proof upload UI
        if (isManual && !manualPaymentSubmitted && !paymentConfirmed) {
            return (
                <section className="page-hero" style={{ padding: '80px 16px 60px 16px', minHeight: '60vh' }}>
                    <div style={{ maxWidth: '520px', margin: '0 auto', textAlign: 'center' }}>
                        <div style={{ fontSize: '3rem', marginBottom: '12px' }}>📤</div>
                        <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>Upload Your Payment Proof</h2>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '24px' }}>
                            Order <strong style={{ color: 'var(--accent-color)' }}>{orderId}</strong> has been saved.
                            Complete your {selectedPaymentMethod} payment, then upload the proof below.
                        </p>

                        {selectedPaymentMethod === 'Wise' ? (
                            <div style={{ padding: '20px', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)', textAlign: 'left', marginBottom: '20px', fontSize: '0.85rem', lineHeight: 1.6, color: 'var(--text-secondary)' }}>
                                <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: '10px' }}>💱 Wise Transfer Details</strong>
                                {siteConfig?.WISE_PAY_LINK && (
                                    <a href={siteConfig.WISE_PAY_LINK} target="_blank" rel="noopener noreferrer" style={{ display: 'block', marginBottom: '14px', padding: '11px 14px', backgroundColor: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.4)', borderRadius: 'var(--border-radius-sm)', color: 'var(--accent-color)', fontWeight: 700, fontSize: '0.85rem', textAlign: 'center', textDecoration: 'none' }}>
                                        💱 Pay via Wise Payment Link ↗
                                    </a>
                                )}
                                {[
                                    siteConfig?.WISE_ACCOUNT_HOLDER ? { label: 'Account Holder', value: siteConfig.WISE_ACCOUNT_HOLDER } : null,
                                    siteConfig?.WISE_IBAN ? { label: 'IBAN', value: siteConfig.WISE_IBAN } : null,
                                    siteConfig?.WISE_BIC ? { label: 'BIC/SWIFT', value: siteConfig.WISE_BIC } : null,
                                    { label: 'Amount', value: `${orderInfo?.finalTotal || '—'} USD` },
                                ].filter(Boolean).map(row => (
                                    <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid var(--border-color)' }}>
                                        <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>{row.label}:</span>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <strong style={{ fontSize: '0.85rem' }}>{row.value}</strong>
                                            <button onClick={() => { navigator.clipboard.writeText(row.value); showToast(`${row.label} copied!`); }}
                                                style={{ padding: '2px 8px', fontSize: '0.7rem', cursor: 'pointer', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: '3px', color: 'var(--text-secondary)' }}>📋</button>
                                        </div>
                                    </div>
                                ))}
                                {!siteConfig?.WISE_PAY_LINK && !siteConfig?.WISE_ACCOUNT_HOLDER && !siteConfig?.WISE_IBAN && !siteConfig?.WISE_BIC && (
                                    <div style={{ marginTop: '10px', padding: '10px 12px', backgroundColor: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 'var(--border-radius-sm)', fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                                        {siteConfig ? 'Payment details unavailable — please contact support.' : 'Loading payment details…'}
                                    </div>
                                )}
                                <div style={{ marginTop: '10px', color: '#ef4444', fontWeight: 600, fontSize: '0.8rem' }}>⚠ Ref: Your name &amp; address only — no product names</div>
                            </div>
                        ) : (
                            <div style={{ padding: '20px', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)', textAlign: 'left', marginBottom: '20px', fontSize: '0.85rem', lineHeight: 1.6, color: 'var(--text-secondary)' }}>
                                <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: '10px' }}>🅿️ PayPal Transfer Details</strong>
                                {[
                                    siteConfig?.PAYPAL_ACCOUNT ? { label: 'Send to', value: siteConfig.PAYPAL_ACCOUNT } : null,
                                    { label: 'Amount', value: `${orderInfo?.finalTotal || '—'} USD` },
                                ].filter(Boolean).map(row => (
                                    <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid var(--border-color)' }}>
                                        <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>{row.label}:</span>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <strong style={{ fontSize: '0.85rem' }}>{row.value}</strong>
                                            <button onClick={() => { navigator.clipboard.writeText(row.value); showToast(`${row.label} copied!`); }}
                                                style={{ padding: '2px 8px', fontSize: '0.7rem', cursor: 'pointer', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: '3px', color: 'var(--text-secondary)' }}>📋</button>
                                        </div>
                                    </div>
                                ))}
                                {!siteConfig?.PAYPAL_ACCOUNT && (
                                    <div style={{ marginTop: '10px', padding: '10px 12px', backgroundColor: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 'var(--border-radius-sm)', fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                                        {siteConfig ? 'Payment details unavailable — please contact support.' : 'Loading payment details…'}
                                    </div>
                                )}
                                <div style={{ marginTop: '10px', padding: '10px 12px', backgroundColor: 'rgba(100, 116, 139, 0.08)', borderRadius: 'var(--border-radius-sm)', fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                                    ℹ️ The amount above includes a <strong>5% processing fee</strong> collected by the PayPal platform, not by PEPMAKE.
                                </div>
                                <div style={{ marginTop: '10px', color: '#ef4444', fontWeight: 600, fontSize: '0.8rem' }}>⚠ Ref: Your name &amp; address only — no product names</div>
                            </div>
                        )}

                                                <div style={{ padding: '16px', backgroundColor: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: 'var(--border-radius-sm)', fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '20px', lineHeight: 1.6 }}>
                            ?? {t('checkout.refCodeHint', { order: orderId || 'PM-XXXXXXXX' })}
                            <br />
                            ?? {t('checkout.refNoProducts')}
                        </div>

<div style={{ padding: '16px', backgroundColor: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 'var(--border-radius-sm)', fontSize: '0.78rem', color: '#ef4444', marginBottom: '20px', lineHeight: 1.5 }}>
                            ⚠️ <strong>You may write your name and shipping address.</strong> Do NOT write peptide, Tirzepatide, BPC-157, or any chemical names. Your shipping address is on file in this order — no need to repeat it in the payment. Your order number is sufficient for matching.
                        </div>

                        {/* Quick Copy for Payment Note */}
                        <div style={{ padding: '16px', backgroundColor: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.25)', borderRadius: 'var(--border-radius-sm)', textAlign: 'left', marginBottom: '20px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                <strong style={{ fontSize: '0.85rem', color: '#10b981' }}>📋 Copy for Payment Note</strong>
                                <button
                                    onClick={() => {
                                        const text = [
                                            name,
                                            address,
                                            `${postcode} ${selectedCountry?.name || selectedCountry?.code || ''}`,
                                            `Order: ${orderId}`,
                                        ].filter(Boolean).join('\n');
                                        navigator.clipboard.writeText(text);
                                        showToast('Payment note copied!');
                                    }}
                                    className="btn btn-sm"
                                    style={{ padding: '4px 12px', fontSize: '0.75rem', fontWeight: 600, color: '#10b981', border: '1px solid #10b981', borderRadius: '4px', cursor: 'pointer', background: 'transparent' }}
                                >📋 Copy</button>
                            </div>
                            <code style={{ display: 'block', padding: '8px 12px', backgroundColor: 'var(--bg-primary)', borderRadius: '4px', fontSize: '0.78rem', fontFamily: 'monospace', color: 'var(--text-secondary)', whiteSpace: 'pre-wrap', lineHeight: 1.4 }}>
                                {[name, address, `${postcode} ${selectedCountry?.name || selectedCountry?.code || ''}`, `Order: ${orderId}`].filter(Boolean).join('\n') || '(Fill form fields above first)'}
                            </code>
                        </div>

                        {/* Multi-File Upload Zone */}
                        <div
                            className="proof-upload-zone"
                            onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('drag-active'); }}
                            onDragLeave={(e) => { e.currentTarget.classList.remove('drag-active'); }}
                            onDrop={(e) => {
                                e.preventDefault();
                                e.currentTarget.classList.remove('drag-active');
                                const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/') || f.type === 'application/pdf');
                                setProofFiles(prev => [...prev, ...files]);
                            }}
                            style={{ padding: '30px 20px', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-md)', border: '2px dashed var(--border-color)', marginBottom: '16px', textAlign: 'center', cursor: 'pointer', transition: 'border-color 0.2s' }}
                            onClick={() => document.getElementById('proof-file-input').click()}
                        >
                            <input
                                id="proof-file-input"
                                type="file"
                                accept="image/*,.pdf"
                                multiple
                                onChange={(e) => {
                                    const files = Array.from(e.target.files || []);
                                    setProofFiles(prev => [...prev, ...files]);
                                }}
                                style={{ display: 'none' }}
                            />
                            <div style={{ fontSize: '2rem', marginBottom: '8px' }}>📸</div>
                            <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)', marginBottom: '6px' }}>
                                Upload a screenshot of your <strong style={{ color: '#10b981' }}>successful payment confirmation</strong>
                            </div>
                            <div style={{ fontSize: '0.8rem', color: '#f59e0b', fontWeight: 600, marginBottom: '4px', padding: '6px 10px', backgroundColor: 'rgba(245,158,11,0.08)', borderRadius: '4px', display: 'inline-block' }}>
                                ⚠️ Please include the full payment success page showing the amount, date, and transaction ID
                            </div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '6px' }}>PNG, JPG, PDF — up to 10MB each</div>
                        </div>

                        {/* File List */}
                        {proofFiles.length > 0 && (
                            <div style={{ marginBottom: '16px' }}>
                                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '8px' }}>
                                    {proofFiles.length} file{proofFiles.length > 1 ? 's' : ''} selected:
                                </div>
                                {proofFiles.map((f, i) => (
                                    <div key={i} className="proof-file-item" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', backgroundColor: 'var(--bg-secondary)', borderRadius: '4px', border: '1px solid var(--border-color)', marginBottom: '4px', fontSize: '0.82rem' }}>
                                        <span style={{ color: 'var(--text-primary)' }}>
                                            {f.type.startsWith('image/') ? '🖼️' : '📄'} {f.name}
                                            <span style={{ color: 'var(--text-muted)', marginLeft: '8px' }}>({(f.size / 1024).toFixed(0)} KB)</span>
                                        </span>
                                        <button
                                            onClick={() => setProofFiles(prev => prev.filter((_, j) => j !== i))}
                                            style={{ padding: '2px 8px', fontSize: '0.7rem', cursor: 'pointer', background: 'transparent', border: '1px solid #ef4444', borderRadius: '3px', color: '#ef4444' }}
                                        >✕</button>
                                    </div>
                                ))}
                            </div>
                        )}

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                            <div>
                                <label style={{ display: 'block', fontWeight: 600, fontSize: '0.82rem', marginBottom: '6px', color: 'var(--text-secondary)' }}>Amount Sent (optional)</label>
                                <input type="number" step="0.01" placeholder="e.g. 105.00" value={transferAmount}
                                    onChange={(e) => setTransferAmount(e.target.value)}
                                    style={{ width: '100%', padding: '10px', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)', fontSize: '0.85rem' }} />
                            </div>
                            <div>
                                <label style={{ display: 'block', fontWeight: 600, fontSize: '0.82rem', marginBottom: '6px', color: 'var(--text-secondary)' }}>Transaction Ref (optional)</label>
                                <input type="text" placeholder="e.g. WISE-12345678" value={transactionRef}
                                    onChange={(e) => setTransactionRef(e.target.value)}
                                    style={{ width: '100%', padding: '10px', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)', fontSize: '0.85rem' }} />
                            </div>
                        </div>

                        <div className="form-group" style={{ marginBottom: '16px' }}>
                            <textarea className="form-input" rows="2" placeholder="Additional note (optional)" value={proofNote}
                                onChange={(e) => setProofNote(e.target.value)}
                                style={{ width: '100%', padding: '10px', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)', fontSize: '0.85rem' }} />
                        </div>

                        <button onClick={handleUploadProof} disabled={uploadingProof} className="btn btn-primary"
                            style={{
                                width: '100%', height: '48px', fontSize: '0.95rem',
                                position: 'relative', overflow: 'hidden',
                                transition: 'all 0.3s ease'
                            }}>
                            {uploadingProof ? (
                                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
                                    <span className="upload-spinner" style={{
                                        display: 'inline-block', width: '18px', height: '18px',
                                        border: '2.5px solid rgba(255,255,255,0.3)',
                                        borderTopColor: '#fff', borderRadius: '50%',
                                        animation: 'spin 0.7s linear infinite'
                                    }} />
                                    Uploading & Securing...
                                </span>
                            ) : (
                                '📤 Submit Payment Proof'
                            )}
                        </button>

                        <button
                            onClick={() => {
                                localStorage.removeItem('pepmake_active_order');
                                setIsSubmitted(false);
                                setManualPaymentSubmitted(false);
                                setOrderId('');
                                setOrderInfo(null);
                            }}
                            style={{
                                width: '100%',
                                marginTop: '12px',
                                padding: '10px 24px',
                                fontSize: '0.85rem',
                                fontWeight: 600,
                                borderRadius: 'var(--border-radius-sm)',
                                border: '1px solid var(--border-color)',
                                backgroundColor: 'var(--bg-secondary)',
                                color: 'var(--text-primary)',
                                cursor: 'pointer'
                            }}
                        >
                            🛒 Place a New Order
                        </button>
                    </div>
                </section>
            );
        }

        // Manual payment proof submitted or order already in ProofSubmitted state
        if (isManual && (manualPaymentSubmitted || orderInfo?.paymentStatus === 'ProofSubmitted') && !paymentConfirmed) {
            return (
                <section className="page-hero" style={{ padding: '80px 16px 60px 16px', minHeight: '60vh' }}>
                    <div style={{ maxWidth: '480px', margin: '0 auto', textAlign: 'center' }}>
                        <div style={{ fontSize: '3rem', marginBottom: '12px' }}>✅</div>
                        <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>Proof Submitted — Awaiting Confirmation</h2>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '16px' }}>
                            We've received your payment proof for order <strong style={{ color: 'var(--accent-color)' }}>{orderId}</strong>.
                            Our team will review it within <strong>1-4 hours</strong>. You'll receive a confirmation email once approved.
                        </p>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                            Order saved — you can close this page. Check your email for updates.
                        </p>
                        <button
                            onClick={() => {
                                localStorage.removeItem('pepmake_active_order');
                                setIsSubmitted(false);
                                setManualPaymentSubmitted(false);
                                setOrderId('');
                                setOrderInfo(null);
                            }}
                            style={{
                                marginTop: '24px',
                                padding: '10px 24px',
                                fontSize: '0.85rem',
                                fontWeight: 600,
                                borderRadius: 'var(--border-radius-sm)',
                                border: '1px solid var(--border-color)',
                                backgroundColor: 'var(--bg-secondary)',
                                color: 'var(--text-primary)',
                                cursor: 'pointer'
                            }}
                        >
                            🛒 Place a New Order
                        </button>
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

                /* Proof upload zone animations */
                .proof-upload-zone {
                    transition: border-color 0.25s ease, background-color 0.25s ease, transform 0.2s ease;
                }
                .proof-upload-zone.drag-active {
                    border-color: #10b981 !important;
                    background-color: rgba(16, 185, 129, 0.06) !important;
                    transform: scale(1.01);
                }
                .proof-file-item {
                    animation: fileSlideIn 0.3s ease both;
                }
                @keyframes fileSlideIn {
                    from { opacity: 0; transform: translateY(-8px); }
                    to   { opacity: 1; transform: translateY(0); }
                }
                .upload-spinner {
                    display: inline-block;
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
                                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>Shipping Address & Contact Information</h3>
                                </div>

                                <form className="inquiry-form" onSubmit={handleFormSubmit}>
                                    <div className="form-row" style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                                        <div className="form-group">
                                            <label className="form-label" style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', fontWeight: 600 }}>Full Name / Institution Name</label>
                                            <input
                                                type="text"
                                                className="form-input"
                                                placeholder="E.g., Dr. Jane Smith or Lab Name"
                                                value={name}
                                                onChange={(e) => setName(e.target.value)}
                                                required
                                                autocomplete="name"
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label" style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', fontWeight: 600 }}>Email Address</label>
                                            <input
                                                type="email"
                                                className="form-input"
                                                placeholder="E.g., jane@laboratory.com"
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
                                            <label className="form-label" style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', fontWeight: 600 }}>Phone Number</label>
                                            <input
                                                type="tel"
                                                className="form-input"
                                                placeholder="E.g., +1 (555) 0199"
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
                                                    placeholder="📍 Please select or search your destination country..."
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
                                            <label className="form-label" style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', fontWeight: 600 }}>Postal / Zip Code</label>
                                            <input
                                                type="text"
                                                className="form-input"
                                                placeholder="E.g., 90210"
                                                value={postcode}
                                                onChange={(e) => setPostcode(e.target.value)}
                                                required
                                                autocomplete="postal-code"
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label" style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', fontWeight: 600 }}>Detailed Delivery Address</label>
                                            <input
                                                type="text"
                                                className="form-input"
                                                placeholder="Street Address, Suite, City, State/Province"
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
                                            <label className="form-label" style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', fontWeight: 600 }}>Referral / Promo Code</label>
                                            <div style={{ position: 'relative' }}>
                                                <input
                                                    type="text"
                                                    className="form-input"
                                                    placeholder="Enter promo code"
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
                                            placeholder="E.g., Stealth packaging requests, split deliveries, custom labeling declarations, etc."
                                            value={notes}
                                            onChange={(e) => setNotes(e.target.value)}
                                            autocomplete="off"
                                        ></textarea>
                                    </div>

                                    {/* Payment Method Selector */}
                                    <div className="form-group" style={{ marginBottom: '20px' }}>
                                        <label className="form-label" style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', fontWeight: 600 }}>{t('checkout.paymentMethodLabel')}</label>
                                        <div style={{ display: 'flex', gap: '10px' }}>
                                            {['OxaPay','Wise','PayPal'].map(m => (
                                                <label key={m} style={{
                                                    flex: 1, padding: '12px', textAlign: 'center',
                                                    border: `2px solid ${selectedPaymentMethod === m ? '#10b981' : 'var(--border-color)'}`,
                                                    borderRadius: 'var(--border-radius-sm)',
                                                    backgroundColor: selectedPaymentMethod === m ? 'rgba(16,185,129,0.08)' : 'var(--bg-secondary)',
                                                    cursor: 'pointer', fontWeight: 600, fontSize: '0.82rem',
                                                    color: selectedPaymentMethod === m ? '#10b981' : 'var(--text-secondary)',
                                                    transition: 'all 0.2s'
                                                }}>
                                                    <input type="radio" name="paymentMethod" value={m}
                                                        checked={selectedPaymentMethod === m}
                                                        onChange={() => setSelectedPaymentMethod(m)}
                                                        style={{ display: 'none' }} />
                                                    {m === 'OxaPay' ? '₿ Crypto' : m === 'Wise' ? '💱 Wise' : '🅿️ PayPal (+5% platform fee)'}
                                                </label>
                                            ))}
                                        </div>
                                        {(selectedPaymentMethod === 'Wise' || selectedPaymentMethod === 'PayPal') && (
                                            <div style={{ marginTop: '10px', padding: '12px 14px', backgroundColor: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 'var(--border-radius-sm)', fontSize: '0.78rem', color: '#ef4444', lineHeight: 1.5 }}>
                                                ⚠️ <strong>You may include your name and shipping address for order matching.</strong> Your shipping address will be taken from this order form. Do <strong>NOT</strong> mention peptide, research chemicals, Tirzepatide, or any product names — this will cause the payment to be rejected or the account to be frozen. Your order number <strong>{orderId || 'will be shown after submission'}</strong> is sufficient for identification.
                                            </div>
                                        )}
                                    </div>

                                                                            {selectedPaymentMethod === 'OxaPay' && (
                                            <div style={{ marginTop: '12px', padding: '14px 16px', backgroundColor: 'rgba(13,148,136,0.06)', border: '1px solid rgba(13,148,136,0.25)', borderRadius: 'var(--border-radius-sm)' }}>
                                                <button type="button" onClick={() => setCryptoHelpOpen(o => !o)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: '0.85rem', color: 'var(--accent-color)', width: '100%', textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                    <span>? {t('checkout.cryptoHow')}</span>
                                                    <span>{cryptoHelpOpen ? '?' : '+'}</span>
                                                </button>
                                                {cryptoHelpOpen && (
                                                    <>
                                                        <ol style={{ margin: '10px 0 0 0', paddingLeft: '18px', fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.8 }}>
                                                            <li>{t('checkout.cryptoStep1')}</li>
                                                            <li>{t('checkout.cryptoStep2')}</li>
                                                            <li>{t('checkout.cryptoStep3')}</li>
                                                        </ol>
                                                        <p style={{ margin: '10px 0 0 0', fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>{t('checkout.cryptoNote')}</p>
                                                        <p style={{ margin: '6px 0 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>?? {t('checkout.cryptoSupport')}</p>
                                                    </>
                                                )}
                                            </div>
                                        )}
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
                                            ) : selectedPaymentMethod === 'OxaPay' ? (
                                                "Submit & Pay with Crypto"
                                            ) : selectedPaymentMethod === 'Wise' ? (
                                                "Submit & Pay with Wise"
                                            ) : (
                                                "Submit & Pay with PayPal"
                                            )}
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
                                            {isMobile ? 'Show Order Summary' : 'Quote Details'}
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
function PollingPaymentContent({ orderNumber, finalTotal, payLink, accessToken, onClose, showToast }) {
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
