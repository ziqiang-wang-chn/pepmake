import React, { useState, useEffect, useMemo } from 'react';
import { mapLocations } from '../data/mapLocations';
import feedbackEntries from '../data/feedback';
import { pickFeedbackText } from '../lib/feedbackText';
import { isTokenExpired, tokenExpiresAt } from '../lib/adminSession';
import { Helmet } from 'react-helmet-async';

// Country code to Chinese Country Name mapping
const COUNTRY_MAP = {
    'US': '🇺🇸 美国 (United States)',
    'UNITED STATES': '🇺🇸 美国 (United States)',
    'CA': '🇨🇦 加拿大 (Canada)',
    'CANADA': '🇨🇦 加拿大 (Canada)',
    'GB': '🇬🇧 英国 (United Kingdom)',
    'UNITED KINGDOM': '🇬🇧 英国 (United Kingdom)',
    'DE': '🇩🇪 德国 (Germany)',
    'GERMANY': '🇩🇪 德国 (Germany)',
    'FR': '🇫🇷 法国 (France)',
    'FRANCE': '🇫🇷 法国 (France)',
    'IT': '🇮🇹 意大利 (Italy)',
    'ITALY': '🇮🇹 意大利 (Italy)',
    'ES': '🇪🇸 西班牙 (Spain)',
    'SPAIN': '🇪🇸 西班牙 (Spain)',
    'NL': '🇳🇱 荷兰 (Netherlands)',
    'NETHERLANDS': '🇳🇱 荷兰 (Netherlands)',
    'AU': '🇦🇺 澳大利亚 (Australia)',
    'AUSTRALIA': '🇦🇺 澳大利亚 (Australia)',
    'SG': '🇸🇬 新加坡 (Singapore)',
    'SINGAPORE': '🇸🇬 新加坡 (Singapore)',
    'MY': '🇲🇾 马来西亚 (Malaysia)',
    'MALAYSIA': '🇲🇾 马来西亚 (Malaysia)',
    'TH': '🇹🇭 泰国 (Thailand)',
    'THAILAND': '🇹🇭 泰国 (Thailand)',
    'BR': '🇧🇷 巴西 (Brazil)',
    'BRAZIL': '🇧🇷 巴西 (Brazil)',
    'MX': '🇲🇽 墨西哥 (Mexico)',
    'MEXICO': '🇲🇽 墨西哥 (Mexico)',
    'HK': '🇭🇰 中国香港 (Hong Kong SAR)',
    'HONG KONG': '🇭🇰 中国香港 (Hong Kong SAR)',
    'DEFAULT': '通用全球区域 (Global Default)'
};

const getCountryCnName = (str) => {
    if (!str) return '全球其他国家';
    const key = str.trim().toUpperCase();
    return COUNTRY_MAP[key] || `🌐 ${str}`;
};

// Shorthand Cost & Selling Price Dictionary
let EXCHANGE_RATE = 6.75; // fallback until authenticated product costs load

const calculateOrderCostAndProfit = (order, productSpecsMap) => {
    let itemCostRmb = 0;
    let itemRevenueUsd = 0;
    if (order && order.items && order.items.length > 0) {
        order.items.forEach(it => {
            const spec = productSpecsMap && productSpecsMap.get(it.spec_id);
            const costRmb = spec ? (spec.cost_rmb || 0) : 0;
            const priceUsd = parseFloat(it.price) || 0;
            itemCostRmb += costRmb * (it.quantity || 1);
            itemRevenueUsd += priceUsd * (it.quantity || 1);
        });
    }
    const shippingCostUsd = parseFloat(order ? order.shipping_fee : 0) || 0;
    const totalExpenseRmb = itemCostRmb;
    const revenueUsd = parseFloat(order ? order.final_total : 0) || 0;
    const revenueRmb = revenueUsd * EXCHANGE_RATE;
    const netProfitRmb = revenueRmb - totalExpenseRmb - (shippingCostUsd * EXCHANGE_RATE);
    const profitMargin = revenueRmb > 0 ? ((netProfitRmb / revenueRmb) * 100).toFixed(1) : '0.0';

    return { itemCostRmb, itemRevenueUsd, shippingCostUsd, revenueUsd, revenueRmb, netProfitRmb, profitMargin };
};

const COURIER_OPTIONS = [
    { label: 'FedEx Priority Express (联邦快递特快)', value: 'FedEx Priority Express' },
    { label: 'DHL Express International (敦豪国际速递)', value: 'DHL Express' },
    { label: 'UPS Worldwide Saver (优派斯特快)', value: 'UPS Worldwide' },
    { label: 'USPS International Air (美国邮政特快)', value: 'USPS Direct' },
    { label: 'Standard Direct Express (专线标准直邮)', value: 'Standard Direct Express' }
];

