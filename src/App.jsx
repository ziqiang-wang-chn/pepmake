import React, { useState, useEffect, Suspense, lazy, useRef, useCallback } from 'react';
import { Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import Header from './components/Header';
import Footer from './components/Footer';
import CookieConsent from './components/CookieConsent';
import AgeGate from './components/AgeGate';
import { SUPPORT_EMAIL } from './config/contactConfig';
import Home from './pages/Home';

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
const ArticleEditor = lazy(() => import('./pages/ArticleEditor'));
const ArticlePreview = lazy(() => import('./pages/ArticleEditor').then(module => ({ default: module.ArticlePreview })));
const LazyBlog = lazy(() => import('./pages/Blog'));
const About = lazy(() => import('./pages/About'));
const CategoryPage = lazy(() => import('./pages/CategoryPage'));

function AppRoutes({ addToCart, cart, cartTotalPrice, clearCart, restoreCart, showToast, checkoutNow, initialPage, initialProducts }) {
    const Blog = initialPage?.name === 'blog' ? initialPage.Component : LazyBlog;
    const Faq = initialPage?.name === 'faq' ? initialPage.Component : LazyFaq;
    const Products = initialPage?.name === 'products' ? initialPage.Component : LazyProducts;
    return (
        <Suspense fallback={<div style={{ minHeight: '60vh' }} />}>
            <Routes>
                <Route path="/" element={<Home addToCart={addToCart} showToast={showToast} checkoutNow={checkoutNow} />} />
                <Route path="/products" element={<Products initialProducts={initialProducts} addToCart={addToCart} showToast={showToast} checkoutNow={checkoutNow} />} />
                <Route path="/products/:productId" element={<Products initialProducts={initialProducts} addToCart={addToCart} showToast={showToast} checkoutNow={checkoutNow} />} />
                <Route path="/custom" element={<Custom />} />
                <Route path="/quality" element={<Quality />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/faq" element={<Faq />} />
                <Route path="/checkout" element={<Checkout cart={cart} cartTotalPrice={cartTotalPrice} clearCart={clearCart} restoreCart={restoreCart} showToast={showToast} />} />
                <Route path="/partner" element={<PartnerDashboard showToast={showToast} />} />
                <Route path="/signup" element={<PartnerSignup showToast={showToast} />} />
                <Route path="/partner-signup" element={<PartnerSignup showToast={showToast} />} />
                <Route path="/partner/signup" element={<PartnerSignup showToast={showToast} />} />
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
                {/* Catch-all: redirect unknown paths to home */}
                <Route path="*" element={<Home />} />
            </Routes>
        </Suspense>
    );
}

function App({ initialPage, initialProducts }) {
    const location = useLocation();
    const navigate = useNavigate();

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
                                localStorage.setItem('pepmake_ref', cleanCode);
                            } else {
                                localStorage.removeItem('pepmake_ref');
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
        return localStorage.getItem('pepmake_theme') || 'light';
    });

    useEffect(() => {
        document.body.classList.toggle('dark-theme', theme === 'dark');
        localStorage.setItem('pepmake_theme', theme);
    }, [theme]);

    const toggleTheme = () => {
        setTheme(prev => prev === 'light' ? 'dark' : 'light');
    };

    // Cart state is hydrated from D1. The anonymous cart identity lives in an HttpOnly cookie.
    const [cart, setCart] = useState([]);
    const [cartLoaded, setCartLoaded] = useState(false);
    const [cartVersion, setCartVersion] = useState(0);
    const restoreCart = useCallback((items) => {
        if (Array.isArray(items)) setCart(items);
    }, []);

    // Load cart from D1 on mount
    useEffect(() => {
        const legacySession = localStorage.getItem('pepmake_cart_session');
        const headers = legacySession ? { 'X-Legacy-Cart-Session': legacySession } : undefined;
        fetch('/api/cart', { headers })
            .then(res => res.json())
            .then(data => {
                if (data.success && Array.isArray(data.items)) {
                    setCart(data.items);
                    setCartVersion(Number(data.version || 0));
                    localStorage.removeItem('pepmake_cart_session');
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
                            qty: item.qty,
                        })),
                        version: cartVersion
                    })
                });
                const data = await res.json();
                if (data.success && data.version) {
                    setCartVersion(data.version);
                } else if (data.error === 'VERSION_CONFLICT') {
                    const merged = mergeCartItems(cart, data.serverItems);
                    setCart(merged);
                    setCartVersion(data.serverVersion);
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
    const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
    const [isOrderSubmitted, setIsOrderSubmitted] = useState(false);
    const [isCartBouncing, setIsCartBouncing] = useState(false);

    // Toast Notification State
    const [toastMessage, setToastMessage] = useState(null);

    // Undo Remove State
    const [undoData, setUndoData] = useState(null);
    const undoTimerRef = useRef(null);

    // Checkout Form State
    const [checkoutName, setCheckoutName] = useState('');
    const [checkoutEmail, setCheckoutEmail] = useState('');
    const [checkoutPhone, setCheckoutPhone] = useState('');
    const [checkoutPostcode, setCheckoutPostcode] = useState('');
    const [checkoutAddress, setCheckoutAddress] = useState('');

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
        fetch('/api/checkout/pending')
            .then(res => res.json())
            .then(data => {
                if (data.success && data.hasPending && data.order) {
                    setPendingOrderModal(data.order);
                }
            })
            .catch(() => {});
    }, [cartLoaded]);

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
                showToast(data.error || 'Unable to resume this order.');
                return;
            }
            setCart(data.cart.items || []);
            setCartVersion(Number(data.cart.version || 0));
            setPendingOrderModal(null);
            navigate(`/checkout?renew=${data.order.orderNumber}`, { state: { pendingOrder: data.order } });
        } catch {
            showToast('Unable to resume this order.');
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

        showToast(`Added ${product.name} (${selectedSpec.qty}) to cart.`);
    };

    const removeFromCart = (index) => {
        const removedItem = cart[index];
        // Store undo data before removing
        setUndoData({ item: removedItem, index });

        setCart(prev => prev.filter((_, idx) => idx !== index));
        showToast(`Removed ${removedItem.name}`);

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
        showToast(`Restored ${undoData.item.name} to cart.`);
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

    const handleCheckoutSubmit = (e) => {
        e.preventDefault();
        setUndoData(null);
        setIsOrderSubmitted(true);
        setCart([]);
        showToast("Order request placed successfully.");
    };

    const closeCheckoutFlow = () => {
        setUndoData(null);
        setIsCheckoutOpen(false);
        setIsOrderSubmitted(false);
        setCheckoutName('');
        setCheckoutEmail('');
        setCheckoutPhone('');
        setCheckoutPostcode('');
        setCheckoutAddress('');
    };

    const checkoutNow = (product, selectedSpec) => {
        setCart([{
            id: product.id,
            name: product.name,
            chemical: product.chemical,
            spec: selectedSpec.qty,
            price: typeof selectedSpec.price === 'string' ? parseFloat(selectedSpec.price.replace(/,/g, '')) : Number(selectedSpec.price),
            qty: 1,
            image: product.image,
            abbreviation: selectedSpec.abbreviation || product.abbreviation || 'PEPM'
        }]);
        navigate('/checkout');
    };

    const totalCartItems = cart.reduce((sum, item) => sum + item.qty, 0);
    const cartTotalPrice = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);

    // Detect active route for Header active state
    const currentPath = location.pathname;
    // Locale-aware canonical & hreflang URLs
    const isEs = /^\/es(?:\/|$)/.test(currentPath);
    const enPath = currentPath.replace(/^\/(?:es|fr|de)(?=\/|$)/, '').replace(/\/+$/, '') || '/';
    const enUrl = `https://pepmake.com${enPath}`;
    const esUrl = `https://pepmake.com/es${enPath === '/' ? '' : enPath}`;
    const untranslatedDetail = /^\/(?:products|blog)\/.+/.test(enPath);
    const localized = !untranslatedDetail;
    const articleDetail = /^\/blog\/[^/]+$/.test(enPath);
    const articleCatalog = enPath === '/blog';
    const canonicalUrl = articleDetail || articleCatalog ? `https://pepmake.com${currentPath.replace(/\/+$/, '')}` : isEs && localized ? esUrl : enUrl;
    const pageSetsShareTitle = ['/','/faq','/feedback','/blog'].includes(enPath) || untranslatedDetail;

    return (
        <>
            <AgeGate />
            <Helmet>
                <link rel="canonical" href={canonicalUrl} />
                {localized && <link rel="alternate" hreflang="en" href={enUrl} />}
                {localized && <link rel="alternate" hreflang="es" href={esUrl} />}
                {articleCatalog && ['fr', 'de'].map(code => <link key={code} rel="alternate" hreflang={code} href={`https://pepmake.com/${code}/blog`} />)}
                {localized && <link rel="alternate" hreflang="x-default" href={enUrl} />}
                {isEs && !localized && !articleDetail && <meta name="robots" content="noindex, follow" />}
                {enPath === '/' && <link rel="preload" as="image" type="image/webp" href="/images/hero_pepmake_lab_kit.webp" fetchPriority="high" />}

                {/* Open Graph — shared default (per-page og:image/title are set by the page, e.g. Products.jsx) */}
                <meta property="og:type" content="website" />
                <meta property="og:site_name" content="PEPMAKE" />
                {!pageSetsShareTitle && <meta property="og:title" content="PEPMAKE | Research Peptides & Custom Synthesis" />}
                <meta property="og:description" content="Research-grade peptides with batch HPLC & mass spectrometry verification, batch COAs and custom synthesis from partner GMP manufacturers." />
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
                        "url": "https://pepmake.com",
                        "logo": "https://pepmake.com/r2/favicon.svg",
                        "email": SUPPORT_EMAIL,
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

            <Header
                currentPath={currentPath}
                cartCount={totalCartItems}
                onCartClick={() => setIsCartOpen(true)}
                theme={theme}
                onThemeToggle={toggleTheme}
                isMobile={isMobile}
            />

            <main style={{ minHeight: '80vh' }}>
                <div key={location.pathname} className="page-transition-wrapper">
                    <Routes>
                        <Route path="/es/*" element={<AppRoutes initialPage={initialPage} initialProducts={initialProducts} addToCart={addToCart} cart={cart} cartTotalPrice={cartTotalPrice} clearCart={() => setCart([])} restoreCart={restoreCart} showToast={showToast} checkoutNow={checkoutNow} />} />
                        <Route path="/fr/*" element={<AppRoutes initialPage={initialPage} initialProducts={initialProducts} addToCart={addToCart} cart={cart} cartTotalPrice={cartTotalPrice} clearCart={() => setCart([])} restoreCart={restoreCart} showToast={showToast} checkoutNow={checkoutNow} />} />
                        <Route path="/de/*" element={<AppRoutes initialPage={initialPage} initialProducts={initialProducts} addToCart={addToCart} cart={cart} cartTotalPrice={cartTotalPrice} clearCart={() => setCart([])} restoreCart={restoreCart} showToast={showToast} checkoutNow={checkoutNow} />} />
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
                                You Have an Unpaid Order
                            </h3>
                            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '20px', lineHeight: 1.5 }}>
                                We found an order that hasn't been paid yet. Would you like to complete payment or cancel it?
                            </p>

                            <div style={{ textAlign: 'left', padding: '16px 18px', backgroundColor: 'var(--bg-secondary)',
                                borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)',
                                marginBottom: '20px', fontSize: '0.85rem' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px',
                                    paddingBottom: '10px', borderBottom: '1px solid var(--border-color)' }}>
                                    <span style={{ color: 'var(--text-muted)' }}>Order Number</span>
                                    <span style={{ fontWeight: 700, color: 'var(--accent-color)', fontFamily: 'monospace' }}>
                                        {pendingOrderModal.orderNumber}
                                    </span>
                                </div>
                                {pendingOrderModal.items && pendingOrderModal.items.length > 0 && (
                                    <div style={{ marginBottom: '10px', paddingBottom: '10px', borderBottom: '1px solid var(--border-color)' }}>
                                        <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>Products:</div>
                                        {pendingOrderModal.items.map((item, idx) => (
                                            <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '4px' }}>
                                                <span style={{ color: 'var(--text-secondary)' }}>
                                                    {item.name} {item.spec ? `(${item.spec})` : ''}
                                                    <span style={{ color: 'var(--text-muted)' }}> × {item.qty}</span>
                                                </span>
                                                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                                                    ${(item.price * item.qty).toFixed(2)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                                {pendingOrderModal.finalTotal && (
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                                        <span style={{ color: 'var(--text-primary)' }}>Total Due</span>
                                        <span style={{ color: 'var(--accent-color)', fontSize: '1.1rem' }}>
                                            ${parseFloat(pendingOrderModal.finalTotal).toFixed(2)} USD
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
                                🔗 Continue to Pay
                            </button>
                            <button
                                type="button"
                                className="btn btn-outline"
                                style={{ flex: 1, padding: '12px', fontSize: '0.9rem', fontWeight: 700, cursor: 'pointer', opacity: isDeclining ? 0.6 : 1, color: '#ef4444', borderColor: 'rgba(239,68,68,0.3)' }}
                                onClick={handleDeclineOrder}
                                disabled={isDeclining}
                            >
                                {isDeclining ? '⏳ Cancelling...' : '✕ Cancel Order'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <Footer />

            {/* GDPR / CCPA Cookie Consent Banner */}
            <CookieConsent />

            {/* Shopping Cart Drawer */}
            <div className={`cart-drawer-overlay ${isCartOpen ? 'active' : ''}`} onClick={() => setIsCartOpen(false)}>
                <div className="cart-drawer" onClick={(e) => e.stopPropagation()}>
                    <div className="cart-drawer-header">
                        <h3 className="cart-drawer-title">Shopping Cart ({totalCartItems})</h3>
                        <button className="cart-drawer-close" onClick={() => setIsCartOpen(false)} aria-label="Close shopping cart">&times;</button>
                    </div>

                    <div className="cart-drawer-body">
                        {cart.length === 0 ? (
                            <div className="cart-empty-state">
                                <span className="cart-empty-icon">🛒</span>
                                <p>Your cart is empty.</p>
                                <a href="/products" className="btn btn-secondary btn-sm" onClick={(e) => { e.preventDefault(); setIsCartOpen(false); navigate('/products'); }}>Browse Catalog</a>
                            </div>
                        ) : (
                            <div className="cart-items-list">
                                {cart.map((item, idx) => (
                                    <div key={idx} className="cart-item-row">
                                        <img src={item.image} alt={item.name} className="cart-item-img" width="60" height="60" />
                                        <div className="cart-item-info">
                                            <h4 className="cart-item-name">{item.name}</h4>
                                            <span className="cart-item-spec">{item.chemical} ({item.spec})</span>
                                            <div className="cart-item-price-row">
                                                <span className="cart-item-price">${(item.price * item.qty).toLocaleString()}</span>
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
                                                <button type="button" className="cart-remove-btn" onClick={() => removeFromCart(idx)}>Remove</button>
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
                                <span className="total-lbl">Total Amount:</span>
                                <span className="total-val">${cartTotalPrice.toLocaleString()}</span>
                            </div>
                            <div className="checkout-btn-wrap" style={{ display: 'flex', justifyContent: 'center', width: '100%', marginTop: '8px' }}>
                                <button
                                    type="button"
                                    className="btn btn-primary btn-checkout"
                                    style={{ width: '100%', maxWidth: '320px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}
                                    onClick={() => {
                                        setIsCartOpen(false);
                                        navigate('/checkout');
                                    }}
                                >
                                    <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px', width: '100%' }}>
                                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block' }}>
                                            <circle cx="9" cy="21" r="1" />
                                            <circle cx="20" cy="21" r="1" />
                                            <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                                        </svg>
                                        Proceed to Checkout
                                    </span>
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Checkout Modal Dialog */}
            {isCheckoutOpen && (
                <div className="modal active" onClick={(e) => e.target.classList.contains('modal') && closeCheckoutFlow()}>
                    <div className="modal-content checkout-modal-content">
                        <button className="modal-close" onClick={closeCheckoutFlow} aria-label="Close checkout">&times;</button>

                        {!isOrderSubmitted ? (
                            <>
                                <div className="inquiry-header">
                                    <span className="section-tag">CHECKOUT</span>
                                    <h2 className="inquiry-title">Complete Your Order</h2>
                                    <p className="inquiry-desc">
                                        Total payment of <strong className="text-accent">￥{cartTotalPrice.toLocaleString()}</strong>. Provide details below to generate your invoice.
                                    </p>
                                </div>

                                {/* Order Summary Box */}
                                <div className="checkout-summary-box" style={{ marginBottom: '20px', padding: '12px 16px', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)' }}>
                                    <h4 style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Order Summary:</h4>
                                    <div className="checkout-summary-list" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                        {cart.map((item, index) => (
                                            <div key={index} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                                                <span>{item.name} ({item.spec}) <span style={{ color: 'var(--text-muted)' }}>x {item.qty}</span></span>
                                                <span className="text-semibold" style={{ color: 'var(--text-primary)' }}>￥{(item.price * item.qty).toLocaleString()}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <form className="inquiry-form" onSubmit={handleCheckoutSubmit}>
                                    <div className="form-row">
                                        <div className="form-group">
                                            <label className="form-label">Full Name</label>
                                            <input
                                                type="text"
                                                className="form-input"
                                                placeholder="Recipient Name"
                                                value={checkoutName}
                                                onChange={(e) => setCheckoutName(e.target.value)}
                                                required
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label">Email</label>
                                            <input
                                                type="email"
                                                className="form-input"
                                                placeholder="name@domain.com"
                                                value={checkoutEmail}
                                                onChange={(e) => setCheckoutEmail(e.target.value)}
                                                required
                                            />
                                        </div>
                                    </div>

                                    <div className="form-row">
                                        <div className="form-group">
                                            <label className="form-label">Phone Number</label>
                                            <input
                                                type="tel"
                                                className="form-input"
                                                placeholder="e.g., +1 (555) 0199"
                                                value={checkoutPhone}
                                                onChange={(e) => setCheckoutPhone(e.target.value)}
                                                required
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label">Postal / Zip Code</label>
                                            <input
                                                type="text"
                                                className="form-input"
                                                placeholder="e.g., 90210"
                                                value={checkoutPostcode}
                                                onChange={(e) => setCheckoutPostcode(e.target.value)}
                                                required
                                            />
                                        </div>
                                    </div>

                                    <div className="form-group">
                                        <label className="form-label">Delivery Address</label>
                                        <input
                                            type="text"
                                            className="form-input"
                                            placeholder="Shipping details (Street, City, State, Country)"
                                            value={checkoutAddress}
                                            onChange={(e) => setCheckoutAddress(e.target.value)}
                                            required
                                        />
                                    </div>

                                    <div className="form-footer" style={{ marginTop: '24px' }}>
                                        <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                                            <span>Place Order & Request Invoice</span>
                                        </button>
                                    </div>
                                </form>
                            </>
                        ) : (
                            <div className="submit-success-message">
                                <div className="success-icon">✓</div>
                                <h3 className="success-title">Order Placed Successfully</h3>
                                <p className="success-desc">
                                    Your order request has been received. The proforma invoice and bank wire settlement instructions have been sent to <span className="text-semibold">{checkoutEmail}</span>.
                                </p>
                                <button type="button" className="btn btn-secondary modal-success-close" onClick={closeCheckoutFlow}>Close</button>
                            </div>
                        )}
                    </div>
                </div>
            )}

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
                            Undo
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
                    aria-label="Floating Cart Button"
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
