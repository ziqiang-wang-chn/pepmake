import React, { useState, useEffect, Suspense, lazy } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import CookieConsent from './components/CookieConsent';
import Home from './pages/Home';
const Products = lazy(() => import('./pages/Products'));
const Custom = lazy(() => import('./pages/Custom'));
const Quality = lazy(() => import('./pages/Quality'));
const Contact = lazy(() => import('./pages/Contact'));
const Faq = lazy(() => import('./pages/Faq'));
const Checkout = lazy(() => import('./pages/Checkout'));
const Affiliate = lazy(() => import('./pages/Affiliate'));
const Terms = lazy(() => import('./pages/Terms'));
const Privacy = lazy(() => import('./pages/Privacy'));
const PartnerSignup = lazy(() => import('./pages/PartnerSignup'));
const Admin = lazy(() => import('./pages/Admin'));
const Blog = lazy(() => import('./pages/Blog'));

function App() {
    const [currentRoute, setCurrentRoute] = useState(window.location.hash || '#/');
    
    // Parse referral code if present in query or hash parameters
    useEffect(() => {
        const getRefFromUrl = () => {
            const urlParams = new URLSearchParams(window.location.search);
            let refCode = urlParams.get('ref');
            
            if (!refCode && window.location.hash.includes('?')) {
                const hashQuery = window.location.hash.split('?')[1];
                const hashParams = new URLSearchParams(hashQuery);
                refCode = hashParams.get('ref');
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
                                // Invalid code — don't store
                                localStorage.removeItem('pepmake_ref');
                            }
                        })
                        .catch(() => {
                            // Network error — do NOT store unvalidated ref code
                            // Validation will be re-attempted at checkout via the validate-code endpoint
                            console.warn('Unable to validate referral code — skipping');
                        });
                }

                // Track click in D1 backend once per session per code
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
        window.addEventListener('hashchange', getRefFromUrl);
        return () => window.removeEventListener('hashchange', getRefFromUrl);
    }, []);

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
    
    // Cart State — sessionStorage (cleared on tab close, prevents XSS persistence)
    const [cart, setCart] = useState(() => {
        try {
            const stored = sessionStorage.getItem('pepmake_cart');
            // Fallback to localStorage for migration, then remove it
            const legacy = localStorage.getItem('pepmake_cart');
            if (!stored && legacy) {
                const parsed = JSON.parse(legacy);
                sessionStorage.setItem('pepmake_cart', JSON.stringify(parsed));
                localStorage.removeItem('pepmake_cart');
                return parsed;
            }
            return stored ? JSON.parse(stored) : [];
        } catch {
            return [];
        }
    });
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
    const [isOrderSubmitted, setIsOrderSubmitted] = useState(false);
    const [isCartBouncing, setIsCartBouncing] = useState(false);
    
    // Toast Notification State
    const [toastMessage, setToastMessage] = useState(null);
    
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
    const dragStartRef = React.useRef({ offsetX: 0, offsetY: 0, startX: 0, startY: 0, moved: false });

    const handleTouchStart = (e) => {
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

    useEffect(() => {
        const handleHashChange = () => {
            setCurrentRoute(window.location.hash || '#/');
            window.scrollTo({ top: 0, behavior: 'instant' });
        };
        window.addEventListener('hashchange', handleHashChange);
        return () => window.removeEventListener('hashchange', handleHashChange);
    }, []);

    useEffect(() => {
        sessionStorage.setItem('pepmake_cart', JSON.stringify(cart));
    }, [cart]);

    const getCleanPath = (hash) => {
        const path = hash.split('?')[0];
        return path || '#/';
    };

    const cleanPath = getCleanPath(currentRoute);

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
                    price: typeof selectedSpec.price === 'string' ? parseFloat(selectedSpec.price.replace(/,/g, '')) : Number(selectedSpec.price),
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
        setCart(prev => prev.filter((_, idx) => idx !== index));
        showToast(`Removed ${removedItem.name} (${removedItem.spec}) from cart.`);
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
        setIsOrderSubmitted(true);
        setCart([]);
        showToast("Order request placed successfully.");
    };

    const closeCheckoutFlow = () => {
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
        window.location.hash = '#/checkout';
    };

    const renderPage = () => {
        if (cleanPath === '#/products') {
            return <Products addToCart={addToCart} showToast={showToast} checkoutNow={checkoutNow} />;
        } else if (cleanPath === '#/custom') {
            return <Custom />;
        } else if (cleanPath === '#/quality') {
            return <Quality />;
        } else if (cleanPath === '#/contact') {
            return <Contact />;
        } else if (cleanPath === '#/faq') {
            return <Faq />;
        } else if (cleanPath === '#/checkout' || cleanPath === '#/quota') {
            return <Checkout cart={cart} cartTotalPrice={cartTotalPrice} clearCart={() => setCart([])} showToast={showToast} />;
        } else if (cleanPath === '#/affiliate' || cleanPath === '#/partner') {
            return <Affiliate showToast={showToast} />;
        } else if (cleanPath === '#/signup' || cleanPath === '#/join') {
            return <PartnerSignup showToast={showToast} />;
        } else if (cleanPath === '#/terms') {
            return <Terms />;
        } else if (cleanPath === '#/privacy') {
            return <Privacy />;
        } else if (cleanPath === '#/admin') {
            return <Admin />;
        } else if (cleanPath === '#/blog' || cleanPath === '#/articles' || cleanPath === '#/article') {
            return <Blog />;
        } else {
            return <Home />;
        }
    };

    const totalCartItems = cart.reduce((sum, item) => sum + item.qty, 0);
    const cartTotalPrice = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);

    return (
        <>
            <Header 
                currentRoute={currentRoute} 
                cartCount={totalCartItems} 
                onCartClick={() => setIsCartOpen(true)} 
                theme={theme}
                onThemeToggle={toggleTheme}
                isMobile={isMobile}
            />
            
            <main>
                <Suspense fallback={<div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Loading…</span></div>}>
                    {renderPage()}
                </Suspense>
            </main>
            
            <Footer />

            {/* GDPR / CCPA Cookie Consent Banner */}
            <CookieConsent />

            {/* Shopping Cart Drawer */}
            <div className={`cart-drawer-overlay ${isCartOpen ? 'active' : ''}`} onClick={() => setIsCartOpen(false)}>
                <div className="cart-drawer" onClick={(e) => e.stopPropagation()}>
                    <div className="cart-drawer-header">
                        <h3 className="cart-drawer-title">Shopping Cart ({totalCartItems})</h3>
                        <button className="cart-drawer-close" onClick={() => setIsCartOpen(false)}>&times;</button>
                    </div>

                    <div className="cart-drawer-body">
                        {cart.length === 0 ? (
                            <div className="cart-empty-state">
                                <span className="cart-empty-icon">🛒</span>
                                <p>Your cart is empty.</p>
                                <a href="#/products" className="btn btn-secondary btn-sm" onClick={() => setIsCartOpen(false)}>Browse Catalog</a>
                            </div>
                        ) : (
                            <div className="cart-items-list">
                                {cart.map((item, idx) => (
                                    <div key={idx} className="cart-item-row">
                                        <img src={item.image} alt={item.name} className="cart-item-img" />
                                        <div className="cart-item-info">
                                            <h4 className="cart-item-name">{item.name}</h4>
                                            <span className="cart-item-spec">{item.chemical} ({item.spec})</span>
                                            <div className="cart-item-price-row">
                                                <span className="cart-item-price">${(item.price * item.qty).toLocaleString()}</span>
                                            </div>
                                            <div className="cart-item-qty-adjuster">
                                                <button type="button" className="qty-btn" onClick={() => updateCartQty(idx, -1)}>-</button>
                                                <span className="qty-val">{item.qty}</span>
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
                                        window.location.hash = '#/checkout';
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
                        <button className="modal-close" onClick={closeCheckoutFlow}>&times;</button>
                        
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
                <div className="toast-notification">
                    <span className="toast-icon-check">✓</span>
                    <span className="toast-text-msg">{toastMessage}</span>
                </div>
            )}
            <button 
                type="button" 
                className={`floating-cart-fab ${isCartBouncing ? 'cart-bounce' : ''}`}
                onClick={(e) => {
                    e.preventDefault();
                }}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                style={{
                    left: fabPos.x !== null ? `${fabPos.x}px` : 'auto',
                    top: fabPos.y !== null ? `${fabPos.y}px` : 'auto',
                    right: fabPos.x === null ? '30px' : 'auto',
                    bottom: fabPos.y === null ? '30px' : 'auto',
                    transition: isDragging ? 'none' : 'left 0.3s cubic-bezier(0.16, 1, 0.3, 1), top 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                    touchAction: 'none'
                }}
                aria-label="Floating Cart Button"
            >
                <svg className="cart-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="9" cy="21" r="1" />
                    <circle cx="20" cy="21" r="1" />
                    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                </svg>
                {totalCartItems > 0 && <span className="floating-cart-badge">{totalCartItems}</span>}
            </button>
        </>
    );
}

export default App;