export default function Admin() {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [isSuperAdmin, setIsSuperAdmin] = useState(false);
    const [passwordInput, setPasswordInput] = useState('');

    // Helper: build Authorization header from stored JWT token
    const getAuthHeaders = () => {
        const token = sessionStorage.getItem('pepmake_admin_token');
        return {
            'Content-Type': 'application/json',
            'Authorization': token ? `Bearer ${token}` : '',
        };
    };
    const [authError, setAuthError] = useState('');
    const [activeTab, setActiveTab] = useState('orders'); // 'orders' | 'shipping' | 'partners' | 'calculator'

    const clearAdminSession = () => {
        sessionStorage.removeItem('pepmake_admin_token');
        sessionStorage.removeItem('pepmake_is_super');
        localStorage.removeItem('pepmake_admin_token');
        localStorage.removeItem('pepmake_is_super');
        setIsAuthenticated(false);
        setIsSuperAdmin(false);
        setPasswordInput('');
    };

    const expireAdminSession = () => {
        clearAdminSession();
        setAuthError('登录已过期，请重新登录。');
    };

    // Orders state
    const [orders, setOrders] = useState([]);
    const [orderFilter, setOrderFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [loadingOrders, setLoadingOrders] = useState(false);
    
    // Modals
    const [selectedOrderForItems, setSelectedOrderForItems] = useState(null); // Items detail modal
    const [selectedOrderForFulfill, setSelectedOrderForFulfill] = useState(null); // Fulfill modal
    const [selectedOrderForNotes, setSelectedOrderForNotes] = useState(null); // Notes modal
    const [noteInput, setNoteInput] = useState('');
    const [isSavingNotes, setIsSavingNotes] = useState(false);

    const [courierInput, setCourierInput] = useState(COURIER_OPTIONS[0].value);
    const [trackingInput, setTrackingInput] = useState('');
    const [selectedOrderForConfirm, setSelectedOrderForConfirm] = useState(null);
    const [confirmFeedback, setConfirmFeedback] = useState('');
    const [approveMessage, setApproveMessage] = useState('');
    const [confirmAction, setConfirmAction] = useState('approve');
    const [isConfirming, setIsConfirming] = useState(false);
    const [isFulfilling, setIsFulfilling] = useState(false);

    // Shipping rates state
    const [shippingRates, setShippingRates] = useState([]);
    const [loadingRates, setLoadingRates] = useState(false);
    const [editingRate, setEditingRate] = useState(null);
    const [rateForm, setRateForm] = useState({
        countryCode: '', countryName: '', channelName: '',
        baseWeight: '0.5', basePrice: '48.00', extraWeightUnit: '0.5', extraPrice: '15.00',
        estimatedDays: '3-5 天'
    });

    // Partners state
    const [partners, setPartners] = useState([]);
    const [loadingPartners, setLoadingPartners] = useState(false);

    // Product specs with costs for profit calculation
    const [productSpecsMap, setProductSpecsMap] = useState(new Map());
    const [productSpecs, setProductSpecs] = useState([]);

    const fetchProductSpecs = async () => {
        try {
            const res = await fetch('/api/admin/product-costs', { headers: getAuthHeaders() });
            const data = await res.json();
            if (data.success) {
                EXCHANGE_RATE = data.exchangeRate ?? 6.75;
                setProductSpecs(data.specs || []);
                const map = new Map();
                (data.specs || []).forEach(s => map.set(s.id, s));
                setProductSpecsMap(map);
            }
        } catch {}
    };

    // Calculator state
    const [costInputText, setCostInputText] = useState("01 rt40\n01 cp10");
    const [costShippingInput, setCostShippingInput] = useState("48.00");

    // Toast message
    const [toast, setToast] = useState(null);

    const showToast = (msg) => {
        setToast(msg);
        setTimeout(() => setToast(null), 4000);
    };

    // Check saved session (sessionStorage for strict security per tab)
    useEffect(() => {
        // Clear any old legacy persistent session so user sees login screen
        localStorage.removeItem('pepmake_admin_token');
        localStorage.removeItem('pepmake_is_super');

        const savedToken = sessionStorage.getItem('pepmake_admin_token');
        const savedIsSuper = sessionStorage.getItem('pepmake_is_super') === 'true';
        if (savedToken && !isTokenExpired(savedToken)) {
            setIsAuthenticated(true);
            setIsSuperAdmin(savedIsSuper);
        } else {
            if (savedToken) {
                sessionStorage.removeItem('pepmake_admin_token');
                sessionStorage.removeItem('pepmake_is_super');
                setAuthError('登录已过期，请重新登录。');
            }
            setIsAuthenticated(false);
            setIsSuperAdmin(false);
        }
    }, []);

    // Return to the login screen exactly when the 24-hour token expires.
    useEffect(() => {
        if (!isAuthenticated) return undefined;
        const token = sessionStorage.getItem('pepmake_admin_token');
        if (!token || isTokenExpired(token)) {
            expireAdminSession();
            return undefined;
        }
        const expiry = tokenExpiresAt(token);
        const timer = setTimeout(expireAdminSession, Math.max(0, expiry - Date.now()));
        const onVisibilityChange = () => {
            if (document.visibilityState === 'visible' && isTokenExpired(token)) expireAdminSession();
        };
        document.addEventListener('visibilitychange', onVisibilityChange);
        return () => {
            clearTimeout(timer);
            document.removeEventListener('visibilitychange', onVisibilityChange);
        };
    }, [isAuthenticated]);

    // Load tab data when authenticated
    useEffect(() => {
        if (!isAuthenticated) return;
        if (activeTab === 'orders') fetchOrders(orderFilter);
        if (activeTab === 'shipping') fetchShippingRates();
        if (activeTab === 'partners') fetchPartners();
        if (activeTab === 'partnerRequests') fetchPartnerRequests();
        if (activeTab === 'regionalPartners') fetchRegionalPartners();
        if (activeTab === 'messages') fetchMessages();
    }, [isAuthenticated, activeTab, orderFilter]);

        const [partnerRequests, setPartnerRequests] = useState([]);
    // Read-only inbox: contact form messages + custom synthesis inquiries
    const [contactMessages, setContactMessages] = useState([]);
    const [customInquiries, setCustomInquiries] = useState([]);
    const [loadingMessages, setLoadingMessages] = useState(false);
    const [rpPartners, setRpPartners] = useState([]);
    const [reqFilter, setReqFilter] = useState('all');
    const [reqNote, setReqNote] = useState('');
    const [rpForm, setRpForm] = useState({ id: '', name: '', title: '', code: '', country: '', region: '', avatar: '', description: '', caps: '', email: '', linkedin: '', phone: '', languages: '', sort_order: '', is_active: true, record_type: 'partner', show_on_map: true, feedback_id: '' });

    const inputStyle = { width: '100%', height: 38, padding: '0 10px', fontSize: '0.82rem', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-light)', background: 'var(--bg-primary)', color: 'var(--text-primary)', boxSizing: 'border-box' };

    const fetchMessages = async () => {
        setLoadingMessages(true);
        try {
            const res = await fetch('/api/admin/messages?type=all&limit=200', { headers: getAuthHeaders() });
            const data = await res.json();
            if (data.success) {
                setContactMessages(data.messages || []);
                setCustomInquiries(data.inquiries || []);
            } else showToast(data.error || 'Load failed.');
        } catch { showToast('Load failed.'); }
        finally { setLoadingMessages(false); }
    };

    const fetchPartnerRequests = async () => {
        try {
            const res = await fetch('/api/admin/partner-requests?status=' + reqFilter, { headers: getAuthHeaders() });
            const data = await res.json();
            if (data.success) setPartnerRequests(data.requests || []);
            else showToast(data.error || 'Load failed.');
        } catch { showToast('Load failed.'); }
    };

    const confirmPartnerRequest = async (id) => {
        if (!window.confirm('Send the partner notification email and confirm this request?')) return;
        try {
            const res = await fetch('/api/admin/partner-requests', {
                method: 'POST', headers: getAuthHeaders(),
                body: JSON.stringify({ id, action: 'confirm', note: reqNote })
            });
            const data = await res.json();
            if (data.success) { showToast(data.message); setReqNote(''); fetchPartnerRequests(); }
            else showToast(data.error || 'Failed.');
        } catch { showToast('Failed.'); }
    };

    const closePartnerRequest = async (id) => {
        try {
            const res = await fetch('/api/admin/partner-requests', {
                method: 'POST', headers: getAuthHeaders(),
                body: JSON.stringify({ id, action: 'close', note: reqNote })
            });
            const data = await res.json();
            if (data.success) { showToast(data.message); setReqNote(''); fetchPartnerRequests(); }
            else showToast(data.error || 'Failed.');
        } catch { showToast('Failed.'); }
    };

    const fetchRegionalPartners = async () => {
        try {
            const res = await fetch('/api/admin/regional-partners', { headers: getAuthHeaders() });
            const data = await res.json();
            if (data.success) setRpPartners(data.partners || []);
            else showToast(data.error || 'Load failed.');
        } catch { showToast('Load failed.'); }
    };

    const saveRegionalPartner = async (action) => {
        const payload = { action, ...rpForm, caps: rpForm.caps ? rpForm.caps.split(',').map(x => x.trim()).filter(Boolean) : [] };
        try {
            const res = await fetch('/api/admin/regional-partners', {
                method: 'POST', headers: getAuthHeaders(),
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (data.success) { showToast(data.message); setRpForm({ id: '', name: '', title: '', code: '', country: '', region: '', avatar: '', description: '', caps: '', email: '', linkedin: '', phone: '', languages: '', sort_order: '', is_active: true, record_type: 'partner', show_on_map: true, feedback_id: '' }); fetchRegionalPartners(); }
            else showToast(data.error || 'Failed.');
        } catch { showToast('Failed.'); }
    };

    const toggleRegionalPartner = async (id) => {
        try {
            const res = await fetch('/api/admin/regional-partners', {
                method: 'POST', headers: getAuthHeaders(),
                body: JSON.stringify({ action: 'toggle', id })
            });
            const data = await res.json();
            if (data.success) { showToast(data.message); fetchRegionalPartners(); } else showToast(data.error || 'Failed.');
        } catch { showToast('Failed.'); }
    };

    const deleteRegionalPartner = async (id) => {
        if (!window.confirm('Delete this regional partner?')) return;
        try {
            const res = await fetch('/api/admin/regional-partners', {
                method: 'POST', headers: getAuthHeaders(),
                body: JSON.stringify({ action: 'delete', id })
            });
            const data = await res.json();
            if (data.success) { showToast(data.message); fetchRegionalPartners(); } else showToast(data.error || 'Failed.');
        } catch { showToast('Failed.'); }
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        setAuthError('');
        try {
            const res = await fetch('/api/admin/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password: passwordInput })
            });
            const data = await res.json();
            if (data.success && data.token) {
                sessionStorage.setItem('pepmake_admin_token', data.token);
                sessionStorage.setItem('pepmake_is_super', data.isSuperAdmin ? 'true' : 'false');
                setIsAuthenticated(true);
                setIsSuperAdmin(data.isSuperAdmin);
                showToast(data.message || '欢迎进入管理员控制台！');
                setTimeout(() => fetchProductSpecs(), 500);
            } else {
                setAuthError(data.error || '密码不正确，请重新输入。');
            }
        } catch (err) {
            setAuthError('认证服务暂时不可用。');
        }
    };

    const handleLogout = () => {
        clearAdminSession();
        setAuthError('');
        showToast('已成功安全退出管理员控制台。');
    };

    const fetchOrders = async (filter) => {
        setLoadingOrders(true);
        try {
            const res = await fetch(`/api/admin/orders?status=${filter}`, {
                headers: getAuthHeaders()
            });
            const data = await res.json();
            if (data.success) {
                setOrders(data.orders || []);
            }
        } catch (err) {
            showToast('加载订单列表失败。');
        } finally {
            setLoadingOrders(false);
        }
    };

    const fetchShippingRates = async () => {
        setLoadingRates(true);
        try {
            const res = await fetch('/api/admin/shipping-rates', {
                headers: getAuthHeaders()
            });
            const data = await res.json();
            if (data.success) {
                setShippingRates(data.rates || []);
            }
        } catch (err) {
            showToast('加载运费规则失败。');
        } finally {
            setLoadingRates(false);
        }
    };

    const fetchPartners = async () => {
        setLoadingPartners(true);
        try {
            const res = await fetch('/api/admin/partners', {
                headers: getAuthHeaders()
            });
            const data = await res.json();
            if (data.success) {
                setPartners(data.partners || []);
            }
        } catch (err) {
            showToast('加载合伙人数据失败。');
        } finally {
            setLoadingPartners(false);
        }
    };

    const handleManualConfirm = async (action) => {
        if (!selectedOrderForConfirm) return;
        if (action === 'reject' && !confirmFeedback.trim()) { showToast('Please provide feedback when rejecting.'); return; }
        setIsConfirming(true);
        try {
            const payload = {
                orderNumber: selectedOrderForConfirm.order_number,
                action,
            };
            if (action === 'approve') {
                payload.message = approveMessage;
            } else {
                payload.feedback = confirmFeedback;
            }
            const res = await fetch('/api/admin/manual-confirm', {
                method: 'POST', headers: getAuthHeaders(),
                body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (data.success) {
                showToast(data.message);
                setSelectedOrderForConfirm(null); setConfirmFeedback(''); setApproveMessage('');
                fetchOrders(orderFilter);
            } else {
                if (res.status === 409) {
                    showToast('该订单已被处理，列表已刷新。');
                    setSelectedOrderForConfirm(null); setConfirmFeedback(''); setApproveMessage('');
                    fetchOrders(orderFilter);
                } else {
                    showToast(data.error || 'Failed.');
                }
            }
        } catch { showToast('Network error.'); }
        finally { setIsConfirming(false); }
    };

    const handleFulfillSubmit = async (e) => {
        e.preventDefault();
        if (!selectedOrderForFulfill || !trackingInput.trim()) {
            showToast('请输入快递运单号。');
            return;
        }

        setIsFulfilling(true);
        try {
            const res = await fetch('/api/admin/orders', {
                method: 'POST',
                headers: getAuthHeaders(),
                body: JSON.stringify({
                    orderNumber: selectedOrderForFulfill.order_number,
                    carrier: courierInput,
                    trackingNumber: trackingInput.trim()
                })
            });
            const data = await res.json();
            if (data.success) {
                showToast(`订单 ${selectedOrderForFulfill.order_number} 已更新为“已发货”，并已发送通知邮件！`);
                setSelectedOrderForFulfill(null);
                setTrackingInput('');
                fetchOrders(orderFilter);
            } else {
                showToast(data.error || '发货操作失败。');
            }
        } catch (err) {
            showToast('服务器错误，无法提交发货信息。');
        } finally {
            setIsFulfilling(false);
        }
    };

    const handleSaveNotesSubmit = async (e) => {
        e.preventDefault();
        if (!selectedOrderForNotes) return;
        setIsSavingNotes(true);
        try {
            const res = await fetch('/api/admin/orders', {
                method: 'POST',
                headers: getAuthHeaders(),
                body: JSON.stringify({
                    orderNumber: selectedOrderForNotes.order_number,
                    action: 'update_notes',
                    adminNotes: noteInput.trim()
                })
            });
            const data = await res.json();
            if (data.success) {
                showToast(`订单 ${selectedOrderForNotes.order_number} 内部备注已成功保存。`);
                setSelectedOrderForNotes(null);
                fetchOrders(orderFilter);
            } else {
                showToast(data.error || '保存备注失败。');
            }
        } catch (err) {
            showToast('保存备注时发生网络错误。');
        } finally {
            setIsSavingNotes(false);
        }
    };

    const handleSaveRate = async (e) => {
        e.preventDefault();
        try {
            const res = await fetch('/api/admin/shipping-rates', {
                method: 'POST',
                headers: getAuthHeaders(),
                body: JSON.stringify(rateForm)
            });
            const data = await res.json();
            if (data.success) {
                showToast(data.message || '运费规则保存成功！');
                setEditingRate(null);
                fetchShippingRates();
            } else {
                showToast(data.error || '保存运费规则失败。');
            }
        } catch (err) {
            showToast('保存运费规则时发生服务器错误。');
        }
    };

    const openEditRate = (rate) => {
        if (rate) {
            setEditingRate(rate);
            setRateForm({
                id: rate.id,
                countryCode: rate.country_code,
                countryName: rate.country_name,
                channelName: rate.channel_name,
                baseWeight: rate.base_weight.toString(),
                basePrice: rate.base_price.toString(),
                extraWeightUnit: rate.extra_weight_unit.toString(),
                extraPrice: rate.extra_price.toString(),
                estimatedDays: rate.estimated_days
            });
        } else {
            setEditingRate({});
            setRateForm({
                id: null,
                countryCode: '', countryName: '', channelName: '',
                baseWeight: '0.5', basePrice: '48.00', extraWeightUnit: '0.5', extraPrice: '15.00',
                estimatedDays: '3-5 天'
            });
        }
    };

    // Filter orders by search query
    const filteredOrders = useMemo(() => {
        if (!searchQuery.trim()) return orders;
        const q = searchQuery.toLowerCase().trim();
        return orders.filter(o => 
            (o.order_number && o.order_number.toLowerCase().includes(q)) ||
            (o.customer_name && o.customer_name.toLowerCase().includes(q)) ||
            (o.customer_email && o.customer_email.toLowerCase().includes(q)) ||
            (o.customer_phone && o.customer_phone.toLowerCase().includes(q)) ||
            (o.tracking_number && o.tracking_number.toLowerCase().includes(q))
        );
    }, [orders, searchQuery]);

    // CSV Export Handler
    const exportCSV = () => {
        if (filteredOrders.length === 0) return;
        const headers = ["订单编号", "下单时间", "客户姓名", "电子邮箱", "联系电话", "目的地国家", "收货地址", "邮编", "总金额(USD)", "订单状态", "快递公司", "运单号", "流量归属", "内部备注"];
        const rows = filteredOrders.map(o => [
            o.order_number,
            new Date(o.created_at).toLocaleString(),
            `"${o.customer_name || ''}"`,
            `"${o.customer_email || ''}"`,
            `"${o.customer_phone || ''}"`,
            `"${o.shipping_country || ''}"`,
            `"${(o.shipping_address || '').replace(/"/g, '""')}"`,
            `"${o.postal_code || ''}"`,
            o.final_total,
            o.payment_status,
            o.carrier || '',
            o.tracking_number || '',
            o.partner_name ? `合伙人:${o.partner_name}` : '自然流量',
            `"${(o.admin_notes || '').replace(/"/g, '""')}"`
        ]);
        const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `pepmake_orders_${new Date().toISOString().slice(0,10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    // Cost & Profit Calculator — uses product_specs from D1
    const parsedCostAnalysis = useMemo(() => {
        const lines = costInputText.split('\n');
        const items = [];
        let totalSalesUsd = 0;
        let totalCostRmb = 0;

        // Build lookup: abbreviation → spec (cheapest match by unit_price)
        const abbrMap = new Map();
        for (const s of productSpecs) {
            const key = (s.abbreviation || s.product_id || '').toLowerCase();
            if (!abbrMap.has(key) || s.unit_price < abbrMap.get(key).unit_price) {
                abbrMap.set(key, s);
            }
        }

        lines.forEach(line => {
            const trimmed = line.trim();
            if (!trimmed) return;
            const parts = trimmed.split(/\s+/);
            if (parts.length < 2) return;

            const qty = parseInt(parts[0], 10) || 1;
            const code = parts[1].toLowerCase();
            const spec = abbrMap.get(code);

            const unitPriceUsd = spec ? spec.unit_price : 0;
            const unitCostRmb = spec ? (spec.cost_rmb || 0) : 0;
            const lineSalesUsd = unitPriceUsd * qty;
            const lineCostRmb = unitCostRmb * qty;

            totalSalesUsd += lineSalesUsd;
            totalCostRmb += lineCostRmb;

            items.push({
                qty,
                code: code.toUpperCase(),
                name: spec ? `${spec.product_name} ${spec.specification}` : `未知 (${code.toUpperCase()})`,
                unitPriceUsd,
                unitCostRmb,
                lineSalesUsd,
                lineCostRmb,
                found: !!spec
            });
        });

        const estShippingUsd = parseFloat(costShippingInput) || 0;
        const totalSalesRmb = totalSalesUsd * EXCHANGE_RATE;
        const totalExpenseRmb = totalCostRmb + (estShippingUsd * EXCHANGE_RATE);
        const netProfitRmb = totalSalesRmb - totalExpenseRmb;
        const profitMargin = totalSalesRmb > 0 ? (netProfitRmb / totalSalesRmb * 100).toFixed(1) : '0.0';

        return {
            items,
            totalSalesUsd,
            totalSalesRmb,
            totalCostRmb,
            estShippingUsd,
            totalExpenseRmb,
            netProfitRmb,
            profitMargin
        };
    }, [costInputText, costShippingInput, productSpecs]);

    // Render Login Screen (Simplified Chinese + Native PEPMAKE Theme)
    if (!isAuthenticated) {
        return (
            <>
            <Helmet>
                <meta name="robots" content="noindex, nofollow" />
            </Helmet>
            <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'var(--page-top) 20px', background: 'var(--bg-primary)' }}>
                <div style={{
                    width: '100%', maxWidth: '420px', background: 'var(--bg-primary)', border: '1px solid var(--border-light)',
                    borderRadius: 'var(--border-radius-md)', padding: '40px 30px', boxShadow: 'var(--shadow-md)', textAlign: 'center'
                }}>
                    <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px', fontFamily: 'var(--font-heading)' }}>
                        PEP<span style={{ color: 'var(--text-primary)' }}>MAKE</span> <span style={{ fontSize: '0.75rem', background: 'var(--bg-tertiary)', color: 'var(--text-primary)', padding: '3px 10px', borderRadius: '20px', border: '1px solid var(--border-light)', verticalAlign: 'middle' }}>管理后台</span>
                    </div>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '30px' }}>
                        运营管理与订单履约控制中心
                    </p>

                    <form onSubmit={handleLogin}>
                        <div style={{ marginBottom: '20px', textAlign: 'left' }}>
                            <label style={{ display: 'block', color: 'var(--text-primary)', fontSize: '0.85rem', marginBottom: '6px', fontWeight: 600 }}>
                                管理员密码
                            </label>
                            <input
                                type="password"
                                value={passwordInput}
                                onChange={(e) => setPasswordInput(e.target.value)}
                                placeholder="请输入管理员密码..."
                                required
                                style={{
                                    width: '100%', padding: '12px 16px', background: 'var(--bg-primary)', border: '1px solid var(--border-light)',
                                    borderRadius: 'var(--border-radius-sm)', color: 'var(--text-primary)', fontSize: '0.95rem', outline: 'none'
                                }}
                            />
                            <div style={{ marginTop: '8px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                提示：高级超级管理员密码可解锁“成本与利润核算面板”。
                            </div>
                        </div>

                        {authError && (
                            <div style={{ color: '#ef4444', fontSize: '0.85rem', marginBottom: '15px', background: 'var(--bg-primary)', padding: '10px', borderRadius: 'var(--border-radius-sm)', border: '1px solid rgba(239,68,68,0.35)' }}>
                                {authError}
                            </div>
                        )}

                        <button
                            type="submit"
                            style={{
                                width: '100%', padding: '12px', background: 'var(--text-primary)',
                                color: '#ffffff', border: 'none', borderRadius: 'var(--border-radius-sm)', fontWeight: 700, fontSize: '0.95rem', cursor: 'pointer',
                                boxShadow: 'var(--shadow-sm)', transition: 'var(--transition-smooth)'
                            }}
                        >
                            登录管理后台 →
                        </button>
                    </form>
                </div>
            </div>
            </>
        );
    }

    return (
        <>
        <Helmet>
            <meta name="robots" content="noindex, nofollow" />
        </Helmet>
        <div style={{ minHeight: '90vh', padding: 'var(--page-top) 20px 30px', width: '92%', maxWidth: '1920px', margin: '0 auto', background: 'var(--bg-primary)', color: 'var(--text-secondary)' }}>
            
            {/* Top Header Bar */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px', flexWrap: 'wrap', gap: '15px', borderBottom: '1px solid var(--border-light)', paddingBottom: '20px' }}>
                <div>
                    <h1 style={{ color: 'var(--text-primary)', fontSize: '1.75rem', margin: 0, fontWeight: 800, fontFamily: 'var(--font-heading)' }}>
                        PEP<span style={{ color: 'var(--text-primary)' }}>MAKE</span> <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 400 }}>运营管理控制中心</span>
                    </h1>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    {isSuperAdmin && (
                        <span style={{ fontSize: '0.8rem', background: 'var(--bg-tertiary)', color: 'var(--text-primary)', border: '1px solid var(--border-light)', padding: '5px 14px', borderRadius: '20px', fontWeight: 700 }}>
                            超级管理员 (全权限解锁)
                        </span>
                    )}
                    <button
                        onClick={handleLogout}
                        style={{
                            padding: '10px 22px', background: 'var(--bg-primary)', color: 'var(--text-primary)', border: '1px solid var(--border-light)',
                            borderRadius: 'var(--border-radius-sm)', cursor: 'pointer', fontWeight: 800, fontSize: '0.9rem', transition: 'var(--transition-smooth)',
                            display: 'flex', alignItems: 'center', gap: '6px', boxShadow: 'var(--shadow-sm)'
                        }}
                    >
                        安全退出登录 (Logout)
                    </button>
                </div>
            </div>

            {/* Navigation Tabs (With Logout Action Button) */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-light)', paddingBottom: '16px', marginBottom: '30px', gap: '12px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', gap: '12px', overflowX: 'auto' }}>
                    <button
                        onClick={() => setActiveTab('orders')}
                        style={{
                            padding: '12px 22px', borderRadius: 'var(--border-radius-sm)', border: '1px solid', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer',
                            background: activeTab === 'orders' ? 'var(--bg-primary)' : 'transparent',
                            borderColor: activeTab === 'orders' ? 'var(--text-primary)' : 'var(--border-light)',
                            color: activeTab === 'orders' ? 'var(--text-primary)' : 'var(--text-secondary)',
                            transition: 'var(--transition-smooth)'
                        }}
                    >
                        订单履约与物流发货
                    </button>
                    <button
                        onClick={() => setActiveTab('shipping')}
                        style={{
                            padding: '12px 22px', borderRadius: 'var(--border-radius-sm)', border: '1px solid', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer',
                            background: activeTab === 'shipping' ? 'var(--bg-primary)' : 'transparent',
                            borderColor: activeTab === 'shipping' ? 'var(--text-primary)' : 'var(--border-light)',
                            color: activeTab === 'shipping' ? 'var(--text-primary)' : 'var(--text-secondary)',
                            transition: 'var(--transition-smooth)'
                        }}
                    >
                        全球运费规则管理 (D1)
                    </button>
                    <button
                        onClick={() => setActiveTab('partners')}
                        style={{
                            padding: '12px 22px', borderRadius: 'var(--border-radius-sm)', border: '1px solid', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer',
                            background: activeTab === 'partners' ? 'var(--bg-primary)' : 'transparent',
                            borderColor: activeTab === 'partners' ? 'var(--text-primary)' : 'var(--border-light)',
                            color: activeTab === 'partners' ? 'var(--text-primary)' : 'var(--text-secondary)',
                            transition: 'var(--transition-smooth)'
                        }}
                    >
                        合伙人抵扣余额监控
                    </button>
                    <button
                        onClick={() => setActiveTab('partnerRequests')}
                        style={{
                            padding: '12px 22px', borderRadius: 'var(--border-radius-sm)', border: '1px solid', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer',
                            background: activeTab === 'partnerRequests' ? 'var(--bg-primary)' : 'transparent',
                            borderColor: activeTab === 'partnerRequests' ? 'var(--text-primary)' : 'var(--border-light)',
                            color: activeTab === 'partnerRequests' ? 'var(--text-primary)' : 'var(--text-secondary)',
                            transition: 'var(--transition-smooth)'
                        }}
                    >
                        合作申请
                    </button>
                    <button
                        onClick={() => setActiveTab('regionalPartners')}
                        style={{
                            padding: '12px 22px', borderRadius: 'var(--border-radius-sm)', border: '1px solid', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer',
                            background: activeTab === 'regionalPartners' ? 'var(--bg-primary)' : 'transparent',
                            borderColor: activeTab === 'regionalPartners' ? 'var(--text-primary)' : 'var(--border-light)',
                            color: activeTab === 'regionalPartners' ? 'var(--text-primary)' : 'var(--text-secondary)',
                            transition: 'var(--transition-smooth)'
                        }}
                    >
                        区域合作伙伴
                    </button>
                    <button
                        onClick={() => setActiveTab('messages')}
                        style={{
                            padding: '12px 22px', borderRadius: 'var(--border-radius-sm)', border: '1px solid', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer',
                            background: activeTab === 'messages' ? 'var(--bg-primary)' : 'transparent',
                            borderColor: activeTab === 'messages' ? 'var(--text-primary)' : 'var(--border-light)',
                            color: activeTab === 'messages' ? 'var(--text-primary)' : 'var(--text-secondary)',
                            transition: 'var(--transition-smooth)'
                        }}
                    >
                        消息与定制咨询
                    </button>
                    {isSuperAdmin && (
                        <button
                            onClick={() => setActiveTab('calculator')}
                            style={{
                                padding: '12px 22px', borderRadius: 'var(--border-radius-sm)', border: '1px solid', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer',
                                background: activeTab === 'calculator' ? 'var(--bg-primary)' : 'transparent',
                                borderColor: activeTab === 'calculator' ? 'var(--text-primary)' : 'var(--border-light)',
                                color: activeTab === 'calculator' ? 'var(--text-primary)' : 'var(--text-secondary)',
                                transition: 'var(--transition-smooth)'
                            }}
                        >
                            成本与纯利润快捷核算
                        </button>
                    )}
                </div>

            </div>

            {/* TAB 1: ORDERS FULFILLMENT */}
            {activeTab === 'orders' && (
                <div>
                    {/* Status Filter Bar & Search */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '14px' }}>
                        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                            {[
                                { key: 'all', label: '全部订单' },
                                { key: 'Pending', label: '待支付' },
                                { key: 'ManualPending', label: '手动待确认' },
                                { key: 'Paid', label: '已支付 (待发货)' },
                                { key: 'Shipped', label: '已发货' },
                                { key: 'Underpaid', label: '少付异常' }
                            ].map(st => (
                                <button
                                    key={st.key}
                                    onClick={() => setOrderFilter(st.key)}
                                    style={{
                                        padding: '8px 16px', borderRadius: '20px', border: '1px solid var(--border-light)', fontSize: '0.8rem', cursor: 'pointer',
                                        background: orderFilter === st.key ? 'var(--bg-primary)' : 'transparent',
                                        color: orderFilter === st.key ? 'var(--text-primary)' : 'var(--text-secondary)', fontWeight: 600,
                                        transition: 'var(--transition-smooth)'
                                    }}
                                >
                                    {st.label}
                                </button>
                            ))}
                        </div>

                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="检索订单号/客户名/邮箱/运单号..."
                                style={{ padding: '8px 14px', background: 'var(--bg-primary)', border: '1px solid var(--border-light)', borderRadius: 'var(--border-radius-sm)', color: 'var(--text-primary)', fontSize: '0.85rem', width: '260px' }}
                            />
                            <button onClick={exportCSV} style={{ padding: '8px 14px', background: 'var(--bg-primary)', color: 'var(--text-primary)', border: '1px solid var(--border-light)', borderRadius: 'var(--border-radius-sm)', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 }}>
                                导出 Excel / CSV
                            </button>
                            <button onClick={() => fetchOrders(orderFilter)} style={{ padding: '8px 14px', background: 'var(--bg-primary)', color: 'var(--text-primary)', border: '1px solid var(--border-light)', borderRadius: 'var(--border-radius-sm)', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 }}>
                                刷新
                            </button>
                        </div>
                    </div>

                    {loadingOrders ? (
                        <div style={{ textAlign: 'center', padding: '50px', color: 'var(--text-muted)' }}>正在从 D1 数据库加载订单数据...</div>
                    ) : filteredOrders.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '60px', background: 'var(--bg-primary)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-light)', color: 'var(--text-muted)' }}>暂无符合条件的订单记录。</div>
                    ) : (
                        <div style={{ overflowX: 'auto', background: 'var(--bg-primary)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-light)', boxShadow: 'var(--shadow-sm)' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                                <thead>
                                    <tr style={{ background: 'var(--bg-tertiary)', color: 'var(--text-primary)', borderBottom: '1px solid var(--border-light)' }}>
                                        <th style={{ padding: '14px 16px' }}>订单编号</th>
                                        <th style={{ padding: '14px 16px' }}>客户信息</th>
                                        <th style={{ padding: '14px 16px' }}>收货目的地 (中文)</th>
                                        <th style={{ padding: '14px 16px' }}>订购明细</th>
                                        <th style={{ padding: '14px 16px' }}>流量归属</th>
                                        <th style={{ padding: '14px 16px' }}>应付总金额</th>
                                        <th style={{ padding: '14px 16px' }}>订单状态</th>
                                        {isSuperAdmin && (
                                            <th style={{ padding: '14px 16px', background: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}>
                                                成本与纯利 (超级管理员)
                                            </th>
                                        )}
                                        <th style={{ padding: '14px 16px' }}>内部备注</th>
                                        <th style={{ padding: '14px 16px', textAlign: 'right' }}>发货履约</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredOrders.map(order => (
                                        <tr key={order.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                                            <td style={{ padding: '14px 16px', fontWeight: 700, color: 'var(--text-primary)' }}>
                                                {order.order_number}
                                                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 400, marginTop: '2px' }}>{new Date(order.created_at).toLocaleString()}</div>
                                            </td>
                                            <td style={{ padding: '14px 16px' }}>
                                                <strong style={{ color: 'var(--text-primary)' }}>{order.customer_name}</strong>
                                                <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>{order.customer_email}</div>
                                                <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{order.customer_phone}</div>
                                            </td>
                                            <td style={{ padding: '14px 16px' }}>
                                                <span style={{ color: 'var(--text-primary)', fontWeight: 700, background: 'var(--bg-tertiary)', padding: '3px 8px', borderRadius: '4px', border: '1px solid var(--border-color)' }}>
                                                    {getCountryCnName(order.shipping_country)}
                                                </span>
                                                <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: '4px' }}>{order.shipping_address}</div>
                                            </td>

                                            {/* Item Magnifier Modal Trigger */}
                                            <td style={{ padding: '14px 16px' }}>
                                                <button
                                                    onClick={() => setSelectedOrderForItems(order)}
                                                    style={{
                                                        padding: '6px 12px', background: 'var(--bg-tertiary)', color: 'var(--text-primary)',
                                                        border: '1px solid var(--border-light)', borderRadius: '20px', fontWeight: 700, cursor: 'pointer', fontSize: '0.78rem'
                                                    }}
                                                >
                                                    查看明细 ({order.items ? order.items.length : 0}件)
                                                </button>
                                            </td>

                                            {/* Attribution Column */}
                                            <td style={{ padding: '14px 16px' }}>
                                                {order.partner_name ? (
                                                    <div>
                                                        <span style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: '0.8rem' }}>合伙人: {order.partner_name}</span>
                                                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>({order.referrer_code || order.partner_main_code})</div>
                                                    </div>
                                                ) : (
                                                    <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>自然流量 (Organic)</span>
                                                )}
                                            </td>

                                            <td style={{ padding: '14px 16px', fontWeight: 700, color: 'var(--text-primary)' }}>
                                                ${parseFloat(order.final_total).toFixed(2)} USD
                                            </td>
                                            <td style={{ padding: '14px 16px' }}>
                                                <span style={{
                                                    padding: '4px 12px', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 700,
                                                    background: order.fulfillment_status === 'Shipped' ? 'rgba(14, 165, 233, 0.15)' : order.payment_status === 'Paid' || order.payment_status === 'Confirmed' ? 'var(--bg-tertiary)' : order.payment_status === 'ProofRejected' || order.payment_status === 'Failed' || order.payment_status === 'Expired' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(245, 158, 11, 0.15)',
                                                    color: order.fulfillment_status === 'Shipped' ? 'var(--accent-blue)' : order.payment_status === 'Paid' || order.payment_status === 'Confirmed' ? 'var(--text-primary)' : order.payment_status === 'ProofRejected' || order.payment_status === 'Failed' || order.payment_status === 'Expired' ? '#ef4444' : 'var(--text-secondary)',
                                                    border: '1px solid rgba(0,0,0,0.05)'
                                                }}>
                                                    {{Pending:'待支付',ManualPending:'待审核',ProofSubmitted:'凭证已提交',ProofRejected:'凭证被拒',Paid:'已支付',Confirmed:'已确认',Completed:'已完成',Failed:'支付失败',Expired:'已过期',Underpaid:'少付异常',Cancelled:'已取消',Refunded:'已退款',Shipped:'已发货'}[order.payment_status] || order.payment_status}
                                                </span>
                                            </td>

                                            {/* SuperAdmin Cost & Profit Breakdown Column */}
                                            {isSuperAdmin && (() => {
                                                const costData = calculateOrderCostAndProfit(order, productSpecsMap);
                                                return (
                                                    <td style={{ padding: '14px 16px', background: 'rgba(14, 165, 233, 0.04)' }}>
                                                        <div style={{ fontSize: '0.78rem', color: '#ef4444' }}>
                                                            成本: <strong>￥{costData.itemCostRmb.toFixed(0)}</strong>
                                                        </div>
                                                        <div style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '2px' }}>
                                                            纯利: <strong>+￥{costData.netProfitRmb.toFixed(0)}</strong>
                                                        </div>
                                                        <div style={{ fontSize: '0.72rem', color: 'var(--text-primary)', fontWeight: 700 }}>
                                                            利润率: {costData.profitMargin}%
                                                        </div>
                                                        {!costData.itemCostRmb && <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>未配置成本</div>}
                                                    </td>
                                                );
                                            })()}

                                            {/* Admin Remark Notes */}
                                            <td style={{ padding: '14px 16px' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                    <span style={{ fontSize: '0.78rem', color: order.admin_notes ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                                                        {order.admin_notes || '无备注'}
                                                    </span>
                                                    <button
                                                        onClick={() => { setSelectedOrderForNotes(order); setNoteInput(order.admin_notes || ''); }}
                                                        style={{ padding: '2px 6px', background: 'transparent', border: '1px solid var(--border-color)', borderRadius: '4px', cursor: 'pointer', fontSize: '0.75rem' }}
                                                    >
                                                        📝
                                                    </button>
                                                </div>
                                            </td>

                                            <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                                                {(() => {
                                                    // Approve/Reject for pending manual review
                                                    if (order.payment_status === 'ManualPending' || order.payment_status === 'ProofSubmitted') {
                                                        return (
                                                            <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                                                                <button onClick={() => { setSelectedOrderForConfirm(order); setConfirmAction('approve'); setApproveMessage(''); }}
                                                                    style={{ padding: '6px 10px', background: 'var(--accent-ink)', color: '#fff', border: 'none', borderRadius: '4px', fontWeight: 700, cursor: 'pointer', fontSize: '0.75rem' }}>
                                                                    Approve</button>
                                                                <button onClick={() => { setSelectedOrderForConfirm(order); setConfirmAction('reject'); setConfirmFeedback(''); }}
                                                                    style={{ padding: '6px 10px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: '4px', fontWeight: 700, cursor: 'pointer', fontSize: '0.75rem' }}>
                                                                    Reject</button>
                                                            </div>
                                                        );
                                                    }
                                                    // Paid — active ship button
                                                    if (order.payment_status === 'Paid' || order.payment_status === 'Confirmed') {
                                                        return (
                                                            <button onClick={() => { setSelectedOrderForFulfill(order); setTrackingInput(order.tracking_number || ''); }}
                                                                style={{ padding: '8px 14px', background: 'var(--text-primary)', color: '#fff', border: 'none', borderRadius: 'var(--border-radius-sm)', fontWeight: 700, cursor: 'pointer', fontSize: '0.8rem', boxShadow: 'var(--shadow-sm)' }}>
                                                                {order.tracking_number ? '修改单号' : '发货 / 填单号'}
                                                            </button>
                                                        );
                                                    }
                                                    // Pending / other — no actions available
                                                    return null;
                                                })()}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* TAB 2: SHIPPING RATES MANAGEMENT */}
            {activeTab === 'shipping' && (
                <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                        <h3 style={{ color: 'var(--text-primary)', margin: 0, fontFamily: 'var(--font-heading)' }}>全球物流渠道资费规则 (Cloudflare D1 数据库)</h3>
                        <button onClick={() => openEditRate(null)} style={{ padding: '10px 18px', background: 'var(--text-primary)', color: '#ffffff', border: 'none', borderRadius: 'var(--border-radius-sm)', fontWeight: 700, cursor: 'pointer' }}>
                            + 新增国家运费规则
                        </button>
                    </div>

                    {loadingRates ? (
                        <div style={{ textAlign: 'center', padding: '50px', color: 'var(--text-muted)' }}>正在加载运费规则...</div>
                    ) : (
                        <div style={{ overflowX: 'auto', background: 'var(--bg-primary)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-light)', boxShadow: 'var(--shadow-sm)' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                                <thead>
                                    <tr style={{ background: 'var(--bg-tertiary)', color: 'var(--text-primary)', borderBottom: '1px solid var(--border-light)' }}>
                                        <th style={{ padding: '14px 16px' }}>国家代码</th>
                                        <th style={{ padding: '14px 16px' }}>国家名称 (中文映射)</th>
                                        <th style={{ padding: '14px 16px' }}>渠道专线名称</th>
                                        <th style={{ padding: '14px 16px' }}>首重价格 (0.5kg)</th>
                                        <th style={{ padding: '14px 16px' }}>续重单价 (/0.5kg)</th>
                                        <th style={{ padding: '14px 16px' }}>预计时效</th>
                                        <th style={{ padding: '14px 16px', textAlign: 'right' }}>操作</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {shippingRates.map(rate => (
                                        <tr key={rate.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                                            <td style={{ padding: '14px 16px', fontWeight: 700, color: 'var(--text-primary)' }}>{rate.country_code}</td>
                                            <td style={{ padding: '14px 16px', color: 'var(--text-primary)' }}>{getCountryCnName(rate.country_code)}</td>
                                            <td style={{ padding: '14px 16px' }}>{rate.channel_name}</td>
                                            <td style={{ padding: '14px 16px', fontWeight: 700, color: 'var(--text-primary)' }}>${rate.base_price.toFixed(2)} USD</td>
                                            <td style={{ padding: '14px 16px', fontWeight: 700, color: 'var(--text-secondary)' }}>+${rate.extra_price.toFixed(2)} USD</td>
                                            <td style={{ padding: '14px 16px' }}>{rate.estimated_days}</td>
                                            <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                                                <button onClick={() => openEditRate(rate)} style={{ padding: '6px 12px', background: 'var(--bg-tertiary)', color: 'var(--text-primary)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-sm)', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600 }}>
                                                    编辑
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* TAB 3: PARTNERS STORE CREDIT MONITOR */}
            {activeTab === 'partners' && (
                <div>
                    <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-light)', padding: '14px 20px', borderRadius: 'var(--border-radius-sm)', marginBottom: '24px', color: 'var(--text-primary)', fontSize: '0.85rem', fontWeight: 500 }}>
                        <strong>抵扣政策说明：</strong> 合伙人推广佣金累计为商城 Store Credit 抵扣余额，<strong>不可直接提现为 USDT</strong>。合伙人在购买产品结账时可 100% 用于抵扣订单金额。
                    </div>

                    {loadingPartners ? (
                        <div style={{ textAlign: 'center', padding: '50px', color: 'var(--text-muted)' }}>正在加载合伙人数据...</div>
                    ) : (
                        <div style={{ overflowX: 'auto', background: 'var(--bg-primary)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-light)', boxShadow: 'var(--shadow-sm)' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                                <thead>
                                    <tr style={{ background: 'var(--bg-tertiary)', color: 'var(--text-primary)', borderBottom: '1px solid var(--border-light)' }}>
                                        <th style={{ padding: '14px 16px' }}>合伙人姓名</th>
                                        <th style={{ padding: '14px 16px' }}>电子邮箱</th>
                                        <th style={{ padding: '14px 16px' }}>主推广码</th>
                                        <th style={{ padding: '14px 16px' }}>已付订单数</th>
                                        <th style={{ padding: '14px 16px' }}>累计赚取佣金</th>
                                        <th style={{ padding: '14px 16px' }}>已使用抵扣额度</th>
                                        <th style={{ padding: '14px 16px' }}>剩余可用抵扣余额</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {partners.map(p => (
                                        <tr key={p.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                                            <td style={{ padding: '14px 16px', fontWeight: 700, color: 'var(--text-primary)' }}>{p.name}</td>
                                            <td style={{ padding: '14px 16px' }}>{p.email}</td>
                                            <td style={{ padding: '14px 16px', color: 'var(--text-primary)', fontWeight: 700 }}>{p.main_code}</td>
                                            <td style={{ padding: '14px 16px' }}>{p.totalOrders} 笔单</td>
                                            <td style={{ padding: '14px 16px', color: 'var(--text-primary)', fontWeight: 700 }}>${p.totalEarned.toFixed(2)} USD</td>
                                            <td style={{ padding: '14px 16px', color: '#ef4444' }}>-${p.totalDeducted.toFixed(2)} USD</td>
                                            <td style={{ padding: '14px 16px', color: 'var(--text-primary)', fontWeight: 800, fontSize: '0.95rem' }}>${p.storeCreditBalance.toFixed(2)} USD</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* TAB 4: SUPERADMIN COST & PROFIT CALCULATOR */}
            {activeTab === 'partnerRequests' && (
                <div>
                    <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 18px 0' }}>合作申请审核</h2>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px', alignItems: 'center' }}>
                        {['all','pending','confirmed','closed'].map(st => (
                            <button key={st} type="button" onClick={() => { setReqFilter(st); setTimeout(fetchPartnerRequests, 0); }} style={{ padding: '6px 14px', borderRadius: '20px', border: '1px solid var(--border-light)', fontSize: '0.8rem', cursor: 'pointer', background: reqFilter === st ? 'var(--bg-primary)' : 'transparent', color: reqFilter === st ? '#fff' : 'var(--text-secondary)', fontWeight: 600 }}>
                                {st === 'all' ? '全部' : st === 'pending' ? '待处理' : st === 'confirmed' ? '已确认' : '已关闭'}
                            </button>
                        ))}
                        <input value={reqNote} onChange={e => setReqNote(e.target.value)} placeholder="填写处理备注/审核结果：" style={{ flex: 1, minWidth: '180px', height: 36, padding: '0 12px', fontSize: '0.85rem', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-light)', background: 'var(--bg-primary)', color: 'var(--text-primary)' }} />
                    </div>
                    {partnerRequests.length === 0 ? (
                        <p style={{ color: 'var(--text-muted)' }}>暂无待处理</p>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                            {partnerRequests.map(rq => (
                                <div key={rq.id} style={{ padding: '18px', border: '1px solid var(--border-light)', borderRadius: 'var(--border-radius-md)', background: 'var(--bg-primary)' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
                                        <strong style={{ color: 'var(--text-primary)' }}>#{rq.id} {rq.customer_name}</strong>
                                        <span style={{ fontSize: '0.78rem', padding: '3px 10px', borderRadius: '12px', background: rq.status === 'pending' ? 'rgba(245,158,11,0.15)' : (rq.status === 'confirmed' ? 'rgba(16,185,129,0.15)' : 'rgba(148,163,184,0.15)' ), color: rq.status === 'pending' ? 'var(--text-secondary)' : (rq.status === 'confirmed' ? 'var(--accent-ink)' : '#94a3b8'), fontWeight: 700 }}>{rq.status === 'pending' ? '待处理' : rq.status === 'confirmed' ? '已确认' : '已关闭'}</span>
                                    </div>
                                    <div style={{ fontSize: '0.85rem', lineHeight: 1.7, color: 'var(--text-secondary)' }}>
                                        申请：{rq.partner_name}（{rq.partner_country}）<br />
                                        邮箱：{rq.email} · {(rq.contact_type === 'whatsapp' ? 'WhatsApp' : 'Telegram')}：{rq.contact_value}<br />
                                        国家：{rq.country || '-'} · 需求：{rq.requirement}
                                        {rq.admin_note ? <div style={{ marginTop: '6px', color: 'var(--text-muted)', fontSize: '0.8rem' }}>备注：{rq.admin_note}</div> : null}
                                    </div>
                                    <div style={{ display: 'flex', gap: '8px', marginTop: '12px', flexWrap: 'wrap' }}>
                                        {rq.status === 'pending' && (
                                            <button type="button" onClick={() => confirmPartnerRequest(rq.id)} style={{ padding: '8px 16px', background: 'var(--accent-ink)', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 700, cursor: 'pointer' }}>确认通过该申请</button>
                                        )}
                                        {rq.status !== 'closed' && (
                                            <button type="button" onClick={() => closePartnerRequest(rq.id)} style={{ padding: '8px 16px', background: 'var(--bg-primary)', color: 'var(--text-secondary)', border: '1px solid var(--border-light)', borderRadius: '6px', cursor: 'pointer' }}>关闭</button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {activeTab === 'regionalPartners' && (
                <div>
                    <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 18px 0' }}>区域合作伙伴</h2>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px', padding: '18px', border: '1px solid var(--border-light)', borderRadius: 'var(--border-radius-md)', marginBottom: '20px', background: 'var(--bg-primary)' }}>
                        <input placeholder="名称" value={rpForm.name} onChange={e => setRpForm({ ...rpForm, name: e.target.value })} style={inputStyle} />
                        <input placeholder="头衔" value={rpForm.title} onChange={e => setRpForm({ ...rpForm, title: e.target.value })} style={inputStyle} />
                        <input list="map-country-codes" placeholder="国家代码 (US)" value={rpForm.code} onChange={e => setRpForm({ ...rpForm, code: e.target.value })} style={inputStyle} />
                        <datalist id="map-country-codes">
                            {Object.keys(mapLocations).map(code => <option key={code} value={code} />)}
                        </datalist>
                        <label>记录类型 <select value={rpForm.record_type} onChange={e => setRpForm({ ...rpForm, record_type: e.target.value })} style={inputStyle}>
                            <option value="partner">区域合作伙伴</option>
                            <option value="customer">反馈客户</option>
                        </select></label>
                        <label><input type="checkbox" checked={rpForm.show_on_map} onChange={e => setRpForm({ ...rpForm, show_on_map: e.target.checked })} /> 在首页地图显示</label>
                        <label>关联反馈文章 <select value={rpForm.feedback_id} onChange={e => setRpForm({ ...rpForm, feedback_id: e.target.value })} style={inputStyle}>
                            <option value="">无</option>
                            {feedbackEntries.map(entry => <option key={entry.id} value={entry.id}>{pickFeedbackText(entry.heading) || entry.id}</option>)}
                        </select></label>
                        <input placeholder="国家" value={rpForm.country} onChange={e => setRpForm({ ...rpForm, country: e.target.value })} style={inputStyle} />
                        <input placeholder="地区" value={rpForm.region} onChange={e => setRpForm({ ...rpForm, region: e.target.value })} style={inputStyle} />
                        <input placeholder="头像链接" value={rpForm.avatar} onChange={e => setRpForm({ ...rpForm, avatar: e.target.value })} style={inputStyle} />
                        <input placeholder="简介" value={rpForm.description} onChange={e => setRpForm({ ...rpForm, description: e.target.value })} style={inputStyle} />
                        <input placeholder="单量上限(每日限额)" value={rpForm.caps} onChange={e => setRpForm({ ...rpForm, caps: e.target.value })} style={inputStyle} />
                        <input placeholder="电子邮箱" value={rpForm.email} onChange={e => setRpForm({ ...rpForm, email: e.target.value })} style={inputStyle} />
                        <input placeholder="电话(打码显示, 如 +595 21xxxx0134)" value={rpForm.phone} onChange={e => setRpForm({ ...rpForm, phone: e.target.value })} style={inputStyle} />
                        <input placeholder="语言(如 Español · English)" value={rpForm.languages} onChange={e => setRpForm({ ...rpForm, languages: e.target.value })} style={inputStyle} />
                        <input placeholder="排序" value={rpForm.sort_order} onChange={e => setRpForm({ ...rpForm, sort_order: e.target.value })} style={inputStyle} />
                        <div style={{ display: 'flex', gap: '8px', gridColumn: '1 / -1' }}>
                            <button type="button" onClick={() => saveRegionalPartner(rpForm.id ? 'update' : 'create')} style={{ padding: '10px 20px', background: 'var(--text-primary)', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 700, cursor: 'pointer' }}>{rpForm.id ? '保存修改' : '新增伙伴'}</button>
                            {rpForm.id && <button type="button" onClick={() => setRpForm({ id: '', name: '', title: '', code: '', country: '', region: '', avatar: '', description: '', caps: '', email: '', linkedin: '', phone: '', languages: '', sort_order: '', is_active: true, record_type: 'partner', show_on_map: true, feedback_id: '' })} style={{ padding: '10px 20px', background: 'var(--bg-primary)', border: '1px solid var(--border-light)', borderRadius: '6px', cursor: 'pointer' }}>重置</button>}
                        </div>
                    </div>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                        <thead>
                            <tr style={{ textAlign: 'left', color: 'var(--text-muted)' }}>
                                <th style={{ padding: '8px' }}>名称</th><th style={{ padding: '8px' }}>国家</th><th style={{ padding: '8px' }}>地区</th><th style={{ padding: '8px' }}>类型</th><th style={{ padding: '8px' }}>首页地图</th><th style={{ padding: '8px' }}>状态</th><th style={{ padding: '8px' }}>操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rpPartners.map(p => (
                                <tr key={p.id} style={{ borderTop: '1px solid var(--border-light)' }}>
                                    <td style={{ padding: '8px', color: 'var(--text-primary)', fontWeight: 600 }}>{p.name}</td>
                                    <td style={{ padding: '8px' }}>{p.country}</td>
                                    <td style={{ padding: '8px' }}>{p.region}</td>
                                    <td>{p.record_type === 'customer' ? '反馈客户' : '合作伙伴'}</td>
                                    <td>{p.show_on_map ? '显示' : '隐藏'}</td>
                                    <td style={{ padding: '8px', color: p.is_active ? 'var(--accent-ink)' : '#ef4444' }}>{p.is_active ? '启用' : '停用'}</td>
                                    <td style={{ padding: '8px', display: 'flex', gap: '6px' }}>
                                        <button type="button" onClick={() => setRpForm({ id: String(p.id), name: p.name || '', title: p.title || '', code: p.code || '', country: p.country || '', region: p.region || '', avatar: p.avatar || '', description: p.description || '', caps: (p.caps || []).join(', '), email: p.email || '', linkedin: p.linkedin || '', phone: p.phone || '', languages: p.languages || '', sort_order: String(p.sort_order || ''), is_active: !!p.is_active, record_type: p.record_type, show_on_map: !!p.show_on_map, feedback_id: p.feedback_id || '' })} style={{ padding: '5px 10px', background: 'var(--bg-primary)', border: '1px solid var(--border-light)', borderRadius: '5px', cursor: 'pointer' }}>编辑</button>
                                        <button type="button" onClick={() => toggleRegionalPartner(p.id)} style={{ padding: '5px 10px', background: 'var(--bg-primary)', border: '1px solid var(--border-light)', borderRadius: '5px', cursor: 'pointer' }}>{p.is_active ? '停用' : '启用'}</button>
                                        <button type="button" onClick={() => deleteRegionalPartner(p.id)} style={{ padding: '5px 10px', background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '5px', cursor: 'pointer' }}>删除</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {activeTab === 'messages' && (
                <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '10px' }}>
                        <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>消息与定制咨询（只读）</h2>
                        <button type="button" onClick={fetchMessages} style={{ padding: '8px 16px', background: 'var(--bg-primary)', border: '1px solid var(--border-light)', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, color: 'var(--text-primary)' }}>{loadingMessages ? '刷新中…' : '刷新'}</button>
                    </div>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginTop: 0, marginBottom: '22px' }}>
                        此页面仅供查看，不提供修改或删除操作。新增的记录会同时发送邮件提醒到 STAFF_NOTIFY_EMAIL（orders@pepmake.com）。
                    </p>

                    <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 12px 0' }}>联系表单消息（{contactMessages.length}）</h3>
                    {contactMessages.length === 0 ? (
                        <p style={{ color: 'var(--text-muted)', marginBottom: '26px' }}>暂无联系表单消息</p>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '26px' }}>
                            {contactMessages.map(m => (
                                <div key={m.id} style={{ padding: '16px', border: '1px solid var(--border-light)', borderRadius: 'var(--border-radius-md)', background: 'var(--bg-primary)' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                                        <strong style={{ color: 'var(--text-primary)' }}>{m.message_id} · {m.name}</strong>
                                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{String(m.created_at || '')}</span>
                                    </div>
                                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                                        <a href={'mailto:' + m.email} style={{ color: 'var(--accent-ink)' }}>{m.email}</a>
                                        {m.handle ? ' · ' + m.channel + '：' + m.handle : (m.channel && m.channel !== 'email' ? ' · 偏好渠道：' + m.channel : '')}
                                        <div style={{ marginTop: '8px', whiteSpace: 'pre-wrap', color: 'var(--text-primary)' }}>{m.message}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 12px 0' }}>定制合成咨询（{customInquiries.length}）</h3>
                    {customInquiries.length === 0 ? (
                        <p style={{ color: 'var(--text-muted)' }}>暂无定制咨询</p>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {customInquiries.map(q => (
                                <div key={q.id} style={{ padding: '16px', border: '1px solid var(--border-light)', borderRadius: 'var(--border-radius-md)', background: 'var(--bg-primary)' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                                        <strong style={{ color: 'var(--text-primary)' }}>{q.inquiry_id} · {q.name}</strong>
                                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{String(q.created_at || '')}</span>
                                    </div>
                                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                                        <a href={'mailto:' + q.email} style={{ color: 'var(--accent-ink)' }}>{q.email}</a>
                                        {q.file_url ? <span> · <a href={q.file_url} target="_blank" rel="noreferrer" style={{ color: 'var(--accent-ink)' }}>下载附件 {q.file_name || ''}</a></span> : null}
                                        <div style={{ marginTop: '8px', whiteSpace: 'pre-wrap', color: 'var(--text-primary)' }}>{q.specifications || '（未填写规格说明）'}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {activeTab === 'calculator' && isSuperAdmin && (
                <div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.6fr', gap: '25px' }}>
                        
                        {/* Left Input Box */}
                        <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-light)', borderRadius: 'var(--border-radius-md)', padding: '25px', boxShadow: 'var(--shadow-sm)' }}>
                            <h3 style={{ color: 'var(--text-primary)', marginTop: 0, fontSize: '1.1rem', fontFamily: 'var(--font-heading)' }}>
                                简易成本代码录入
                            </h3>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '15px' }}>
                                请输入每行包含 <strong>数量 简码</strong> 的格式（例如 <code>01 rt40</code> 或 <code>02 cp10</code>）：
                            </p>

                            <textarea
                                rows={8}
                                value={costInputText}
                                onChange={(e) => setCostInputText(e.target.value)}
                                placeholder="输入示例：&#10;01 rt40&#10;01 cp10&#10;02 sema10"
                                style={{
                                    width: '100%', padding: '12px 14px', background: 'var(--bg-primary)', border: '1px solid var(--border-light)',
                                    borderRadius: 'var(--border-radius-sm)', color: 'var(--text-primary)', fontFamily: 'monospace', fontSize: '0.95rem',
                                    outline: 'none', resize: 'vertical', marginBottom: '15px'
                                }}
                            />

                            <div style={{ marginBottom: '20px' }}>
                                <label style={{ display: 'block', color: 'var(--text-primary)', fontSize: '0.8rem', marginBottom: '6px', fontWeight: 600 }}>
                                    预估物流快递费 ($ USD)
                                </label>
                                <input
                                    type="number"
                                    step="0.01"
                                    value={costShippingInput}
                                    onChange={(e) => setCostShippingInput(e.target.value)}
                                    style={{ width: '100%', padding: '10px 14px', background: 'var(--bg-primary)', border: '1px solid var(--border-light)', borderRadius: 'var(--border-radius-sm)', color: 'var(--text-primary)', fontSize: '0.9rem' }}
                                />
                            </div>

                            <div style={{ background: 'var(--bg-tertiary)', padding: '14px', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-color)', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                <strong>可用简码（来自 product_specs 表）：</strong>
                                <div style={{ marginTop: '6px', display: 'flex', flexWrap: 'wrap', gap: '4px 12px' }}>
                                    {productSpecs.length === 0 ? (
                                        <span>正在加载产品数据...</span>
                                    ) : (
                                        [...new Set(productSpecs.map(s => s.abbreviation || s.product_id))]
                                            .filter(Boolean)
                                            .map(code => (
                                                <span key={code} style={{ fontFamily: 'monospace', fontWeight: 600, color: 'var(--text-primary)' }}>
                                                    {code.toUpperCase()}
                                                </span>
                                            ))
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Right Realtime Analysis Report */}
                        <div>
                            {/* Summary Counter Cards */}
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '15px', marginBottom: '20px' }}>
                                <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-light)', padding: '16px', borderRadius: 'var(--border-radius-md)' }}>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>预估总售价 (汇率 {EXCHANGE_RATE})</div>
                                    <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                                        ${parsedCostAnalysis.totalSalesUsd.toFixed(2)} <span style={{ fontSize: '0.75rem', fontWeight: 400 }}>USD</span>
                                    </div>
                                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                                        ≈ ￥{parsedCostAnalysis.totalSalesRmb.toFixed(0)} RMB
                                    </div>
                                </div>
                                <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-light)', padding: '16px', borderRadius: 'var(--border-radius-md)' }}>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>货物成本 + 运费</div>
                                    <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#ef4444' }}>
                                        ￥{parsedCostAnalysis.totalExpenseRmb.toFixed(0)} <span style={{ fontSize: '0.75rem', fontWeight: 400 }}>RMB</span>
                                    </div>
                                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                                        (成本 ￥{parsedCostAnalysis.totalCostRmb.toFixed(0)} + 运费 ${parsedCostAnalysis.estShippingUsd})
                                    </div>
                                </div>
                                <div style={{ background: 'rgba(13, 148, 136, 0.1)', border: '1px solid rgba(13, 148, 136, 0.3)', padding: '16px', borderRadius: 'var(--border-radius-md)' }}>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-primary)', marginBottom: '4px', fontWeight: 700 }}>预估纯利润</div>
                                    <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                                        +￥{parsedCostAnalysis.netProfitRmb.toFixed(0)} <span style={{ fontSize: '0.75rem', fontWeight: 400 }}>RMB</span>
                                    </div>
                                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                                        纯利润率: {parsedCostAnalysis.profitMargin}%
                                    </div>
                                </div>
                            </div>

                            {/* Itemized Calculation Breakdown Table */}
                            <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-light)', borderRadius: 'var(--border-radius-md)', overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
                                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                                    <thead>
                                        <tr style={{ background: 'var(--bg-tertiary)', color: 'var(--text-primary)', borderBottom: '1px solid var(--border-light)' }}>
                                            <th style={{ padding: '12px 14px' }}>数量</th>
                                            <th style={{ padding: '12px 14px' }}>简码</th>
                                            <th style={{ padding: '12px 14px' }}>匹配商品规格</th>
                                            <th style={{ padding: '12px 14px' }}>单价 (USD)</th>
                                            <th style={{ padding: '12px 14px' }}>成本 (￥RMB)</th>
                                            <th style={{ padding: '12px 14px' }}>小计售价 (USD)</th>
                                            <th style={{ padding: '12px 14px', textAlign: 'right' }}>小计利润 (￥RMB)</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {parsedCostAnalysis.items.map((it, idx) => (
                                            <tr key={idx} style={{ borderBottom: '1px solid var(--border-light)' }}>
                                                <td style={{ padding: '12px 14px', fontWeight: 700, color: 'var(--text-primary)' }}>{it.qty} 盒</td>
                                                <td style={{ padding: '12px 14px', fontFamily: 'monospace', fontWeight: 700, color: 'var(--text-primary)' }}>{it.code}</td>
                                                <td style={{ padding: '12px 14px', fontWeight: 600, color: 'var(--text-primary)' }}>{it.name}{!it.found && <span style={{ color: '#ef4444', fontSize: '0.7rem' }}>未找到</span>}</td>
                                                <td style={{ padding: '12px 14px', color: 'var(--text-primary)', fontWeight: 600 }}>${it.unitPriceUsd.toFixed(2)}</td>
                                                <td style={{ padding: '12px 14px', color: '#ef4444' }}>{it.unitCostRmb > 0 ? `￥${it.unitCostRmb.toFixed(0)}` : <span style={{ color: 'var(--text-muted)' }}>未配置</span>}</td>
                                                <td style={{ padding: '12px 14px', fontWeight: 700, color: 'var(--text-primary)' }}>${it.lineSalesUsd.toFixed(2)}</td>
                                                <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 700, color: 'var(--text-primary)' }}>+￥{(it.lineSalesUsd * EXCHANGE_RATE - it.lineCostRmb).toFixed(0)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL 1: ORDER ITEMS MAGNIFIER MODAL */}
            {selectedOrderForItems && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(15, 23, 42, 0.75)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
                    <div style={{ width: '100%', maxWidth: '640px', background: 'var(--bg-primary)', border: '1px solid var(--border-light)', borderRadius: 'var(--border-radius-md)', padding: '30px', boxShadow: 'var(--shadow-md)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid var(--border-light)', paddingBottom: '12px' }}>
                            <h3 style={{ color: 'var(--text-primary)', margin: 0, fontFamily: 'var(--font-heading)' }}>
                                订单商品明细 - {selectedOrderForItems.order_number}
                            </h3>
                            <button onClick={() => setSelectedOrderForItems(null)} style={{ padding: '4px 10px', background: 'var(--bg-primary)', color: 'var(--text-primary)', border: '1px solid var(--border-light)', borderRadius: '4px', cursor: 'pointer' }}>关闭</button>
                        </div>

                        <div style={{ marginBottom: '20px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                            <p style={{ margin: '0 0 6px 0' }}><strong>客户姓名：</strong> {selectedOrderForItems.customer_name} ({selectedOrderForItems.customer_email})</p>
                            <p style={{ margin: '0 0 6px 0' }}><strong>目的地：</strong> {getCountryCnName(selectedOrderForItems.shipping_country)} - {selectedOrderForItems.shipping_address}</p>
                        </div>

                        {/* Items Table */}
                        <div style={{ overflowX: 'auto', background: 'var(--bg-primary)', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-light)', marginBottom: '20px' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                                <thead>
                                    <tr style={{ background: 'var(--bg-tertiary)', color: 'var(--text-primary)', borderBottom: '1px solid var(--border-light)' }}>
                                        <th style={{ padding: '10px 12px' }}>商品名称</th>
                                        <th style={{ padding: '10px 12px' }}>规格</th>
                                        <th style={{ padding: '10px 12px' }}>单价 ($ USD)</th>
                                        <th style={{ padding: '10px 12px' }}>数量</th>
                                        <th style={{ padding: '10px 12px', textAlign: 'right' }}>小计</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {selectedOrderForItems.items && selectedOrderForItems.items.map((it, idx) => (
                                        <tr key={idx} style={{ borderBottom: '1px solid var(--border-light)' }}>
                                            <td style={{ padding: '10px 12px', fontWeight: 600, color: 'var(--text-primary)' }}>{it.name}</td>
                                            <td style={{ padding: '10px 12px' }}>{it.specName}</td>
                                            <td style={{ padding: '10px 12px' }}>${parseFloat(it.price).toFixed(2)}</td>
                                            <td style={{ padding: '10px 12px', fontWeight: 700, color: 'var(--text-primary)' }}>x{it.quantity}</td>
                                            <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 700, color: 'var(--text-primary)' }}>
                                                ${(parseFloat(it.price) * it.quantity).toFixed(2)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem', background: 'var(--bg-primary)', padding: '12px 16px', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-light)', marginBottom: isSuperAdmin ? '12px' : '0' }}>
                            <span style={{ color: 'var(--text-secondary)' }}>包邮/运费小计: <strong>${selectedOrderForItems.shipping_fee.toFixed(2)} USD</strong></span>
                            <span style={{ color: 'var(--text-primary)', fontWeight: 800, fontSize: '1rem' }}>实付总额: ${selectedOrderForItems.final_total.toFixed(2)} USD</span>
                        </div>

                        {/* SuperAdmin Cost & Profit Breakdown Card */}
                        {isSuperAdmin && (() => {
                            const c = calculateOrderCostAndProfit(selectedOrderForItems, productSpecsMap);
                            return (
                                <div style={{ background: 'rgba(14, 165, 233, 0.08)', border: '1px solid rgba(14, 165, 233, 0.25)', padding: '14px 16px', borderRadius: 'var(--border-radius-sm)', fontSize: '0.82rem' }}>
                                    <div style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>
                                        超级管理员本单成本与纯利润拆解：
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                                        <div>商品成本: <strong style={{ color: '#ef4444' }}>￥{c.itemCostRmb.toFixed(0)}</strong></div>
                                        <div>营收RMB: <strong style={{ color: 'var(--text-primary)' }}>￥{c.revenueRmb.toFixed(0)}</strong> <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>(汇率 {EXCHANGE_RATE})</span></div>
                                        <div>纯利润: <strong style={{ color: 'var(--text-primary)', fontSize: '0.95rem' }}>+￥{c.netProfitRmb.toFixed(0)}</strong> <span style={{ fontSize: '0.75rem', color: 'var(--text-primary)', fontWeight: 700 }}>({c.profitMargin}%)</span></div>
                                    </div>
                                </div>
                            );
                        })()}
                    </div>
                </div>
            )}

            {/* MODAL 2: ADMIN NOTES MODAL */}
            {selectedOrderForNotes && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(15, 23, 42, 0.75)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
                    <div style={{ width: '100%', maxWidth: '460px', background: 'var(--bg-primary)', border: '1px solid var(--border-light)', borderRadius: 'var(--border-radius-md)', padding: '25px', boxShadow: 'var(--shadow-md)' }}>
                        <h3 style={{ color: 'var(--text-primary)', marginTop: 0, fontFamily: 'var(--font-heading)' }}>
                            修改内部订单备注 - {selectedOrderForNotes.order_number}
                        </h3>

                        <form onSubmit={handleSaveNotesSubmit}>
                            <div style={{ marginBottom: '20px' }}>
                                <label style={{ display: 'block', color: 'var(--text-primary)', fontSize: '0.8rem', marginBottom: '6px', fontWeight: 600 }}>订单内部备注 (商家独占可见)</label>
                                <textarea
                                    rows={4}
                                    value={noteInput}
                                    onChange={(e) => setNoteInput(e.target.value)}
                                    placeholder="请输入内部备注 (例如：客户要求送货前联系、冷链优先发货、补发替换件等)..."
                                    style={{ width: '100%', padding: '10px 14px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-sm)', color: 'var(--text-primary)', fontSize: '0.9rem', outline: 'none' }}
                                />
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                                <button type="button" onClick={() => setSelectedOrderForNotes(null)} style={{ padding: '8px 16px', background: 'var(--bg-primary)', color: 'var(--text-secondary)', border: '1px solid var(--border-light)', borderRadius: 'var(--border-radius-sm)', cursor: 'pointer' }}>取消</button>
                                <button type="submit" disabled={isSavingNotes} style={{ padding: '8px 20px', background: 'var(--text-primary)', color: '#ffffff', border: 'none', borderRadius: 'var(--border-radius-sm)', fontWeight: 700, cursor: 'pointer' }}>
                                    {isSavingNotes ? '正在保存...' : '保存备注'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 3: FULFILLMENT MODAL */}
            {selectedOrderForFulfill && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(15, 23, 42, 0.75)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
                    <div style={{ width: '100%', maxWidth: '480px', background: 'var(--bg-primary)', border: '1px solid var(--border-light)', borderRadius: 'var(--border-radius-md)', padding: '30px', boxShadow: 'var(--shadow-md)' }}>
                        <h3 style={{ color: 'var(--text-primary)', marginTop: 0, fontFamily: 'var(--font-heading)' }}>订单发货履约 - {selectedOrderForFulfill.order_number}</h3>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '20px' }}>
                            录入物流单号后，系统将自动把订单状态更新为<strong>“已发货”</strong>，并实时触发发送发货通知邮件给客户 (<strong>{selectedOrderForFulfill.customer_email}</strong>)。
                        </p>

                        <form onSubmit={handleFulfillSubmit}>
                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', color: 'var(--text-primary)', fontSize: '0.8rem', marginBottom: '6px', fontWeight: 600 }}>物流承运商</label>
                                <select
                                    value={courierInput}
                                    onChange={(e) => setCourierInput(e.target.value)}
                                    style={{ width: '100%', padding: '10px 14px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-sm)', color: 'var(--text-primary)', fontSize: '0.9rem' }}
                                >
                                    {COURIER_OPTIONS.map(c => (
                                        <option key={c.value} value={c.value}>{c.label}</option>
                                    ))}
                                </select>
                            </div>

                            <div style={{ marginBottom: '24px' }}>
                                <label style={{ display: 'block', color: 'var(--text-primary)', fontSize: '0.8rem', marginBottom: '6px', fontWeight: 600 }}>快递运单号 (AWB / Tracking Number)</label>
                                <input
                                    type="text"
                                    value={trackingInput}
                                    onChange={(e) => setTrackingInput(e.target.value)}
                                    placeholder="请输入快递单号 (例如 774899120034)..."
                                    required
                                    style={{ width: '100%', padding: '10px 14px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-sm)', color: 'var(--text-primary)', fontSize: '0.9rem' }}
                                />
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                                <button type="button" onClick={() => setSelectedOrderForFulfill(null)} style={{ padding: '10px 18px', background: 'var(--bg-primary)', color: 'var(--text-secondary)', border: '1px solid var(--border-light)', borderRadius: 'var(--border-radius-sm)', cursor: 'pointer' }}>取消</button>
                                <button type="submit" disabled={isFulfilling} style={{ padding: '10px 22px', background: 'var(--text-primary)', color: '#ffffff', border: 'none', borderRadius: 'var(--border-radius-sm)', fontWeight: 700, cursor: 'pointer', boxShadow: 'var(--shadow-sm)' }}>
                                    {isFulfilling ? '正在触发发送发货邮件...' : '保存并触发发货通知邮件 →'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 4: EDIT SHIPPING RATE MODAL */}
            {editingRate && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(15, 23, 42, 0.75)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
                    <div style={{ width: '100%', maxWidth: '540px', background: 'var(--bg-primary)', border: '1px solid var(--border-light)', borderRadius: 'var(--border-radius-md)', padding: '30px', boxShadow: 'var(--shadow-md)' }}>
                        <h3 style={{ color: 'var(--text-primary)', marginTop: 0, fontFamily: 'var(--font-heading)' }}>配置国家物流运费规则</h3>

                        <form onSubmit={handleSaveRate}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                                <div>
                                    <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.75rem', marginBottom: '4px', fontWeight: 600 }}>国家代码 (如 US, DE)</label>
                                    <input type="text" value={rateForm.countryCode} onChange={e => setRateForm({...rateForm, countryCode: e.target.value})} required style={{ width: '100%', padding: '10px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-sm)', color: 'var(--text-primary)' }} />
                                </div>
                                <div>
                                    <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.75rem', marginBottom: '4px', fontWeight: 600 }}>国家名称</label>
                                    <input type="text" value={rateForm.countryName} onChange={e => setRateForm({...rateForm, countryName: e.target.value})} required style={{ width: '100%', padding: '10px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-sm)', color: 'var(--text-primary)' }} />
                                </div>
                            </div>

                            <div style={{ marginBottom: '14px' }}>
                                <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.75rem', marginBottom: '4px', fontWeight: 600 }}>渠道专线名称</label>
                                <input type="text" value={rateForm.channelName} onChange={e => setRateForm({...rateForm, channelName: e.target.value})} required style={{ width: '100%', padding: '10px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-sm)', color: 'var(--text-primary)' }} />
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                                <div>
                                    <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.75rem', marginBottom: '4px', fontWeight: 600 }}>首重价格 ($ USD)</label>
                                    <input type="number" step="0.01" value={rateForm.basePrice} onChange={e => setRateForm({...rateForm, basePrice: e.target.value})} required style={{ width: '100%', padding: '10px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-sm)', color: 'var(--text-primary)' }} />
                                </div>
                                <div>
                                    <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.75rem', marginBottom: '4px', fontWeight: 600 }}>续重单价 ($ USD / 0.5kg)</label>
                                    <input type="number" step="0.01" value={rateForm.extraPrice} onChange={e => setRateForm({...rateForm, extraPrice: e.target.value})} required style={{ width: '100%', padding: '8px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-sm)', color: 'var(--text-primary)' }} />
                                </div>
                            </div>

                            <div style={{ marginBottom: '24px' }}>
                                <div>
                                    <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.75rem', marginBottom: '4px', fontWeight: 600 }}>预计时效</label>
                                    <input type="text" value={rateForm.estimatedDays} onChange={e => setRateForm({...rateForm, estimatedDays: e.target.value})} required style={{ width: '100%', padding: '10px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-sm)', color: 'var(--text-primary)' }} />
                                </div>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                                <button type="button" onClick={() => setEditingRate(null)} style={{ padding: '10px 18px', background: 'var(--bg-primary)', color: 'var(--text-secondary)', border: '1px solid var(--border-light)', borderRadius: 'var(--border-radius-sm)', cursor: 'pointer' }}>取消</button>
                                <button type="submit" style={{ padding: '10px 22px', background: 'var(--text-primary)', color: '#ffffff', border: 'none', borderRadius: 'var(--border-radius-sm)', fontWeight: 700, cursor: 'pointer', boxShadow: 'var(--shadow-sm)' }}>保存运费规则至 D1 数据库</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 5: MANUAL CONFIRM (Approve / Reject with optional notes) */}
            {selectedOrderForConfirm && confirmFeedback !== undefined && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(15,23,42,0.75)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
                    <div style={{ width: '100%', maxWidth: '460px', background: 'var(--bg-primary)', border: '1px solid var(--border-light)', borderRadius: 'var(--border-radius-md)', padding: '25px', boxShadow: 'var(--shadow-md)' }}>
                        <h3 style={{ color: confirmAction === 'approve' ? 'var(--accent-ink)' : '#ef4444', marginTop: 0 }}>
                            {confirmAction === 'approve' ? '✓' : '✕'} {confirmAction === 'approve' ? 'Approve' : 'Reject'} Payment — {selectedOrderForConfirm.order_number}
                        </h3>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '16px' }}>
                            {confirmAction === 'approve'
                                ? 'Add an optional message to the customer. This will be included in the confirmation email.'
                                : 'Provide feedback to the customer explaining why the payment was rejected. (Required)'}
                        </p>
                        <div style={{ marginBottom: '20px' }}>
                            <textarea rows={4}
                                value={confirmAction === 'approve' ? approveMessage : confirmFeedback}
                                onChange={(e) => confirmAction === 'approve' ? setApproveMessage(e.target.value) : setConfirmFeedback(e.target.value)}
                                placeholder={confirmAction === 'approve'
                                    ? 'Optional message to customer (e.g. Your payment has been verified. Thank you for your order!)'
                                    : 'e.g. Payment amount does not match. Please resubmit with the correct amount.'}
                                style={{ width: '100%', padding: '10px 14px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-sm)', color: 'var(--text-primary)', fontSize: '0.9rem', outline: 'none' }} />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                            <button onClick={() => { setSelectedOrderForConfirm(null); setConfirmFeedback(''); setApproveMessage(''); }}
                                style={{ padding: '8px 16px', background: 'var(--bg-primary)', color: 'var(--text-secondary)', border: '1px solid var(--border-light)', borderRadius: 'var(--border-radius-sm)', cursor: 'pointer' }}>Cancel</button>
                            <button onClick={() => handleManualConfirm(confirmAction)} disabled={isConfirming}
                                style={{ padding: '8px 20px', background: confirmAction === 'approve' ? 'var(--accent-ink)' : '#ef4444', color: '#fff', border: 'none', borderRadius: 'var(--border-radius-sm)', fontWeight: 700, cursor: 'pointer' }}>
                                {isConfirming ? 'Sending...' : confirmAction === 'approve' ? 'Approve & Notify Customer' : 'Reject & Notify Customer'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* TOAST NOTIFICATION */}
            {toast && (
                <div style={{
                    position: 'fixed', bottom: '25px', right: '25px', background: 'var(--text-primary)', color: '#ffffff',
                    padding: '12px 22px', borderRadius: 'var(--border-radius-sm)', fontWeight: 600, boxShadow: 'var(--shadow-md)', zIndex: 2000
                }}>
                    {toast}
                </div>
            )}
        </div>
        </>
    );
}
