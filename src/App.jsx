import React, { useState, useEffect, Suspense, lazy, useRef, useCallback } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import Header from './components/Header';
import Footer from './components/Footer';
import CookieConsent from './components/CookieConsent';
import AgeGate from './components/AgeGate';
import { SUPPORT_EMAIL } from './config/contactConfig';
import { localePath, stripLocale } from './config/locales';
import { useI18n } from './i18n';
import Home from './pages/Home';
import { formatMoney } from './data/productDetails.js';

const SITE_URL = 'https://pepmake.com';

// localStorage throws when storage is disabled (Safari private mode, policy
// blocks). Every read/write goes through this shim so the app still renders.
const storage = {
    get(key) { try { return window.localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { window.localStorage.setItem(key, value); } catch { /* ignored */ } },
    remove(key) { try { window.localStorage.removeItem(key); } catch { /* ignored */ } },
};

// Lazy-loaded page components (code-split per route)
// Note: Home is intentionally eager (landing page) to avoid a Suspense fallback
// paint + re-render that pushes the footer down (causes CLS) and delays LCP.
const LazyProducts = lazy(() => import('./pages/Products'));
const Custom = lazy(() => import('./pages/Custom'));
const Quality = lazy(() => import('./pages/Quality'));
const Contact = lazy(() => import('./pages/Contact'));
const LazyFaq = lazy(() => import('./pages/Faq'));
const Checkout = lazy(() => import('./pages/Checkout'));
const PartnerDashboard = lazy(() => import('./pages/Affiliate'));
const Terms = lazy(() => import('./pages/Terms'));
const Privacy = lazy(() => import('./pages/Privacy'));
const Shipping = lazy(() => import('./pages/Shipping'));
const AfterSales = lazy(() => import('./pages/AfterSales'));
const Feedback = lazy(() => import('./pages/Feedback'));
const PartnerSignup = lazy(() => import('./pages/PartnerSignup'));
const Admin = lazy(() => import('./pages/Admin'));
const Quote = lazy(() => import('./components/AdminQuote'));
const CustomerQuote = lazy(() => import('./pages/Quote'));
const ArticleEditor = lazy(() => import('./pages/ArticleEditor'));
const ArticlePreview = lazy(() => import('./pages/ArticleEditor').then(module => ({ default: module.ArticlePreview })));
const LazyBlog = lazy(() => import('./pages/Blog'));
const About = lazy(() => import('./pages/About'));
const CategoryPage = lazy(() => import('./pages/CategoryPage'));
const NotFound = lazy(() => import('./pages/NotFound'));

function AppRoutes({ addToCart, cart, cartTotalPrice, clearCart, restoreCart, showToast, checkoutNow, initialPage, initialProducts }) {
    const { search, hash } = useLocation();
    const signupDestination = { pathname: '/signup', search, hash };
    const Blog = initialPage?.name === 'blog' ? initialPage.Component : LazyBlog;
    const Faq = initialPage?.name === 'faq' ? initialPage.Component : LazyFaq;
    const Products = initialPage?.name === 'products' ? initialPage.Component : LazyProducts;
    return (
        <Suspense fallback={<div style={{ minHeight: '60vh' }} />}>
            <Routes>
                <Route path="/" element={<Home addToCart={addToCart} showToast={showToast} checkoutNow={checkoutNow} />} />
                <Route path="/quote" element={<CustomerQuote />} />
                <Route path="/products" element={<Products initialProducts={initialProducts} addToCart={addToCart} showToast={showToast} checkoutNow={checkoutNow} />} />
                <Route path="/products/:productId" element={<Products initialProducts={initialProducts} addToCart={addToCart} showToast={showToast} checkoutNow={checkoutNow} />} />
                <Route path="/custom" element={<Custom />} />
                <Route path="/quality" element={<Quality />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/faq" element={<Faq />} />
                <Route path="/checkout" element={<Checkout cart={cart} cartTotalPrice={cartTotalPrice} clearCart={clearCart} restoreCart={restoreCart} showToast={showToast} />} />
                <Route path="/partner" element={<PartnerDashboard showToast={showToast} />} />
                <Route path="/signup" element={<PartnerSignup showToast={showToast} />} />
                {/* #5: legacy signup aliases. Direct access is 301'd to /signup by the
                    edge middleware; these client-side redirects cover in-app navigation. */}
                <Route path="/partner-signup" element={<Navigate to={signupDestination} replace />} />
                <Route path="/partner/signup" element={<Navigate to={signupDestination} replace />} />
                <Route path="/terms" element={<Terms />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/shipping" element={<Shipping />} />
                <Route path="/after-sales" element={<AfterSales />} />
                <Route path="/feedback" element={<Feedback />} />
                <Route path="/bossx" element={<Admin />} />
                <Route path="/blogadm" element={<ArticleEditor />} />
                <Route path="/blogadm/preview" element={<ArticlePreview />} />
                <Route path="/blog" element={<Blog />} />
                <Route path="/blog/:slug" element={<Blog />} />
                <Route path="/about" element={<About />} />
                <Route path="/category/:category" element={<CategoryPage />} />
                {/* #7: unknown paths render a real 404 page (noindex) instead of the homepage. */}
                <Route path="*" element={<NotFound />} />
            </Routes>
        </Suspense>
    );
}

function App({ initialPage, initialProducts }) {
    const location = useLocation();
    const navigate = useNavigate();
    const { lang, t } = useI18n();

    // Parse referral code if present in URL search params
    useEffect(() => {
        const getRefFromUrl = () => {
            // Parse ref from both query string and hash fragment (hash-based routing)
            const searchParams = new URLSearchParams(window.location.search);
            let refCode = searchParams.get('ref');

            if (!refCode && window.location.hash) {
                const hashQuery = window.location.hash.split('?')[1];
                if (hashQuery) {
                    const hashParams = new URLSearchParams(hashQuery);
                    refCode = hashParams.get('ref');
                }
            }

            if (refCode) {
                const cleanCode = refCode.toUpperCase().trim().replace(/[^A-Z0-9-]/g, '').slice(0, 50);
                if (cleanCode.length >= 2) {
                    // Validate ref code against server before storing
                    fetch(`/api/checkout/validate-code?code=${encodeURIComponent(cleanCode)}`)
                        .then(res => res.json())
                        .then(data => {
                            if (data.success && data.valid) {
                                storage.set('pepmake_ref', cleanCode);
                            } else {
                                storage.remove('pepmake_ref');
                            }
                        })
                        .catch(() => {
                            console.warn('Unable to validate referral code — skipping');
                        });
                }

                // Track click in D1 backend — once per session per code
                const sessionKey = `pepmake_click_tracked_${cleanCode}`;
                if (!sessionStorage.getItem(sessionKey)) {
                    sessionStorage.setItem(sessionKey, 'true');
                    fetch('/api/partner/track-click', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ refCode: cleanCode })
                    }).catch(err => console.error("Track click error:", err));
                }
            }
        };

        getRefFromUrl();
    }, [location.search]);

    // Scroll to top on route change to prevent landing at bottom of new page
    useEffect(() => {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }, [location.pathname]);

    // Theme State
    const [theme, setTheme] = useState(() => {
        return storage.get('pepmake_theme') || 'light';
    });

    useEffect(() => {
        document.body.classList.toggle('dark-theme', theme === 'dark');
        storage.set('pepmake_theme', theme);
    }, [theme]);

    const toggleTheme = () => {
        setTheme(prev => prev === 'light' ? 'dark' : 'light');
    };

    // Cart state is hydrated from D1. The anonymous cart identity lives in an HttpOnly cookie.
    const [cart, setCart] = useState([]);
    const [cartLoaded, setCartLoaded] = useState(false);
    // Mirror the server version in a ref: a second cart mutation can fire before
    // React re-renders, and sending a stale version made /api/cart/sync answer
    // 409 and merge the quantity back down.
    const cartVersionRef = useRef(0);
    const applyCartVersion = (value) => {
        const next = Number(value || 0);
        cartVersionRef.current = next;
    };
    const quoteHandoffApplied = useRef(false);
    const restoreCart = useCallback((items) => {
        if (Array.isArray(items)) setCart(items);
    }, []);

    // Load cart from D1 on mount. A quote can hand its confirmed lines straight
    // to this page through sessionStorage so /checkout opens already populated.
    useEffect(() => {
        if (quoteHandoffApplied.current) return;
        try {
            const handoff = JSON.parse(sessionStorage.getItem('pepmake_quote_handoff') || 'null');
            sessionStorage.removeItem('pepmake_quote_handoff');
            if (handoff?.v === 1 && Array.isArray(handoff.items) && handoff.items.length) {
                quoteHandoffApplied.current = true;
                setCart(handoff.items);
                applyCartVersion(Number.isInteger(handoff.version) ? handoff.version : 0);
                setCartLoaded(true);
                return;
            }
        } catch {}
        const legacySession = storage.get('pepmake_cart_session');
        const headers = legacySession ? { 'X-Legacy-Cart-Session': legacySession } : undefined;
        fetch('/api/cart', { headers })
            .then(res => res.json())
            .then(data => {
                if (data.success && Array.isArray(data.items)) {
                    setCart(data.items);
                    applyCartVersion(Number(data.version || 0));
                    storage.remove('pepmake_cart_session');
                }
                setCartLoaded(true);
            })
            .catch(() => setCartLoaded(true));
    }, []);

    // Sync cart to D1 on every change (debounced 300ms)
    const initialLoadRef = useRef(true);
    useEffect(() => {
        if (!cartLoaded) return;
        // Skip first sync — cart just loaded from D1, no need to write back same data
        if (initialLoadRef.current) { initialLoadRef.current = false; return; }

        const timer = setTimeout(async () => {
            try {
                const res = await fetch('/api/cart/sync', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        items: cart.map(item => ({
                            specId: item.specId || item.spec_id,
                            id: item.id,
                            spec: item.spec,
                            qty: item.qty,
                        })),
                        version: cartVersionRef.current
                    })
                });
                const data = await res.json();
                if (data.success && data.version) {
                    applyCartVersion(data.version);
                } else if (data.error === 'VERSION_CONFLICT') {
                    const merged = mergeCartItems(cart, data.serverItems);
                    setCart(merged);
                    applyCartVersion(data.serverVersion);
                }
            } catch {}
        }, 300);

        return () => clearTimeout(timer);
    // cartVersion is intentionally read at the time of a cart mutation; version-only updates must not resync.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [cart, cartLoaded]);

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

    // UI States
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [isCartBouncing, setIsCartBouncing] = useState(false);

    // Keyboard escape hatch for the cart drawer: close on Esc and hand focus
    // back to the trigger, so keyboard users are never trapped in the panel.
    useEffect(() => {
        if (!isCartOpen) return;
        const onKeyDown = (event) => {
            if (event.key !== 'Escape') return;
            setIsCartOpen(false);
            document.querySelector('.btn-cart-nav')?.focus?.();
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [isCartOpen]);

    // Toast Notification State
    const [toastMessage, setToastMessage] = useState(null);

    // Undo Remove State
    const [undoData, setUndoData] = useState(null);
    const undoTimerRef = useRef(null);

    // Mobile mode detection (not purely px based)
    const [isMobile, setIsMobile] = useState(false);
    useEffect(() => {
        const checkMobile = () => {
            const userAgentMobile = /Mobi|Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
            const touchScreenMobile = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
            const smallScreen = window.innerWidth <= 1024;
            const result = userAgentMobile || (touchScreenMobile && smallScreen);
            setIsMobile(result);
            document.body.classList.toggle('is-mobile-device', result);
        };
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    // Draggable FAB state with snap-to-edge
    const [fabPos, setFabPos] = useState({ x: null, y: null });
    const [isDragging, setIsDragging] = useState(false);
    const dragStartRef = useRef({ offsetX: 0, offsetY: 0, startX: 0, startY: 0, moved: false });

    // 3-second Idle Auto-Collapse Timer for Mobile FAB
    const [isFabIdle, setIsFabIdle] = useState(false);
    const fabIdleTimerRef = useRef(null);

    const resetFabIdleTimer = () => {
        setIsFabIdle(false);
        if (fabIdleTimerRef.current) clearTimeout(fabIdleTimerRef.current);
        fabIdleTimerRef.current = setTimeout(() => {
            setIsFabIdle(true);
        }, 3000);
    };

    useEffect(() => {
        resetFabIdleTimer();
        return () => {
            if (fabIdleTimerRef.current) clearTimeout(fabIdleTimerRef.current);
        };
    }, [location.pathname]);

    const handleTouchStart = (e) => {
        resetFabIdleTimer();
        const touch = e.touches[0];
        const rect = e.currentTarget.getBoundingClientRect();

        dragStartRef.current = {
            offsetX: touch.clientX - rect.left,
            offsetY: touch.clientY - rect.top,
            startX: rect.left,
            startY: rect.top,
            moved: false
        };
        setIsDragging(true);
    };

    const handleTouchMove = (e) => {
        resetFabIdleTimer();
        if (!isDragging) return;
        const touch = e.touches[0];

        let newX = touch.clientX - dragStartRef.current.offsetX;
        let yCoord = touch.clientY - dragStartRef.current.offsetY;

        const buttonSize = 60;
        newX = Math.max(10, Math.min(window.innerWidth - buttonSize - 10, newX));
        yCoord = Math.max(10, Math.min(window.innerHeight - buttonSize - 10, yCoord));

        const deltaX = newX - dragStartRef.current.startX;
        const deltaY = yCoord - dragStartRef.current.startY;

        if (Math.abs(deltaX) > 8 || Math.abs(deltaY) > 8) {
            dragStartRef.current.moved = true;
        }

        setFabPos({ x: newX, y: yCoord });
    };

    const handleTouchEnd = (e) => {
        resetFabIdleTimer();
        if (!isDragging) return;
        setIsDragging(false);

        const buttonSize = 60;
        const screenWidth = window.innerWidth;
        const currentX = fabPos.x !== null ? fabPos.x : screenWidth - 90;
        const currentY = fabPos.y !== null ? fabPos.y : window.innerHeight - 100;

        let finalX = 20; // snap left
        if (currentX > (screenWidth - buttonSize) / 2) {
            finalX = screenWidth - buttonSize - 20; // snap right
        }

        const minY = 80;
        const maxY = window.innerHeight - buttonSize - 20;
        const finalY = Math.max(minY, Math.min(maxY, currentY));

        setFabPos({ x: finalX, y: finalY });

        // Prevent opening cart if dragging happened
        if (dragStartRef.current.moved) {
            e.preventDefault();
            e.stopPropagation();
        } else {
            setIsCartOpen(true);
        }
    };

    // Scroll to top on route change
    useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'instant' });
    }, [location.pathname]);

    // Pending order reminder on page entry (D1-based)
    const [pendingOrderModal, setPendingOrderModal] = useState(null);
    const [isDeclining, setIsDeclining] = useState(false);
    const pendingCheckedRef = useRef(false);

    useEffect(() => {
        if (!cartLoaded || pendingCheckedRef.current) return;
        pendingCheckedRef.current = true;
        const params = new URLSearchParams(location.search);
        if (location.pathname === '/checkout' && params.get('status') === 'return') return;
        fetch('/api/checkout/pending')
            .then(res => res.json())
            .then(data => {
                if (data.success && data.hasPending && data.order) {
                    setPendingOrderModal(data.order);
                }
            })
            .catch(() => {});
    }, [cartLoaded]);

    // A return from the payment provider is already a payment-status surface.
    // Never leave the stale "unpaid order" modal on top of a successful receipt.
    useEffect(() => {
        if (location.pathname !== '/checkout') return;
        if (new URLSearchParams(location.search).get('status') === 'return') {
            setPendingOrderModal(null);
        }
    }, [location.pathname, location.search]);

    const handleDeclineOrder = async () => {
        if (!pendingOrderModal) return;
        setIsDeclining(true);
        try {
            await fetch('/api/checkout/decline', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ orderId: pendingOrderModal.orderNumber })
            });
        } catch {}
        setPendingOrderModal(null);
        setIsDeclining(false);
    };

    const handleContinueOrder = async () => {
        const order = pendingOrderModal;
        if (!order || !order.orderNumber) return;
        try {
            const response = await fetch('/api/checkout/resume-order', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ orderId: order.orderNumber }),
            });
            const data = await response.json();
            if (!response.ok || !data.success) {
                showToast(data.error || t('order.resumeFailed'));
                return;
            }
            setCart(data.cart.items || []);
            applyCartVersion(Number(data.cart.version || 0));
            setPendingOrderModal(null);
            navigate(localePath(lang, '/checkout') + `?renew=${data.order.orderNumber}`, { state: { pendingOrder: data.order } });
        } catch {
            showToast(t('order.resumeFailed'));
        }
    };

    // Toast Trigger
    const showToast = (msg) => {
        setToastMessage(msg);
        const timer = setTimeout(() => {
            setToastMessage(null);
        }, 3000);
        return () => clearTimeout(timer);
    };

    // Cart Helper Functions
    const addToCart = (product, selectedSpec, quantity = 1) => {
        setCart(prev => {
            const existingIndex = prev.findIndex(
                item => item.id === product.id && item.spec === selectedSpec.qty
            );
            if (existingIndex > -1) {
                const updated = [...prev];
                updated[existingIndex] = {
                    ...prev[existingIndex],
                    qty: prev[existingIndex].qty + quantity
                };
                return updated;
            } else {
                return [...prev, {
                    id: product.id,
                    name: product.name,
                    chemical: product.chemical,
                    spec: selectedSpec.qty,
                    spec_id: selectedSpec.specId || selectedSpec.spec_id || selectedSpec.id || null,
                    specId: selectedSpec.specId || selectedSpec.spec_id || selectedSpec.id || null,
                    price: typeof selectedSpec.price === 'string' ? parseFloat(selectedSpec.price.replace(/,/g, '')) : Number(selectedSpec.price),
                    unitWeight: Number(selectedSpec.unitWeight) || 0.12,
                    qty: quantity,
                    image: product.image,
                    abbreviation: selectedSpec.abbreviation || product.abbreviation || 'PEPM'
                }];
            }
        });

        setIsCartBouncing(true);
        setTimeout(() => setIsCartBouncing(false), 500);

                showToast(t('cart.added', { name: product.name, spec: selectedSpec.qty }));
    };

    const removeFromCart = (index) => {
        const removedItem = cart[index];
        // Store undo data before removing
        setUndoData({ item: removedItem, index });

        setCart(prev => prev.filter((_, idx) => idx !== index));
        showToast(t('cart.removed', { name: removedItem.name }));

        // Auto-dismiss undo after 5 seconds
        if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
        undoTimerRef.current = setTimeout(() => {
            setUndoData(null);
        }, 5000);
    };

    // Undo function: restore the removed item at original position
    const handleUndoRemove = () => {
        if (!undoData) return;
        setCart(prev => {
            const updated = [...prev];
            updated.splice(undoData.index, 0, undoData.item);
            return updated;
        });
        showToast(t('cart.restored', { name: undoData.item.name }));
        setUndoData(null);
        if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    };

    const updateCartQty = (index, delta) => {
        setCart(prev => {
            const newQty = prev[index].qty + delta;
            if (newQty < 1) return prev;
            const updated = [...prev];
            updated[index] = {
                ...prev[index],
                qty: newQty
            };
            return updated;
        });
    };

    const checkoutNow = (product, selectedSpec) => {
        const specId = selectedSpec.specId || selectedSpec.spec_id || selectedSpec.id || null;
        setCart([{
            id: product.id,
            name: product.name,
            chemical: product.chemical,
            spec: selectedSpec.qty,
            spec_id: specId,
            specId,
            price: typeof selectedSpec.price === 'string' ? parseFloat(selectedSpec.price.replace(/,/g, '')) : Number(selectedSpec.price),
            qty: 1,
            unitWeight: Number(selectedSpec.unitWeight) || 0.12,
            image: product.image,
            abbreviation: selectedSpec.abbreviation || product.abbreviation || 'PEPM'
        }]);
        navigate(localePath(lang, '/checkout'));
    };

    const totalCartItems = cart.reduce((sum, item) => sum + item.qty, 0);
    const cartTotalPrice = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);

    // Detect active route for Header active state
    const currentPath = location.pathname;

    // English-only canonical URL. Retired locale prefixes are redirected at
    // the edge, so no hreflang alternates are emitted any more.
    const basePath = stripLocale(currentPath).replace(/\/+$/, '') || '/';
    if (currentPath.replace(/\/+$/, '') === '/bj') {
        return (
            <main className="quote-page">
                <Helmet htmlAttributes={{ lang: 'zh-CN' }}>
                    <title>客户报价 | PEPMAKE</title>
                    <meta name="robots" content="noindex, nofollow" />
                </Helmet>
                <Suspense fallback={<p>正在加载报价台…</p>}>
                    <Quote />
                </Suspense>
            </main>
        );
    }
    const canonicalUrl = SITE_URL + basePath;
    const pageSetsShareTitle = ['/','/faq','/feedback','/blog'].includes(basePath) || /^\/products\/[^/]+$/.test(basePath);

    return (
        <>
            <AgeGate />
            <Helmet htmlAttributes={{ lang: 'en' }}>
                <link rel="canonical" href={canonicalUrl} />
                {basePath === '/' && <link rel="preload" as="image" type="image/webp" href="/images/hero_pepmake_lab_kit.webp" fetchPriority="high" />}

                {/* Open Graph — shared default (per-page og:image/title are set by the page, e.g. Products.jsx) */}
                <meta property="og:type" content="website" />
                <meta property="og:locale" content="en_US" />
                <meta property="og:site_name" content="PEPMAKE" />
                {!pageSetsShareTitle && <meta property="og:title" content="PEPMAKE | Research Peptides & Custom Synthesis" />}
                <meta property="og:description" content="Research-grade peptides with batch HPLC & mass spectrometry verification, documented batch COAs and custom synthesis to your specification." />
                <meta property="og:image" content="https://pepmake.com/r2/images/hero_pepmake_lab_kit.webp" />
                <meta property="og:url" content={canonicalUrl} />

                {/* Twitter Card */}
                <meta name="twitter:card" content="summary_large_image" />
                {!pageSetsShareTitle && <meta name="twitter:title" content="PEPMAKE | Research Peptides & Custom Synthesis" />}
                <meta name="twitter:description" content="Research-grade peptides with batch HPLC & mass spectrometry verification and custom synthesis." />
                <meta name="twitter:image" content="https://pepmake.com/r2/images/hero_pepmake_lab_kit.webp" />

                {/* JSON-LD Organization + WebSite Schema */}
                <script type="application/ld+json">
                    {JSON.stringify({
                        "@context": "https://schema.org",
                        "@type": "Organization",
                        "@id": "https://pepmake.com/#organization",
                        "name": "PEPMAKE",
                        "legalName": "YiTai Global Technology Co., Ltd.",
                        "alternateName": ["YiTai Global Technology", "PEPMAKE"],
                        "url": "https://pepmake.com",
                        "logo": "https://pepmake.com/r2/favicon.svg",
                        "email": SUPPORT_EMAIL,
                        "address": {
                            "@type": "PostalAddress",
                            "streetAddress": "Bao'an District",
                            "addressLocality": "Shenzhen",
                            "addressRegion": "Guangdong",
                            "addressCountry": "CN"
                        },
                        "description": "Premium research peptides (>99% purity) with HPLC & Mass Spectrometry verification. Custom synthesis, GMP-grade lyophilized powders.",
                        "contactPoint": {
                            "@type": "ContactPoint",
                            "email": SUPPORT_EMAIL,
                            "contactType": "customer service",
                            "availableLanguage": ["English", "Chinese"]
                        }
                    })}
                </script>
                <script type="application/ld+json">
                    {JSON.stringify({
                        "@context": "https://schema.org",
                        "@type": "WebSite",
                        "@id": "https://pepmake.com/#website",
                        "name": "PEPMAKE",
                        "url": "https://pepmake.com",
                        "publisher": { "@id": "https://pepmake.com/#organization" },
                        "potentialAction": {
                            "@type": "SearchAction",
                            "target": {
                                "@type": "EntryPoint",
                                "urlTemplate": "https://pepmake.com/products?search={search_term_string}"
                            },
                            "query-input": "required name=search_term_string"
                        }
                    })}
                </script>
            </Helmet>

            <a href="#main-content" className="skip-link">Skip to content</a>

            <Header
                currentPath={currentPath}
                cartCount={totalCartItems}
                onCartClick={() => setIsCartOpen(true)}
                theme={theme}
                onThemeToggle={toggleTheme}
                isMobile={isMobile}
            />

            <main id="main-content" style={{ minHeight: '80vh' }}>
                <div key={location.pathname} className="page-transition-wrapper">
                    <Routes>
                        <Route path="/*" element={<AppRoutes initialPage={initialPage} initialProducts={initialProducts} addToCart={addToCart} cart={cart} cartTotalPrice={cartTotalPrice} clearCart={() => setCart([])} restoreCart={restoreCart} showToast={showToast} checkoutNow={checkoutNow} />} />
                    </Routes>
                </div>
            </main>

            {/* Pending Order Reminder Modal — D1-based, 3 options */}
            {pendingOrderModal && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    backgroundColor: 'rgba(15, 23, 42, 0.85)',
                    backdropFilter: 'blur(8px)', zIndex: 10001,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    padding: '20px'
                }}>
                    <div style={{
                        background: 'var(--bg-primary)',
                        borderRadius: 'var(--border-radius-lg)',
                        width: '100%', maxWidth: '520px',
                        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
                        overflow: 'hidden',
                        border: '1px solid var(--border-color)'
                    }}>
                        <div style={{ padding: '28px 28px 20px 28px', textAlign: 'center' }}>
                            <div style={{ width: '60px', height: '60px', borderRadius: '50%',
                                backgroundColor: 'rgba(245, 158, 11, 0.12)', color: '#f59e0b',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontSize: '2rem', margin: '0 auto 16px auto' }}>
                                ⏳
                            </div>
                            <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
                                {t('order.pendingTitle')}
                            </h3>
                            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '20px', lineHeight: 1.5 }}>
                                {t('order.pendingDesc')}
                            </p>

                            <div style={{ textAlign: 'left', padding: '16px 18px', backgroundColor: 'var(--bg-secondary)',
                                borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)',
                                marginBottom: '20px', fontSize: '0.85rem' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px',
                                    paddingBottom: '10px', borderBottom: '1px solid var(--border-color)' }}>
                                    <span style={{ color: 'var(--text-muted)' }}>{t('order.number')}</span>
                                    <span style={{ fontWeight: 700, color: 'var(--accent-color)', fontFamily: 'monospace' }}>
                                        {pendingOrderModal.orderNumber}
                                    </span>
                                </div>
                                {pendingOrderModal.items && pendingOrderModal.items.length > 0 && (
                                    <div style={{ marginBottom: '10px', paddingBottom: '10px', borderBottom: '1px solid var(--border-color)' }}>
                                        <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>{t('order.products')}</div>
                                        {pendingOrderModal.items.map((item, idx) => (
                                            <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '4px' }}>
                                                <span style={{ color: 'var(--text-secondary)' }}>
                                                    {item.name} {item.spec ? `(${item.spec})` : ''}
                                                    <span style={{ color: 'var(--text-muted)' }}> × {item.qty}</span>
                                                </span>
                                                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                                                    ${formatMoney(item.price * item.qty)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                                {pendingOrderModal.finalTotal && (
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                                        <span style={{ color: 'var(--text-primary)' }}>{t('order.totalDue')}</span>
                                        <span style={{ color: 'var(--accent-color)', fontSize: '1.1rem' }}>
                                            ${formatMoney(parseFloat(pendingOrderModal.finalTotal))} USD
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                        <div style={{ padding: '0 28px 28px 28px', display: 'flex', gap: '12px' }}>
                            <button
                                type="button"
                                className="btn btn-primary"
                                style={{ flex: 1, padding: '12px', fontSize: '0.9rem', fontWeight: 700, cursor: 'pointer' }}
                                onClick={handleContinueOrder}
                            >
                                {t('order.continuePay')}
                            </button>
                            <button
                                type="button"
                                className="btn btn-outline"
                                style={{ flex: 1, padding: '12px', fontSize: '0.9rem', fontWeight: 700, cursor: 'pointer', opacity: isDeclining ? 0.6 : 1, color: '#ef4444', borderColor: 'rgba(239,68,68,0.3)' }}
                                onClick={handleDeclineOrder}
                                disabled={isDeclining}
                            >
                                {isDeclining ? t('order.cancelling') : t('order.cancel')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <Footer />

            {/* GDPR / CCPA Cookie Consent Banner */}
            <CookieConsent suspended={isCartOpen} />

            {/* Shopping Cart Drawer */}
            <div className={`cart-drawer-overlay ${isCartOpen ? 'active' : ''}`} onClick={() => setIsCartOpen(false)}>
                <div className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-drawer-title" onClick={(e) => e.stopPropagation()}>
                    <div className="cart-drawer-header">
                        <h3 className="cart-drawer-title" id="cart-drawer-title">{t('cart.title', { count: totalCartItems })}</h3>
                        <button className="cart-drawer-close" onClick={() => setIsCartOpen(false)} aria-label={t('cart.close')}>&times;</button>
                    </div>

                    <div className="cart-drawer-body">
                        {cart.length === 0 ? (
                            <div className="cart-empty-state">
                                <span className="cart-empty-icon">🛒</span>
                                <p>{t('cart.empty')}</p>
                                <a href={localePath(lang, '/products')} className="btn btn-secondary btn-sm" onClick={(e) => { e.preventDefault(); setIsCartOpen(false); navigate(localePath(lang, '/products')); }}>{t('cart.browse')}</a>
                            </div>
                        ) : (
                            <div className="cart-items-list">
                                {cart.map((item, idx) => (
                                    <div key={idx} className="cart-item-row">
                                        <img src={item.image} alt={item.name} className="cart-item-img" width="60" height="60" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
                                        <div className="cart-item-info">
                                            <h4 className="cart-item-name">{item.name}</h4>
                                            <span className="cart-item-spec">{item.chemical} ({item.spec})</span>
                                            <div className="cart-item-price-row">
                                                <span className="cart-item-price">${formatMoney(item.price * item.qty)}</span>
                                            </div>
                                            <div className="cart-item-qty-adjuster">
                                                <button type="button" className="qty-btn" onClick={() => updateCartQty(idx, -1)}>-</button>
                                                <input
                                                    type="number"
                                                    className="qty-val"
                                                    value={item.qty}
                                                    min="1"
                                                    max="999"
                                                    onChange={(e) => {
                                                        const val = parseInt(e.target.value, 10);
                                                        if (!isNaN(val) && val >= 1 && val <= 999) {
                                                            setCart(prev => {
                                                                const updated = [...prev];
                                                                updated[idx] = { ...updated[idx], qty: val };
                                                                return updated;
                                                            });
                                                        }
                                                    }}
                                                    onBlur={(e) => {
                                                        // Reset to 1 if empty or invalid on blur
                                                        const val = parseInt(e.target.value, 10);
                                                        if (isNaN(val) || val < 1) {
                                                            setCart(prev => {
                                                                const updated = [...prev];
                                                                updated[idx] = { ...updated[idx], qty: 1 };
                                                                return updated;
                                                            });
                                                        }
                                                    }}
                                                    style={{
                                                        width: '52px',
                                                        height: '32px',
                                                        textAlign: 'center',
                                                        border: '1px solid var(--border-color)',
                                                        borderRadius: '4px',
                                                        fontSize: '0.85rem',
                                                        fontWeight: 600,
                                                        color: 'var(--text-primary)',
                                                        backgroundColor: 'var(--bg-secondary)',
                                                        MozAppearance: 'textfield',
                                                        WebkitAppearance: 'none',
                                                        appearance: 'textfield',
                                                        margin: '0 2px',
                                                        padding: '0 4px',
                                                        outline: 'none'
                                                    }}
                                                />
                                                <button type="button" className="qty-btn" onClick={() => updateCartQty(idx, 1)}>+</button>
                                                <button type="button" className="cart-remove-btn" onClick={() => removeFromCart(idx)}>{t('cart.remove')}</button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {cart.length > 0 && (
                        <div className="cart-drawer-footer">
                            <div className="cart-total-row">
                                <span className="total-lbl">{t('cart.total')}</span>
                                <span className="total-val">${formatMoney(cartTotalPrice)}</span>
                            </div>
                            <div className="checkout-btn-wrap" style={{ display: 'flex', justifyContent: 'center', width: '100%', marginTop: '8px' }}>
                                <button
                                    type="button"
                                    className="btn btn-primary btn-checkout"
                                    style={{ width: '100%', maxWidth: '320px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}
                                    onClick={() => {
                                        setIsCartOpen(false);
                                        navigate(localePath(lang, '/checkout'));
                                    }}
                                >
                                    <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px', width: '100%' }}>
                                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block' }}>
                                            <circle cx="9" cy="21" r="1" />
                                            <circle cx="20" cy="21" r="1" />
                                            <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                                        </svg>
                                        {t('cart.proceed')}
                                    </span>
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Floating Toast Notification */}
            {toastMessage && (
                <div className="toast-notification" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span className="toast-icon-check">✓</span>
                    <span className="toast-text-msg">{toastMessage}</span>
                    {undoData && (
                        <button
                            type="button"
                            onClick={handleUndoRemove}
                            style={{
                                background: 'var(--accent-color)',
                                color: '#fff',
                                border: 'none',
                                borderRadius: '4px',
                                padding: '5px 12px',
                                fontSize: '0.8rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                whiteSpace: 'nowrap',
                                marginLeft: '4px'
                            }}
                        >
                            {t('common.undo')}
                        </button>
                    )}
                </div>
            )}
            {/* Floating Cart Button (Hidden on Mobile Homepage; Auto-collapses on idle on mobile) */}
            {!(isMobile && (location.pathname === '/' || location.pathname === '')) && (
                <button
                    type="button"
                    className={`floating-cart-fab ${isCartBouncing ? 'cart-bounce' : ''} ${isFabIdle && isMobile ? 'fab-idle' : ''}`}
                    onClick={(e) => {
                        e.preventDefault();
                    }}
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleTouchEnd}
                    onMouseEnter={resetFabIdleTimer} onFocus={resetFabIdleTimer}
                    style={{
                        left: fabPos.x !== null ? `${fabPos.x}px` : 'auto',
                        top: fabPos.y !== null ? `${fabPos.y}px` : 'auto',
                        right: fabPos.x === null ? '30px' : 'auto',
                        bottom: fabPos.y === null ? '30px' : 'auto',
                        opacity: (isFabIdle && isMobile) ? 0.35 : 1,
                        transform: (isFabIdle && isMobile) ? 'scale(0.82)' : 'scale(1)',
                        transition: isDragging ? 'none' : 'left 0.3s cubic-bezier(0.16, 1, 0.3, 1), top 0.3s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.3s ease, transform 0.3s ease',
                        touchAction: 'none'
                    }}
                    aria-label={t('cart.open')}
                >
                    <svg className="cart-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="9" cy="21" r="1" />
                        <circle cx="20" cy="21" r="1" />
                        <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                    </svg>
                    {cart.length > 0 && (
                        <span className="cart-badge">{cart.reduce((sum, item) => sum + item.qty, 0)}</span>
                    )}
                </button>
            )}
        </>
    );

}

export default App;
