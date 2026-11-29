import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Helmet } from 'react-helmet-async';
import { countriesList } from '../config/shippingCountries.js';
import { getWhatsAppChatUrl } from '../config/contactConfig.js';
import { downloadImage } from '../lib/downloadQuoteImage.js';
import { QUOTE_LANGS, quoteT } from '../config/quoteCopy.js';
import {
    buildCatalog,
    lookupProduct,
    searchCatalog,
    findSpecByStrength,
    money,
    codeLabel,
    strengthLabel,
    normalizeCode,
} from '../lib/quoteCatalog.js';
import {
    parseQuoteText,
    parseChangeCommand,
    parseStrengthOnly,
    parseQuantityToken,
} from '../lib/quoteParser.js';
import './Quote.css';

const COUNTRIES = countriesList.filter(country => country.code !== 'OTHER');
const money1 = cents => `$${(Number(cents || 0) / 100).toFixed(1)}`;
const DRAFT_KEY = 'pepmake_quote_draft_v2';
const LANG_KEY = 'pepmake_quote_lang';
const LANG_LOCK_KEY = 'pepmake_quote_lang_manual';
const SESSION_KEY = 'pepmake_quote_session';
const HANDOFF_KEY = 'pepmake_quote_handoff';
const CHECKOUT_COUNTRY_KEY = 'pepmake_checkout_country';
const CHECKOUT_SHIPPING_KEY = 'pepmake_checkout_shipping';
const MAX_INPUT = 1200;
const MAX_LINES = 20;

function detectBrowserLang() {
    const values = [navigator.language, ...(navigator.languages || [])].filter(Boolean);
    for (const value of values) {
        const code = String(value).toLowerCase();
        if (code.startsWith('pt')) return 'pt';
        if (code.startsWith('es')) return 'es';
    }
    return 'en';
}

// Only strong, unambiguous markers are used, so English lists are never
// mistaken for Portuguese or Spanish while the customer is typing.
function detectTextLang(text) {
    const value = String(text || '').toLowerCase();
    const pt = (value.match(/\b(preciso|quero|caixas?|frascos?|envio|orçamento|obrigado|obrigada|quantidade)\b/g) || []).length;
    const es = (value.match(/\b(necesito|quiero|cajas?|viales?|envío|presupuesto|gracias|cantidad)\b/g) || []).length;
    if (pt >= 1 && pt > es) return 'pt';
    if (es >= 1 && es > pt) return 'es';
    return null;
}

function cheapestSaleable(product) {
    const specs = Array.isArray(product?.specs) ? product.specs : [];
    const saleable = specs.filter(spec => spec && spec.stockStatus !== 'out_of_stock' && Number.isFinite(Number(spec.price)) && Number(spec.price) >= 0);
    if (!saleable.length) return null;
    return saleable.reduce((lowest, spec) => (Number(spec.price) < Number(lowest.price) ? spec : lowest), saleable[0]);
}


const uid = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `q-${Math.random().toString(36).slice(2)}`);

const STATUS_TONE = {
    ready: 'ok',
    choose: 'warn',
    addQty: 'warn',
    confirmBoxes: 'warn',
    qtyError: 'bad',
    noSpec: 'bad',
    notfound: 'bad',
    unavailable: 'bad',
};

const STATUS_KEY = {
    ready: 'list.ready',
    choose: 'list.choose',
    addQty: 'list.addQty',
    confirmBoxes: 'list.confirmBoxes',
    qtyError: 'list.checkQty',
    noSpec: 'list.noSpec',
    notfound: 'list.notFound',
    unavailable: 'list.unavailable',
};

function strengthUnitLabel(entry) {
    if (!entry) return '';
    return entry.strengthUnit === 'iu' ? 'IU' : entry.strengthUnit;
}

function packageText(entry, t) {
    if (!entry) return '';
    if (entry.strength == null) return entry.specLabel;
    const strength = `${entry.strength} ${strengthUnitLabel(entry)}`;
    const parts = [t('pkg.perVial', { strength })];
    if (entry.vials) {
        parts.push(t(entry.vials === 1 ? 'pkg.perBoxOne' : 'pkg.perBox', { vials: entry.vials }));
    }
    return parts.join(' · ');
}

function displayCode(row) {
    if (row.selected) return codeLabel(row.selected);
    if (row.product) {
        return row.product.code + (row.requestedStrength != null ? String(row.requestedStrength) : '');
    }
    return row.rawCode || '—';
}

function initials(name) {
    const value = String(name || '').trim();
    if (!value) return '?';
    const words = value.split(/[\s-]+/).filter(Boolean);
    return (words.length > 1 ? words[0][0] + words[1][0] : value.slice(0, 2)).toUpperCase();
}

function createRow(item, catalog) {
    const found = lookupProduct(catalog, item.code);
    const product = found.product;
    const requestedStrength = item.strength != null ? item.strength : found.strength;
    let selectedKey = '';

    if (product) {
        const options = product.specs.filter(spec => spec.saleable);
        if (requestedStrength != null) {
            const exact = findSpecByStrength(options, requestedStrength);
            if (exact.length === 1) selectedKey = exact[0].key;
        } else if (options.length === 1) {
            selectedKey = options[0].key;
        }
    }

    const unit = item.unit === 'vial' ? 'vial' : 'box';
    let qtyText = '';
    let defaulted = false;
    let vialCount = null;
    if (unit === 'vial') {
        vialCount = item.quantity != null ? item.quantity : null;
        qtyText = '1';
        defaulted = true;
    } else if (item.quantityInvalid) {
        qtyText = String(item.quantityRaw || '').slice(0, 6);
    } else if (item.quantity != null) {
        qtyText = String(item.quantity);
    } else {
        qtyText = '1';
        defaulted = true;
    }

    const selected = selectedKey ? catalog.entriesByKey.get(selectedKey) : null;
    return {
        id: uid(),
        rawCode: String(item.code || '').slice(0, 24),
        productId: product ? product.id : '',
        requestedStrength,
        selectedKey,
        qtyText,
        unit,
        vialCount,
        defaulted,
        priceAtAdd: selected ? selected.priceCents : null,
        priceUpdated: false,
    };
}

function decorateRow(row, catalog) {
    const product = row.productId ? catalog?.productsById.get(row.productId) : null;
    const options = product ? product.specs.filter(spec => spec.saleable) : [];
    const entry = row.selectedKey ? catalog?.entriesByKey.get(row.selectedKey) : null;
    const selected = entry && entry.productId === row.productId && entry.saleable ? entry : null;
    const qty = parseQuantityToken(row.qtyText);

    let status = 'ready';
    if (!product) status = 'notfound';
    else if (!selected) {
        if (!options.length) status = 'unavailable';
        else if (row.requestedStrength != null && findSpecByStrength(options, row.requestedStrength).length === 0) status = 'noSpec';
        else status = 'choose';
    } else if (row.unit === 'vial') status = 'confirmBoxes';
    else if (row.qtyText === '') status = 'addQty';
    else if (!qty.valid) status = 'qtyError';

    if (row.unit === 'vial' && row.vialCount == null && status !== 'notfound') status = 'confirmBoxes';

    const lineCents = selected && status === 'ready' && qty.valid ? selected.priceCents * qty.value : null;
    return { ...row, product, options, selected, qty, status, lineCents };
}

function mergeRows(previous, incoming) {
    const output = previous.map(row => ({ ...row }));
    for (const next of incoming) {
        const existing = output.find(row =>
            next.productId &&
            row.productId === next.productId &&
            row.selectedKey &&
            row.selectedKey === next.selectedKey &&
            row.unit === next.unit);
        if (existing) {
            const left = parseQuantityToken(existing.qtyText);
            const right = parseQuantityToken(next.qtyText);
            if (left.valid && right.valid) {
                existing.qtyText = String(Math.min(999, left.value + right.value));
                existing.defaulted = false;
                continue;
            }
        }
        output.push(next);
    }
    return output;
}

function LangSwitch({ lang, onChange, label }) {
    return (
        <div className="q-lang" role="group" aria-label={label}>
            {QUOTE_LANGS.map(item => (
                <button
                    key={item.code}
                    type="button"
                    className={`q-lang-btn ${lang === item.code ? 'is-active' : ''}`}
                    aria-pressed={lang === item.code}
                    title={item.label}
                    onClick={() => onChange(item.code)}
                >
                    {item.short}
                </button>
            ))}
        </div>
    );
}

function CountryPicker({ code, query, onChange, onSelect, onClear, t, inputRef }) {
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(0);
    const [menuBox, setMenuBox] = useState(null);
    const rootRef = useRef(null);
    const menuRef = useRef(null);
    const listId = 'q-country-list';

    const needle = normalizeCode(query);
    const matches = COUNTRIES
        .filter(country => {
            if (!needle) return true;
            return normalizeCode(country.name).includes(needle) || country.code.toLowerCase() === needle;
        })
        .sort((a, b) => {
            const aStart = normalizeCode(a.name).startsWith(needle) || a.code.toLowerCase() === needle;
            const bStart = normalizeCode(b.name).startsWith(needle) || b.code.toLowerCase() === needle;
            return Number(bStart) - Number(aStart);
        })
        .slice(0, 8);

    useEffect(() => {
        const onDocPointer = event => {
            if (rootRef.current?.contains(event.target)) return;
            if (menuRef.current?.contains(event.target)) return;
            setOpen(false);
        };
        document.addEventListener('pointerdown', onDocPointer);
        return () => document.removeEventListener('pointerdown', onDocPointer);
    }, []);

    useEffect(() => {
        if (!open) {
            setMenuBox(null);
            return;
        }

        const updateMenu = () => {
            const input = inputRef.current;
            if (!input) return;
            const rect = input.getBoundingClientRect();
            if (rect.width <= 0) return;

            const gap = 6;
            const preferredHeight = 268;
            const bottomBar = document.querySelector('.q-bottom-bar');
            const barVisible = bottomBar && getComputedStyle(bottomBar).display !== 'none';
            const bottomLimit = barVisible ? bottomBar.getBoundingClientRect().top : window.innerHeight;
            const spaceBelow = bottomLimit - rect.bottom - gap;
            const spaceAbove = rect.top - gap;
            const openUp = spaceBelow < 180 && spaceAbove > spaceBelow;

            if (openUp) {
                const height = Math.min(preferredHeight, Math.max(0, spaceAbove - 4));
                setMenuBox({
                    top: Math.max(8, rect.top - gap - height),
                    left: rect.left,
                    width: rect.width,
                    maxHeight: height,
                    placement: 'up',
                });
            } else {
                const height = Math.min(preferredHeight, Math.max(0, spaceBelow - 4));
                setMenuBox({
                    top: rect.bottom + gap,
                    left: rect.left,
                    width: rect.width,
                    maxHeight: height,
                    placement: 'down',
                });
            }
        };

        updateMenu();
        window.addEventListener('resize', updateMenu);
        window.addEventListener('scroll', updateMenu, true);
        window.visualViewport?.addEventListener('resize', updateMenu);
        return () => {
            window.removeEventListener('resize', updateMenu);
            window.removeEventListener('scroll', updateMenu, true);
            window.visualViewport?.removeEventListener('resize', updateMenu);
        };
    }, [open, inputRef, query]);

    useEffect(() => setActive(0), [query]);

    const choose = country => {
        onSelect(country);
        setOpen(false);
    };

    return (
        <div className="q-country" ref={rootRef}>
            <div className={`q-combobox ${open ? 'is-open' : ''} ${code ? 'is-selected' : ''}`}>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0Z" />
                    <circle cx="12" cy="10" r="2.6" />
                </svg>
                <input
                    ref={inputRef}
                    value={query}
                    onChange={event => {
                        const value = event.target.value;
                        onChange(value);
                        setOpen(true);
                    }}
                    onFocus={() => setOpen(true)}
                    onKeyDown={event => {
                        if (event.key === 'ArrowDown') {
                            event.preventDefault();
                            setOpen(true);
                            setActive(index => Math.min(index + 1, matches.length - 1));
                        } else if (event.key === 'ArrowUp') {
                            event.preventDefault();
                            setActive(index => Math.max(index - 1, 0));
                        } else if (event.key === 'Enter' && open && matches[active]) {
                            event.preventDefault();
                            choose(matches[active]);
                        } else if (event.key === 'Escape') {
                            setOpen(false);
                        }
                    }}
                    placeholder={t('ship.placeholder')}
                    autoComplete="off"
                    role="combobox"
                    aria-expanded={open}
                    aria-controls={listId}
                    aria-autocomplete="list"
                />
                {code && (
                    <span className="q-country-ok" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="m5 12 5 5L20 7" /></svg>
                    </span>
                )}
            </div>
            {open && matches.length > 0 && menuBox && createPortal(
                <div
                    ref={menuRef}
                    className={`q-suggestions q-suggestions-portal is-${menuBox.placement}`}
                    role="listbox"
                    id={listId}
                    style={{
                        top: menuBox.top,
                        left: menuBox.left,
                        width: menuBox.width,
                        maxHeight: menuBox.maxHeight,
                    }}
                >
                    {matches.map((country, index) => (
                        <button
                            key={country.code}
                            type="button"
                            role="option"
                            aria-selected={active === index}
                            className={`q-suggestion ${active === index ? 'is-active' : ''}`}
                            onMouseDown={event => event.preventDefault()}
                            onMouseEnter={() => setActive(index)}
                            onClick={() => choose(country)}
                        >
                            <span className="q-suggestion-code">{country.code}</span>
                            <span className="q-suggestion-name">{country.name}</span>
                        </button>
                    ))}
                </div>,
                document.body
            )}
            {query && !code && <p className="q-hint q-hint-warn">{t('ship.choose')}</p>}
            {code && (
                <p className="q-selected-country">
                    <span>{t('ship.destination')}: <strong>{COUNTRIES.find(item => item.code === code)?.name}</strong></span>
                    <button type="button" onClick={onClear}>{t('ship.change')}</button>
                </p>
            )}
        </div>
    );
}

function ItemCard({ row, t, onPatch, onRemove, onAsk, onReplaceCode }) {
    const [editing, setEditing] = useState(false);
    const [editValue, setEditValue] = useState(row.rawCode || '');

    const startEdit = () => {
        setEditValue(row.rawCode || '');
        setEditing(true);
    };

    const submitEdit = event => {
        event.preventDefault();
        const value = editValue.trim();
        if (!value) return;
        onReplaceCode(row, value);
        setEditing(false);
    };

    let helper = '';
    let helperTone = '';
    if (row.status === 'qtyError') {
        helper = t('list.qtyError');
        helperTone = 'bad';
    } else if (row.status === 'confirmBoxes') {
        helper = row.vialCount != null
            ? t(row.vialCount === 1 ? 'list.vialNoteOne' : 'list.vialNote', { n: row.vialCount })
            : t('list.qtyHint');
        helperTone = 'warn';
    } else if (row.status === 'choose') {
        helper = t('list.chooseHint');
        helperTone = 'warn';
    } else if (row.status === 'noSpec') {
        helper = t('list.noSpecHint');
        helperTone = 'bad';
    } else if (row.status === 'notfound') {
        helper = t('list.notFoundHint');
        helperTone = 'bad';
    } else if (row.status === 'unavailable') {
        helper = t('list.unavailableHint');
        helperTone = 'bad';
    } else if (row.status === 'addQty') {
        helper = t('list.qtyHint');
        helperTone = 'warn';
    }

    const canChooseSpec = Boolean(row.product && row.options.length);
    const issue = row.status !== 'ready';

    if (!issue) {
        const specification = packageText(row.selected, t);
        const strength = strengthLabel(row.selected) || specification;
        return (
            <article className="q-item q-item-ready">
                <div className="q-item-top">
                    <div className="q-item-ident">
                        <span className="q-item-avatar" aria-hidden="true">{row.product.code}</span>
                        <div className="q-item-heading">
                            <h3>{row.product.name}</h3>
                            <div className="q-item-tags">
                                <code className="q-code">{displayCode(row)}</code>
                                <span className="q-pill q-pill-ok">{t('list.ready')}</span>
                                {row.priceUpdated && <span className="q-pill q-pill-info">{t('list.priceUpdated')}</span>}
                            </div>
                        </div>
                    </div>
                    <div className="q-item-price">
                        <strong>{money(row.selected.priceCents)}</strong>
                        <span>{t('list.perBox')}</span>
                    </div>
                </div>

                <p className="q-item-package">{specification}</p>

                <div className="q-item-controls q-ready-controls">
                    <div className="q-field q-field-static">
                        <span className="q-field-label">{t('list.strength')}</span>
                        <strong>{strength}</strong>
                    </div>
                    <label className="q-field q-field-qty">
                        <span className="q-field-label">{t('unit.boxes')}</span>
                        <div className="q-stepper">
                            <button
                                type="button"
                                aria-label={`− ${t('unit.boxes')}`}
                                onClick={() => {
                                    const current = parseQuantityToken(row.qtyText);
                                    const next = current.valid ? Math.max(1, current.value - 1) : 1;
                                    onPatch(row.id, { qtyText: String(next), unit: 'box', vialCount: null, defaulted: false, priceUpdated: false });
                                }}
                            >
                                −
                            </button>
                            <input
                                value={row.qtyText}
                                inputMode="numeric"
                                aria-label={`${t('unit.boxes')} — ${row.product.name}`}
                                onChange={event => onPatch(row.id, {
                                    qtyText: event.target.value.replace(/[^\d.,]/g, '').slice(0, 6),
                                    unit: 'box',
                                    defaulted: false,
                                    priceUpdated: false,
                                })}
                                onFocus={event => {
                                    if (window.innerWidth <= 720) {
                                        setTimeout(() => event.target.scrollIntoView({ block: 'center', behavior: 'smooth' }), 280);
                                    }
                                }}
                            />
                            <button
                                type="button"
                                aria-label={`+ ${t('unit.boxes')}`}
                                onClick={() => {
                                    const current = parseQuantityToken(row.qtyText);
                                    const next = current.valid ? Math.min(999, current.value + 1) : 1;
                                    onPatch(row.id, { qtyText: String(next), unit: 'box', vialCount: null, defaulted: false, priceUpdated: false });
                                }}
                            >
                                +
                            </button>
                        </div>
                    </label>
                    <div className="q-line-total">
                        <span>{t('list.lineTotal')}</span>
                        <strong>{row.lineCents != null ? money(row.lineCents) : '—'}</strong>
                    </div>
                </div>

                <div className="q-item-actions">
                    <button type="button" className="q-text-btn q-text-btn-danger" onClick={() => onRemove(row.id)}>{t('list.remove')}</button>
                </div>
            </article>
        );
    }

    return (
        <article className={`q-item q-item-${row.status}`}>
            <div className="q-item-top">
                <div className="q-item-ident">
                    <span className="q-item-avatar" aria-hidden="true">{row.product?.code || initials(row.rawCode)}</span>
                    <div className="q-item-heading">
                        <h3>{row.product?.name || row.rawCode || t('list.notFound')}</h3>
                        <div className="q-item-tags">
                            <code className="q-code">{displayCode(row)}</code>
                            <span className={`q-pill q-pill-${STATUS_TONE[row.status]}`}>{t(STATUS_KEY[row.status])}</span>
                            {row.priceUpdated && <span className="q-pill q-pill-info">{t('list.priceUpdated')}</span>}
                        </div>
                    </div>
                </div>
                {row.selected && (
                    <div className="q-item-price">
                        <strong>{money(row.selected.priceCents)}</strong>
                        <span>{t('list.perBox')}</span>
                    </div>
                )}
            </div>

            {row.product && row.selected && <p className="q-item-package">{packageText(row.selected, t)}</p>}
            {row.product && !row.selected && row.requestedStrength != null && (
                <p className="q-item-package">
                    {t('list.requested', { value: `${row.requestedStrength} ${strengthUnitLabel(row.options[0] || { strengthUnit: 'mg' })}` })}
                </p>
            )}
            {!row.product && row.rawCode && <p className="q-item-package">{t('list.aliasHint')}</p>}

            {issue && row.status !== 'notfound' && helper && (
                <p className={`q-hint q-hint-${helperTone}`}>{helper}</p>
            )}
            {row.status === 'notfound' && helper && (
                <p className={`q-hint q-hint-${helperTone}`}>{helper}</p>
            )}

            {!row.product ? (
                <div className="q-item-actions q-item-actions-start">
                    <button type="button" className="q-text-btn" onClick={startEdit}>{t('list.edit')}</button>
                    <a className="q-text-btn" href={`/products?search=${encodeURIComponent(row.rawCode || '')}`} target="_blank" rel="noopener noreferrer">
                        {t('list.search')}
                    </a>
                    <button type="button" className="q-text-btn q-text-btn-wa" onClick={() => onAsk(row.id)}>{t('list.ask')}</button>
                    <button type="button" className="q-text-btn q-text-btn-danger" onClick={() => onRemove(row.id)}>{t('list.remove')}</button>
                </div>
            ) : (
                <>
                    <div className="q-item-controls">
                        <label className="q-field q-field-spec">
                            <span className="q-field-label">{t('list.strength')}</span>
                            <select
                                value={row.selected?.key || ''}
                                aria-label={`${t('list.specPlaceholder')} — ${row.product.name}`}
                                disabled={!canChooseSpec}
                                onChange={event => {
                                    const key = event.target.value;
                                    const entry = row.options.find(option => option.key === key);
                                    onPatch(row.id, {
                                        selectedKey: key,
                                        requestedStrength: entry ? entry.strength : null,
                                        unit: 'box',
                                        vialCount: null,
                                        qtyText: row.qtyText || '1',
                                        defaulted: false,
                                        priceUpdated: false,
                                    });
                                }}
                            >
                                <option value="">{t('list.specPlaceholder')}</option>
                                {row.options.map(option => (
                                    <option key={option.key} value={option.key}>
                                        {`${strengthLabel(option)}${option.vials ? ` · ${option.vials} ${t('unit.vials')}` : ''}`}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className="q-field q-field-qty">
                            <span className="q-field-label">{t('unit.boxes')}</span>
                            <div className="q-stepper">
                                <button
                                    type="button"
                                    aria-label={`− ${t('unit.boxes')}`}
                                    onClick={() => {
                                        const current = parseQuantityToken(row.qtyText);
                                        const next = current.valid ? Math.max(1, current.value - 1) : 1;
                                        onPatch(row.id, { qtyText: String(next), unit: 'box', vialCount: null, defaulted: false, priceUpdated: false });
                                    }}
                                >
                                    −
                                </button>
                                <input
                                    value={row.qtyText}
                                    inputMode="numeric"
                                    aria-label={`${t('unit.boxes')} — ${row.product.name}`}
                                    onChange={event => onPatch(row.id, {
                                        qtyText: event.target.value.replace(/[^\d.,]/g, '').slice(0, 6),
                                        unit: 'box',
                                        defaulted: false,
                                        priceUpdated: false,
                                    })}
                                    onFocus={event => {
                                        if (window.innerWidth <= 720) {
                                            setTimeout(() => event.target.scrollIntoView({ block: 'center', behavior: 'smooth' }), 280);
                                        }
                                    }}
                                />
                                <button
                                    type="button"
                                    aria-label={`+ ${t('unit.boxes')}`}
                                    onClick={() => {
                                        const current = parseQuantityToken(row.qtyText);
                                        const next = current.valid ? Math.min(999, current.value + 1) : 1;
                                        onPatch(row.id, { qtyText: String(next), unit: 'box', vialCount: null, defaulted: false, priceUpdated: false });
                                    }}
                                >
                                    +
                                </button>
                            </div>
                        </label>
                        <div className="q-line-total">
                            <span>{t('list.lineTotal')}</span>
                            <strong>{row.lineCents != null ? money(row.lineCents) : '—'}</strong>
                        </div>
                    </div>
                    <div className="q-item-actions">
                        <button type="button" className="q-text-btn q-text-btn-danger" onClick={() => onRemove(row.id)}>{t('list.remove')}</button>
                        {row.status === 'confirmBoxes' && row.qty.valid && (
                            <button
                                type="button"
                                className="q-btn q-btn-small q-btn-primary"
                                onClick={() => onPatch(row.id, {
                                    unit: 'box',
                                    vialCount: null,
                                    defaulted: false,
                                    priceUpdated: false,
                                })}
                            >
                                {t(row.qty.value === 1 ? 'list.confirmQtyOne' : 'list.confirmQty', { n: row.qty.value })}
                            </button>
                        )}
                        {issue && (
                            <button type="button" className="q-text-btn q-text-btn-wa" onClick={() => onAsk(row.id)}>{t('list.ask')}</button>
                        )}
                    </div>
                </>
            )}

            {editing && (
                <form className="q-inline-edit" onSubmit={submitEdit}>
                    <input
                        value={editValue}
                        onChange={event => setEditValue(event.target.value)}
                        aria-label={t('list.edit')}
                        placeholder="RT20"
                        maxLength={24}
                        autoFocus
                    />
                    <button type="submit" className="q-btn q-btn-small q-btn-primary">{t('list.done')}</button>
                    <button type="button" className="q-btn q-btn-small q-btn-soft" onClick={() => setEditing(false)}>{t('merge.cancel')}</button>
                </form>
            )}
        </article>
    );
}

function QuoteTips({ t }) {
    const [index, setIndex] = useState(0);
    const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const tips = ['hero.hint1', 'hero.hint2', 'hero.hint3'];

    useEffect(() => {
        if (paused) return;
        const id = window.setInterval(() => setIndex(current => (current + 1) % 3), 5500);
        return () => window.clearInterval(id);
    }, [paused]);

    return (
        <div className="q-subtitle q-tips">
            <div className="q-tip-copy">
                {tips.map((key, i) => <span key={key} aria-hidden={i !== index}
                    className={i === index ? 'q-tip-active' : undefined}>{t(key)}</span>)}
            </div>
            <button type="button" className="q-tip-toggle" aria-label={t(paused ? 'hero.play' : 'hero.pause')}
                onClick={() => setPaused(value => !value)}>{paused ? '▶' : 'Ⅱ'}</button>
        </div>
    );
}

export default function Quote() {
    const [lang, setLang] = useState(() => {
        const saved = localStorage.getItem(LANG_KEY);
        const locked = sessionStorage.getItem(LANG_LOCK_KEY) === '1';
        if (locked && QUOTE_LANGS.some(item => item.code === saved)) return saved;
        return detectBrowserLang();
    });
    const [langManual, setLangManual] = useState(() => sessionStorage.getItem(LANG_LOCK_KEY) === '1');
    const t = (key, vars) => quoteT(lang, key, vars);

    const [input, setInput] = useState('');
    const [rows, setRows] = useState([]);
    const [catalog, setCatalog] = useState(null);
    const [catalogError, setCatalogError] = useState(false);
    const [catalogTick, setCatalogTick] = useState(0);
    const [busy, setBusy] = useState(false);
    const [slowBusy, setSlowBusy] = useState(false);
    const [status, setStatus] = useState(null);
    const [toast, setToast] = useState(null);
    const [dialog, setDialog] = useState(null);
    const [pendingMerge, setPendingMerge] = useState(null);
    const [copied, setCopied] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [searchBusy, setSearchBusy] = useState(false);
    const [searchError, setSearchError] = useState(false);
    const [searchItems, setSearchItems] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchActive, setSearchActive] = useState(-1);

    const [countryCode, setCountryCode] = useState('');
    const [countryQuery, setCountryQuery] = useState('');

    const [shippingState, setShippingState] = useState('idle');
    const [rate, setRate] = useState(null);
    const [selectedRateId, setSelectedRateId] = useState('');
    const [retryTick, setRetryTick] = useState(0);
    const [keyboardOpen, setKeyboardOpen] = useState(false);
    const [checkoutBusy, setCheckoutBusy] = useState(false);

    const catalogRef = useRef(null);
    const draftRowsRef = useRef(null);
    const draftApplied = useRef(false);
    const draftReady = useRef(false);
    const shipSeq = useRef(0);
    const selectedRateRef = useRef('');
    const toastTimer = useRef(null);
    const sessionRef = useRef('');
    const composerRef = useRef(null);
    const composerWrapRef = useRef(null);
    const listRef = useRef(null);
    const shippingRef = useRef(null);
    const countryInputRef = useRef(null);

    const showToast = message => {
        setToast({ message, id: Date.now() });
        if (toastTimer.current) clearTimeout(toastTimer.current);
        toastTimer.current = setTimeout(() => setToast(null), 4000);
    };

    // ---- Draft language + saved quote ----------------------------------------
    useEffect(() => {
        try {
            const raw = localStorage.getItem(DRAFT_KEY);
            if (!raw) return;
            const saved = JSON.parse(raw);
            if (!saved || saved.v !== 2) return;
            if (sessionStorage.getItem(LANG_LOCK_KEY) === '1' && QUOTE_LANGS.some(item => item.code === saved.lang)) setLang(saved.lang);
            if (typeof saved.input === 'string') setInput(saved.input.slice(0, MAX_INPUT));
            if (typeof saved.countryCode === 'string' && COUNTRIES.some(item => item.code === saved.countryCode)) {
                setCountryCode(saved.countryCode);
                setCountryQuery(typeof saved.countryQuery === 'string' ? saved.countryQuery : '');
            }
            if (Array.isArray(saved.rows)) draftRowsRef.current = saved.rows;
        } catch {
            // A corrupted draft must never block the page.
        }
    }, []);

    useEffect(() => {
        localStorage.setItem(LANG_KEY, lang);
    }, [lang]);

    const chooseLang = code => {
        setLang(code);
        setLangManual(true);
        sessionStorage.setItem(LANG_LOCK_KEY, '1');
    };

    // Auto language: follow the visitor's browser until they explicitly pick
    // a language, then follow the language of the text they paste. Scoped to
    // /quote only; the rest of the store stays English.
    useEffect(() => {
        if (langManual) return;
        const detected = detectTextLang(input);
        if (!detected) return;
        const timer = setTimeout(() => {
            setLang(current => (current === detected ? current : detected));
        }, 420);
        return () => clearTimeout(timer);
    }, [input, langManual]);

    // A quote → checkout → back cycle can be restored from the back/forward
    // cache with React state intact. Reset the one-shot navigation flags so
    // the footer button never comes back stuck on "Preparing checkout…".
    useEffect(() => {
        const unlock = () => {
            setCheckoutBusy(false);
            setBusy(false);
        };
        const onPageShow = event => { if (event.persisted) unlock(); };
        const onPopState = () => unlock();
        const onVisibility = () => { if (document.visibilityState === 'visible') unlock(); };
        window.addEventListener('pageshow', onPageShow);
        window.addEventListener('popstate', onPopState);
        document.addEventListener('visibilitychange', onVisibility);
        return () => {
            window.removeEventListener('pageshow', onPageShow);
            window.removeEventListener('popstate', onPopState);
            document.removeEventListener('visibilitychange', onVisibility);
        };
    }, []);

    // Typeahead against the catalogue that was already loaded once from /api/products.
    // Matching locally keeps suggestions instant and removes the repeated-search
    // failures caused by hammering the endpoint while the customer types.
    useEffect(() => {
        const raw = input.trim();
        const words = raw.split(/\s+/).filter(Boolean);
        const looksLikeList = /^[-−–—]?\d/.test(raw);
        if (!raw || raw.includes('\n') || raw.length < 2 || raw.length > 48 || words.length > 4 || looksLikeList || document.activeElement !== composerRef.current) {
            setSearchOpen(false);
            setSearchBusy(false);
            setSearchError(false);
            setSearchItems([]);
            return;
        }
        setSearchQuery(raw);
        setSearchOpen(true);
        setSearchActive(-1);
        setSearchError(false);
        setSearchBusy(false);
        const timer = setTimeout(() => {
            setSearchItems(searchCatalog(catalogRef.current, raw));
        }, 120);
        return () => clearTimeout(timer);
    }, [input, catalog]);

    useEffect(() => {
        if (!searchOpen) return;
        const onPointerDown = event => {
            const target = event.target;
            if (!(target instanceof Element)) return;
            // Do not close the suggestion panel on the first press of an
            // interactive control: the re-render between pointerdown and click
            // otherwise swallows that click (Get quote appeared to do nothing
            // while "No products match" was open).
            if (target.closest('button, a, input, textarea, select, [role="button"], [role="option"]')) return;
            if (!composerWrapRef.current?.contains(target)) setSearchOpen(false);
        };
        document.addEventListener('pointerdown', onPointerDown);
        return () => document.removeEventListener('pointerdown', onPointerDown);
    }, [searchOpen]);

    // ---- Catalogue ----------------------------------------------------------
    useEffect(() => {
        let alive = true;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 12000);
        setCatalogError(false);
        fetch('/api/products', { cache: 'no-store', signal: controller.signal })
            .then(response => response.json())
            .then(data => {
                if (!alive) return;
                if (!data?.success || !Array.isArray(data.products)) throw new Error('catalog');
                const next = buildCatalog(data.products);
                catalogRef.current = next;
                setCatalog(next);
                setCatalogError(false);
            })
            .catch(() => {
                if (alive) setCatalogError(true);
            })
            .finally(() => clearTimeout(timer));
        return () => {
            alive = false;
            clearTimeout(timer);
            controller.abort();
        };
    }, [catalogTick]);

    // ---- Rehydrate the draft once live prices are available -----------------
    useEffect(() => {
        if (!catalog || draftApplied.current) return;
        draftApplied.current = true;
        const saved = draftRowsRef.current;
        if (!Array.isArray(saved) || !saved.length) {
            draftReady.current = true;
            return;
        }
        let changed = false;
        const restored = saved.map(savedRow => {
            const product = savedRow.productId ? catalog.productsById.get(savedRow.productId) : null;
            const entry = savedRow.selectedKey ? catalog.entriesByKey.get(savedRow.selectedKey) : null;
            const selected = entry && product && entry.productId === product.id && entry.saleable ? entry : null;
            if (selected && savedRow.priceAtAdd != null && selected.priceCents !== savedRow.priceAtAdd) changed = true;
            return {
                id: savedRow.id || uid(),
                rawCode: savedRow.rawCode || '',
                productId: product ? product.id : '',
                requestedStrength: savedRow.requestedStrength ?? selected?.strength ?? null,
                selectedKey: selected ? savedRow.selectedKey : '',
                qtyText: typeof savedRow.qtyText === 'string' ? savedRow.qtyText : '',
                unit: savedRow.unit === 'box' ? 'box' : 'vial',
                vialCount: savedRow.vialCount ?? null,
                defaulted: false,
                priceAtAdd: selected ? selected.priceCents : savedRow.priceAtAdd ?? null,
                priceUpdated: Boolean(selected && savedRow.priceAtAdd != null && selected.priceCents !== savedRow.priceAtAdd),
            };
        });
        setRows(restored);
        draftReady.current = true;
        if (changed) {
            setStatus({ kind: 'info', text: t('toast.prices') });
        } else {
            showToast(t('toast.draft'));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [catalog]);

    // ---- Persist the working draft -----------------------------------------
    useEffect(() => {
        if (!draftReady.current) return;
        const timer = setTimeout(() => {
            try {
                localStorage.setItem(DRAFT_KEY, JSON.stringify({
                    v: 2,
                    lang,
                    input,
                    countryCode,
                    countryQuery,
                    rows: rows.map(row => ({
                        id: row.id,
                        rawCode: row.rawCode,
                        productId: row.productId,
                        requestedStrength: row.requestedStrength,
                        selectedKey: row.selectedKey,
                        qtyText: row.qtyText,
                        unit: row.unit,
                        vialCount: row.vialCount,
                        priceAtAdd: row.priceAtAdd,
                    })),
                }));
            } catch {
                // Storage can be unavailable in private mode; quoting still works.
            }
        }, 350);
        return () => clearTimeout(timer);
    }, [rows, countryCode, countryQuery, input, lang]);

    // ---- Mobile keyboard: give the editor room -----------------------------
    useEffect(() => {
        const viewport = window.visualViewport;
        if (!viewport) return;
        const onResize = () => setKeyboardOpen(window.innerHeight - viewport.height > 160);
        viewport.addEventListener('resize', onResize);
        onResize();
        return () => viewport.removeEventListener('resize', onResize);
    }, []);

    // ---- Dialog escape key --------------------------------------------------
    useEffect(() => {
        if (!dialog) return;
        const onKey = event => {
            if (event.key === 'Escape') setDialog(null);
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [dialog]);

    useEffect(() => () => {
        if (toastTimer.current) clearTimeout(toastTimer.current);
    }, []);

    // A quote can wait on the AI matcher for a few seconds. Once that wait
    // stops feeling instant, say so instead of leaving the button spinning.
    useEffect(() => {
        if (!busy) {
            setSlowBusy(false);
            return;
        }
        const timer = setTimeout(() => setSlowBusy(true), 4500);
        return () => clearTimeout(timer);
    }, [busy]);

    const setDestination = country => {
        if (!country) {
            setCountryCode('');
            return;
        }
        setCountryCode(country.code);
        setCountryQuery(`${country.name} (${country.code})`);
    };

    const decorate = row => decorateRow(row, catalog);

    const derivedRows = rows.map(decorate);
    const readyRows = derivedRows.filter(row => row.status === 'ready');
    const allReady = rows.length > 0 && readyRows.length === rows.length;
    const attentionCount = rows.length - readyRows.length;
    const subtotalCents = readyRows.reduce((sum, row) => sum + (row.lineCents || 0), 0);
    const weightKg = readyRows.reduce((sum, row) => sum + (row.selected?.unitWeight || 0) * row.qty.value, 0);
    const selectedCountry = COUNTRIES.find(country => country.code === countryCode);
    const validForShipping = weightKg >= 0.005 && weightKg <= 9999 && subtotalCents <= 99999900;

    const shippingQuery = allReady && selectedCountry && validForShipping
        ? new URLSearchParams({
            country: selectedCountry.code,
            subtotal: (subtotalCents / 100).toFixed(2),
            weight: weightKg.toFixed(2),
        }).toString()
        : '';

    useEffect(() => {
        setRate(null);
        if (!shippingQuery) {
            setShippingState('idle');
            return;
        }
        const sequence = ++shipSeq.current;
        setShippingState('waiting');
        const controller = new AbortController();
        let deadline;
        const timer = setTimeout(async () => {
            if (sequence !== shipSeq.current) return;
            setShippingState('loading');
            deadline = setTimeout(() => {
                controller.abort();
                if (sequence === shipSeq.current) setShippingState('error');
            }, 8000);
            try {
                const response = await fetch(`/api/shipping/rates?${shippingQuery}`, { signal: controller.signal });
                if (!response.ok) throw new Error('shipping');
                const data = await response.json();
                if (!data?.success || !Number.isFinite(data.shippingFee) || data.shippingFee < 0) throw new Error('shipping');
                if (!controller.signal.aborted && sequence === shipSeq.current) {
                    const options = Array.isArray(data.options) ? data.options : [];
                    const chosen = options.some(option => option.id === selectedRateRef.current)
                        ? selectedRateRef.current
                        : (data.recommendedServiceId || options[0]?.id || '');
                    selectedRateRef.current = chosen;
                    setSelectedRateId(chosen);
                    setRate({ query: shippingQuery, data });
                    setShippingState('ready');
                }
            } catch {
                if (!controller.signal.aborted && sequence === shipSeq.current) setShippingState('error');
            } finally {
                clearTimeout(deadline);
            }
        }, 320);
        return () => {
            clearTimeout(timer);
            clearTimeout(deadline);
            controller.abort();
        };
    }, [shippingQuery, retryTick]);

    const rateData = rate && rate.query === shippingQuery ? rate.data : null;
    const rateOptions = rateData?.options?.length ? rateData.options : [];
    const selectedRate = rateOptions.find(option => option.id === selectedRateId) || rateOptions[0] || null;
    const selectedRateChannel = selectedRate?.channelName || rateData?.rule?.channelName || '';
    const selectedRateTransit = selectedRate
        ? (selectedRate.estimatedDays || t('ship.transitPending'))
        : (rateData?.rule?.estimatedDays || t('ship.transitPending'));
    const selectedIncludesDuties = selectedRate ? Boolean(selectedRate.includesDuties) : Boolean(rateData?.rule?.includesDuties);
    const shippingFeeCents = selectedRate
        ? Math.round(Number(selectedRate.shippingFee) * 100)
        : rateData ? Math.round(Number(rateData.shippingFee) * 100) : null;
    const totalCents = rateData ? subtotalCents + shippingFeeCents : null;
    const shippingBusy = shippingState === 'waiting' || shippingState === 'loading';
    const chooseRate = option => {
        selectedRateRef.current = option.id;
        setSelectedRateId(option.id);
    };

    const ensureSession = () => {
        if (sessionRef.current) return sessionRef.current;
        let session = sessionStorage.getItem(SESSION_KEY);
        if (!session) {
            session = uid();
            sessionStorage.setItem(SESSION_KEY, session);
        }
        sessionRef.current = session;
        return session;
    };

    const requestIntent = async text => {
        const controller = new AbortController();
        const deadline = setTimeout(() => controller.abort(), 23000);
        try {
            const response = await fetch('/api/quote-intent', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text, session: ensureSession() }),
                signal: controller.signal,
            });
            const type = response.headers.get('content-type') || '';
            if (response.status === 429) return { status: 'limited' };
            if (!type.includes('application/json')) return { status: 'unavailable' };
            return await response.json();
        } catch {
            return { status: 'unavailable' };
        } finally {
            clearTimeout(deadline);
        }
    };

    const applyParsed = (parsed, mode) => {
        if (!catalogRef.current) return;
        const built = parsed.items.map(item => createRow(item, catalogRef.current));
        if (!built.length) return;
        if (mode === 'add' && rows.length) {
            setRows(previous => mergeRows(previous, built));
        } else {
            setRows(built);
        }
        if (parsed.country) setDestination(parsed.country);
        setStatus(null);
        setDialog(null);
        setPendingMerge(null);
        if (window.innerWidth <= 720) {
            setTimeout(() => listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
        }
    };

    const handleChangeCommand = change => {
        const needles = [normalizeCode(change.target)].filter(Boolean);
        const matches = derivedRows.filter(row => {
            const candidates = [row.rawCode, displayCode(row)];
            if (row.product) {
                candidates.push(row.product.code);
                if (row.requestedStrength != null) candidates.push(row.product.code + row.requestedStrength);
                if (row.selected) candidates.push(codeLabel(row.selected));
            }
            return candidates.filter(Boolean).some(value => needles.includes(normalizeCode(value)));
        });
        if (!matches.length) {
            setStatus({ kind: 'error', text: t('composer.notInList') });
            return;
        }
        if (matches.length > 1) {
            setStatus({ kind: 'info', text: t('composer.pickRow') });
            return;
        }
        if (!change.quantity) {
            setStatus({ kind: 'error', text: t('composer.changeInvalid') });
            return;
        }
        const row = matches[0];
        setRows(previous => previous.map(item => item.id === row.id
            ? { ...item, qtyText: String(change.quantity), unit: 'box', vialCount: null, defaulted: false, priceUpdated: false }
            : item));
        setStatus(null);
    };

    const handleStrengthOnly = message => {
        const candidates = derivedRows.filter(row => row.product && !row.selected);
        if (candidates.length !== 1) {
            setStatus({ kind: 'info', text: t('composer.pickStrengthRow') });
            return;
        }
        const row = candidates[0];
        const exact = findSpecByStrength(row.options, message.strength);
        setRows(previous => previous.map(item => item.id === row.id
            ? {
                ...item,
                requestedStrength: message.strength,
                selectedKey: exact.length === 1 ? exact[0].key : '',
                qtyText: item.qtyText || '1',
                defaulted: false,
                unit: 'box',
                priceUpdated: false,
            }
            : item));
        setStatus(null);
    };

    const submit = async event => {
        event?.preventDefault();
        const text = input.trim();
        if (!text || busy) return;
        if (!catalogRef.current) {
            setStatus({ kind: catalogError ? 'error' : 'info', text: t(catalogError ? 'composer.unavailable' : 'composer.loadingCatalog') });
            return;
        }
        if (text.length > MAX_INPUT || text.split(/\r?\n/).length > MAX_LINES) {
            setStatus({ kind: 'error', text: t('composer.tooLong') });
            return;
        }
        setSearchOpen(false);
        setSearchActive(-1);

        const change = parseChangeCommand(text);
        if (change) {
            handleChangeCommand(change);
            return;
        }
        const strengthOnly = parseStrengthOnly(text);
        if (strengthOnly) {
            handleStrengthOnly(strengthOnly);
            return;
        }

        setBusy(true);
        setStatus(null);
        try {
            const exact = lookupProduct(catalogRef.current, text);
            const local = exact.product
                ? { strict: true, items: [{ code: exact.product.code, strength: exact.strength, quantity: null, unit: 'box' }] }
                : parseQuoteText(text, COUNTRIES, token => Boolean(lookupProduct(catalogRef.current, token).product));
            let parsed = { items: local.items, country: local.country, strict: local.strict };

            if (!local.strict || !local.items.length) {
                const ai = await requestIntent(text);
                if (ai.status === 'out_of_scope') {
                    setStatus({ kind: 'error', text: t('composer.outOfScope') });
                    return;
                }
                if (ai.status === 'quote') {
                    const aiItems = (Array.isArray(ai.items) ? ai.items : [])
                        .filter(item => item && item.code)
                        .map(item => ({
                            code: item.code,
                            quantity: Number.isInteger(item.quantity) && item.quantity > 0 ? item.quantity : null,
                            quantityRaw: '',
                            quantityInvalid: false,
                            unit: item.unit === 'vial' ? 'vial' : 'box',
                            strength: Number.isFinite(item.strength) && item.strength > 0 ? item.strength : null,
                        }));
                    if (aiItems.length) parsed.items = aiItems;
                    if (ai.country) {
                        const aiCountry = COUNTRIES.find(country => country.code === ai.country);
                        if (aiCountry) parsed.country = aiCountry;
                    }
                } else if (ai.status === 'unclear' && !local.items.length) {
                    setStatus({ kind: 'info', text: t('composer.unclear') });
                    return;
                } else if (ai.status === 'limited') {
                    setStatus({ kind: 'info', text: t('composer.limited') });
                    if (!local.items.length) return;
                } else if ((ai.status === 'unavailable' || ai.status === 'invalid') && !local.items.length) {
                    setStatus({ kind: 'info', text: t('composer.unavailable') });
                    return;
                }
            }

            if (!parsed.items.length && parsed.country) {
                setDestination(parsed.country);
                setStatus({ kind: 'info', text: t('composer.countrySaved') });
                return;
            }
            if (!parsed.items.length) {
                setStatus({ kind: 'error', text: t(local.strict ? 'composer.noProducts' : 'composer.unavailable') });
                return;
            }
            if (rows.length) {
                setPendingMerge(parsed);
                setDialog({ type: 'merge' });
                return;
            }
            applyParsed(parsed, 'replace');
        } finally {
            setBusy(false);
        }
    };

    const patchRow = (id, changes) => {
        setRows(previous => previous.map(row => (row.id === id ? { ...row, ...changes } : row)));
        if (changes.qtyText !== undefined || changes.selectedKey !== undefined) setStatus(null);
    };

    const removeRow = id => {
        setRows(previous => previous.filter(row => row.id !== id));
        showToast(t('toast.removed'));
    };

    const replaceCode = (row, value) => {
        if (!catalogRef.current) return;
        const next = createRow({
            code: value,
            quantity: parseQuantityToken(row.qtyText).valid ? parseQuantityToken(row.qtyText).value : null,
            quantityRaw: row.qtyText,
            quantityInvalid: row.qtyText !== '' && !parseQuantityToken(row.qtyText).valid,
            unit: 'box',
            strength: null,
        }, catalogRef.current);
        setRows(previous => previous.map(item => (item.id === row.id ? { ...next, id: row.id } : item)));
    };

    const clearQuote = () => {
        setRows([]);
        setCountryCode('');
        setCountryQuery('');
        setInput('');
        setStatus(null);
        setRate(null);
        showToast(t('toast.clear'));
    };

    // ---- Text builders ------------------------------------------------------
    const statusDetail = row => {
        if (row.status === 'notfound') return t('wa.notFound');
        if (row.status === 'noSpec') return t('wa.noSpec');
        if (row.status === 'unavailable') return t('wa.unavailable');
        if (row.status === 'choose' || row.status === 'addQty' || row.status === 'confirmBoxes' || row.status === 'qtyError') {
            return t(row.status === 'choose' ? 'wa.noStrength' : 'wa.noQty');
        }
        return t('wa.noQty');
    };

    const buildQuoteText = ({ forInquiry = false } = {}) => {
        const lines = ['PEPMAKE quote'];
        derivedRows.forEach(row => {
            if (row.status === 'ready') {
                lines.push(`${codeLabel(row.selected)} | ${row.product.name} | ${packageText(row.selected, t)} | ${money(row.selected.priceCents)} × ${row.qty.value} = ${money(row.lineCents)}`);
            } else {
                lines.push(`${displayCode(row)} | ${statusDetail(row)}`);
            }
        });
        if (selectedCountry) {
            lines.push('', `${t('ship.destination')}: ${selectedCountry.name} (${selectedCountry.code})`);
        }
        lines.push(`${allReady ? t('summary.subtotal') : t('summary.matched')}: ${money(subtotalCents)}`);
        if (readyRows.length) lines.push(`${t('ship.weight')}: ${weightKg.toFixed(2)} kg`);
        if (rateData) {
            lines.push(`${t('ship.method')}: ${selectedRateChannel || t('ship.method')}`);
            lines.push(`${t('ship.fee')}: ${money1(shippingFeeCents)}`);
            lines.push(`${t('ship.transit')}: ${selectedRateTransit}`);
            lines.push(`${t('summary.total')}: ${money1(totalCents)}`);
        } else {
            lines.push(`${t('summary.total')}: ${t('summary.totalPending')}`);
        }
        if (attentionCount > 0 || forInquiry) lines.push('', t('summary.partial'));
        return lines.join('\n');
    };

    const buildHandoff = () => {
        const leadId = dialog?.type === 'whatsapp' ? dialog.rowId : null;
        const pending = derivedRows
            .filter(row => row.status !== 'ready')
            .sort((a, b) => Number(b.id === leadId) - Number(a.id === leadId));
        const lines = [t('wa.intro'), ''];
        if (readyRows.length) {
            lines.push(t('wa.confirmed') + ':');
            readyRows.forEach(row => {
                lines.push(`• ${codeLabel(row.selected)} — ${row.qty.value} ${row.qty.value === 1 ? t('unit.box') : t('unit.boxes')}`);
            });
        }
        if (pending.length) {
            if (readyRows.length) lines.push('');
            lines.push(t('wa.confirm') + ':');
            pending.forEach(row => {
                lines.push(`• ${displayCode(row)} — ${statusDetail(row)}`);
            });
        }
        lines.push('', `${t('wa.destination')}: ${selectedCountry ? `${selectedCountry.name} (${selectedCountry.code})` : t('wa.notSelected')}`);
        if (rateData) {
            lines.push(`${t('wa.shipping')}: ${money1(shippingFeeCents)} · ${selectedRateChannel || ''} · ${selectedRateTransit}`.replace(' ·  ·', ' ·'));
        } else {
            lines.push(`${t('wa.shipping')}: ${t('wa.shippingPending')}`);
        }
        return lines.join('\n').replace(/\n{3,}/g, '\n\n');
    };

    const handoffText = buildHandoff();
    const whatsappHref = getWhatsAppChatUrl(handoffText);

    async function copyText(text, key = 'wa.copied') {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            showToast(t(key));
        } catch {
            setCopied(false);
            setStatus({ kind: 'error', text: t('wa.copyFail') });
        }
    }

    const buildCartItems = () => readyRows.map(row => ({
        id: row.product.id,
        name: row.product.name,
        chemical: row.product.chemical,
        spec: row.selected.specLabel,
        spec_id: row.selected.specId,
        specId: row.selected.specId,
        price: row.selected.priceCents / 100,
        unitWeight: row.selected.unitWeight,
        qty: row.qty.value,
        image: row.product.image,
        abbreviation: row.product.code,
    }));

    // Hand the confirmed lines to the existing /checkout page. No cart,
    // payment or order UI is rendered here. A best-effort D1 sync keeps the
    // cart alive if checkout is reloaded; sessionStorage covers local/demo use.
    const continueToCheckout = async () => {
        if (!rateData || checkoutBusy) return;
        setCheckoutBusy(true);
        const items = buildCartItems();
        const handoff = {
            v: 1,
            items,
            countryCode: countryCode || '',
            shippingService: selectedRate?.cardKey || '',
            createdAt: Date.now(),
        };
        try {
            sessionStorage.setItem(HANDOFF_KEY, JSON.stringify(handoff));
            if (countryCode) {
                sessionStorage.setItem(CHECKOUT_COUNTRY_KEY, JSON.stringify({ code: countryCode, at: Date.now() }));
            } else {
                sessionStorage.removeItem(CHECKOUT_COUNTRY_KEY);
            }
            if (selectedRate?.cardKey) {
                sessionStorage.setItem(CHECKOUT_SHIPPING_KEY, JSON.stringify({ id: selectedRate.cardKey, at: Date.now() }));
            } else {
                sessionStorage.removeItem(CHECKOUT_SHIPPING_KEY);
            }
        } catch {
            setCheckoutBusy(false);
            setStatus({ kind: 'error', text: t('summary.checkoutUnavailable') });
            return;
        }
        try {
            // No version on purpose: checkout is a new destination, so D1 should
            // replace the previous cart instead of rejecting a stale version 0.
            const synced = await Promise.race([
                fetch('/api/cart/sync', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ items }),
                }).then(async response => (response.ok ? response.json() : null)).catch(() => null),
                new Promise(resolve => setTimeout(() => resolve(null), 900)),
            ]);
            if (synced?.success && Number.isInteger(synced.version)) {
                sessionStorage.setItem(HANDOFF_KEY, JSON.stringify({ ...handoff, version: synced.version }));
            }
        } catch {}
        window.location.assign('/checkout');
    };

    let primaryLabel = t('summary.quoteShort');
    let primaryDisabled = false;
    if (rows.length) {
        if (attentionCount > 0) primaryLabel = t('summary.reviewShort');
        else if (!countryCode) primaryLabel = t('summary.destinationShort');
        else if (shippingState === 'error') primaryLabel = t('summary.retryShort');
        else if (rateData) primaryLabel = t('summary.checkoutShort');
        else if (!validForShipping) primaryLabel = t('nav.whatsapp');
        else {
            primaryLabel = t('summary.calculatingShort');
            primaryDisabled = true;
        }
        if (checkoutBusy) primaryDisabled = true;
    } else if (!catalog) {
        primaryDisabled = !input.trim();
    }

    const focusFirstIssue = () => {
        const container = listRef.current;
        if (!container) return;
        const target = container.querySelector(
            '.q-item-choose, .q-item-addQty, .q-item-confirmBoxes, .q-item-qtyError, .q-item-notFound, .q-item-noSpec, .q-item-unavailable',
        ) || container.querySelector('.q-item:not(.q-item-ready)');
        if (!target) {
            container.scrollIntoView({ behavior: 'smooth', block: 'start' });
            return;
        }
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        target.classList.remove('is-attention-flash');
        // Force the animation to restart if the customer presses Review twice.
        void target.offsetWidth;
        target.classList.add('is-attention-flash');
        setTimeout(() => target.classList.remove('is-attention-flash'), 2000);
    };

    const onPrimary = () => {
        if (!rows.length) {
            composerRef.current?.focus();
            return;
        }
        if (attentionCount > 0) {
            focusFirstIssue();
            showToast(t('toast.review'));
            return;
        }
        if (!countryCode) {
            shippingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            setTimeout(() => countryInputRef.current?.focus(), 320);
            showToast(t('toast.destination'));
            return;
        }
        if (shippingState === 'error') {
            showToast(t('toast.retry'));
            setRetryTick(value => value + 1);
            return;
        }
        if (!validForShipping) {
            setDialog({ type: 'whatsapp', rowId: null });
            return;
        }
        if (rateData) continueToCheckout();
    };

    const summarySubtotalLabel = allReady ? t('summary.subtotal') : t('summary.matched');
    const amountCaption = rateData
        ? t('summary.includesShipping')
        : attentionCount > 0
            ? t('summary.partialShort')
            : t('summary.subtotalOnly');

    const resizeComposer = element => {
        if (!element) return;
        element.style.height = 'auto';
        element.style.height = `${Math.min(132, Math.max(28, element.scrollHeight))}px`;
    };

    const fillExample = () => {
        setInput(t('composer.exampleList'));
        requestAnimationFrame(() => {
            if (composerRef.current) {
                composerRef.current.focus();
                resizeComposer(composerRef.current);
            }
        });
    };

    const addSuggestion = product => {
        const full = catalogRef.current?.productsById.get(product.id);
        if (!full) {
            setStatus({ kind: 'info', text: t('composer.unavailable') });
            return;
        }
        const exact = lookupProduct(catalogRef.current, input);
        const row = createRow({
            code: full.code,
            quantity: null,
            quantityRaw: '',
            quantityInvalid: false,
            unit: 'box',
            strength: exact.product?.id === product.id ? exact.strength : null,
        }, catalogRef.current);
        setRows(previous => [...previous, row]);
        setInput('');
        setSearchOpen(false);
        setSearchActive(-1);
        setStatus(null);
        requestAnimationFrame(() => {
            resizeComposer(composerRef.current);
            listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    };

    const emptyCountryChip = !rows.length && selectedCountry && (
        <div className="q-draft-country">
            <span>{t('ship.destination')}: <strong>{selectedCountry.name}</strong></span>
            <button type="button" onClick={() => { setCountryCode(''); setCountryQuery(''); }} aria-label={t('merge.cancel')}>×</button>
        </div>
    );

    return (
        <div className={`q-page ${rows.length ? 'q-has-results' : ''} ${keyboardOpen ? 'q-keyboard-open' : ''}`}>
            <Helmet htmlAttributes={{ lang }}>
                <title>{`${t('hero.seoTitle')} | PEPMAKE`}</title>
                <meta name="robots" content="index, follow" />
                <link rel="canonical" href="https://pepmake.com/quote" />
                <meta name="description" content={t('hero.description')} />
            </Helmet>

            <div className="q-shell">
                <section className={`q-hero ${rows.length ? 'q-hero-compact' : ''}`}>
                    <div className="q-hero-inner">
                        <div className="q-lang-row">
                            <span className="q-lang-auto-dot" aria-hidden="true" />
                            <LangSwitch lang={lang} onChange={chooseLang} label={t('nav.language')} />
                        </div>
                        <h1 className="q-title">{t('hero.title')}</h1>
                        {!rows.length && <QuoteTips t={t} />}

                        <form className="q-composer" onSubmit={submit}>
                            <div className="q-search-wrap" ref={composerWrapRef}>
                                <div className="q-searchbar">
                                    <span className="q-searchbar-icon" aria-hidden="true">
                                        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.9">
                                            <circle cx="10.5" cy="10.5" r="6.5" />
                                            <path d="m16 16 4 4" />
                                        </svg>
                                    </span>
                                    <textarea
                                        ref={composerRef}
                                        rows={1}
                                        value={input}
                                        maxLength={MAX_INPUT}
                                        aria-label={t('composer.placeholder')}
                                        placeholder={t('composer.placeholder')}
                                        aria-autocomplete="list"
                                        aria-expanded={searchOpen}
                                        aria-controls="q-product-suggestions"
                                        onChange={event => {
                                            setInput(event.target.value);
                                            resizeComposer(event.target);
                                        }}
                                        onFocus={() => {
                                            if (searchItems.length && input.trim()) setSearchOpen(true);
                                        }}
                                        onKeyDown={event => {
                                            if (searchOpen) {
                                                if (event.key === 'ArrowDown') {
                                                    event.preventDefault();
                                                    setSearchActive(index => Math.min(searchItems.length - 1, index + 1));
                                                    return;
                                                }
                                                if (event.key === 'ArrowUp') {
                                                    event.preventDefault();
                                                    setSearchActive(index => Math.max(-1, index - 1));
                                                    return;
                                                }
                                                if (event.key === 'Escape') {
                                                    setSearchOpen(false);
                                                    return;
                                                }
                                                if (event.key === 'Enter' && !event.shiftKey && searchActive >= 0 && searchItems[searchActive]) {
                                                    event.preventDefault();
                                                    addSuggestion(searchItems[searchActive]);
                                                    return;
                                                }
                                            }
                                            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                                                event.preventDefault();
                                                submit(event);
                                            }
                                        }}
                                    />
                                    {input && (
                                        <button
                                            type="button"
                                            className="q-searchbar-clear"
                                            aria-label={t('composer.clear')}
                                            onClick={() => { setInput(''); setStatus(null); setSearchOpen(false); requestAnimationFrame(() => resizeComposer(composerRef.current)); }}
                                        >
                                            ×
                                        </button>
                                    )}
                                </div>

                                {searchOpen && (
                                    <div className="q-suggest" id="q-product-suggestions" role="listbox" aria-label={t('composer.search')}>
                                        {searchBusy ? (
                                            <div className="q-suggest-state">
                                                <span className="q-spinner q-spinner-dark" aria-hidden="true" />
                                                {t('composer.searching')}
                                            </div>
                                        ) : searchItems.length ? (
                                            searchItems.map((product, index) => {
                                                const spec = cheapestSaleable(product);
                                                return (
                                                    <button
                                                        key={product.id}
                                                        type="button"
                                                        role="option"
                                                        aria-selected={searchActive === index}
                                                        className={`q-suggest-row ${searchActive === index ? 'is-active' : ''}`}
                                                        onMouseDown={event => event.preventDefault()}
                                                        onClick={() => addSuggestion(product)}
                                                    >
                                                        <span className="q-suggest-main">
                                                            <strong>{product.name}</strong>
                                                            <small>
                                                                {product.abbreviation || product.id}
                                                                {spec ? ` · ${t('composer.from', { price: money(Math.round(Number(spec.price) * 100)) })}` : ''}
                                                            </small>
                                                        </span>
                                                        <span className="q-suggest-add">{t('composer.add')}</span>
                                                    </button>
                                                );
                                            })
                                        ) : searchError ? (
                                            <div className="q-suggest-state q-suggest-error">{t('composer.searchError')}</div>
                                        ) : (
                                            <div className="q-suggest-state">{t('composer.noMatches', { q: searchQuery })}</div>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className="q-composer-tools">
                                <button type="button" className="q-chip" onClick={fillExample}>
                                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                                        <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" />
                                        <circle cx="12" cy="12" r="3.2" />
                                    </svg>
                                    {t('composer.example')}
                                </button>
                                <a className="q-chip" href="/products">
                                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                                        <path d="M4 6h16M4 12h16M4 18h10" />
                                    </svg>
                                    {t('composer.search')}
                                </a>
                                {input.length > 900 && <span className="q-counter">{input.length}/{MAX_INPUT}</span>}
                            </div>

                            <div className="q-composer-actions">
                                <button className="q-btn q-btn-primary q-btn-get" type="submit" disabled={busy || !input.trim() || !catalog}>
                                    {(busy || (!catalog && !catalogError)) && <span className="q-spinner" aria-hidden="true" />}
                                    {busy
                                        ? t('composer.checking')
                                        : !catalog && !catalogError
                                            ? t('composer.loadingCatalog')
                                            : t('composer.get')}
                                </button>
                            </div>
                        </form>

                        {!catalog && !catalogError && (
                            <p className="q-status q-status-info q-inline-loading" role="status">
                                <span className="q-spinner q-spinner-dark" aria-hidden="true" />
                                {t('composer.loadingCatalog')}
                            </p>
                        )}
                        {busy && slowBusy && (
                            <p className="q-status q-status-info" role="status">
                                {t('composer.slow')}
                            </p>
                        )}
                        {emptyCountryChip}
                        {status && (
                            <p className={`q-status q-status-${status.kind}`} role="status">{status.text}</p>
                        )}
                        {catalogError && (
                            <div className="q-status q-status-error q-status-with-action" role="alert">
                                <span>{t('composer.unavailable')}</span>
                                <button
                                    type="button"
                                    className="q-btn q-btn-small q-btn-soft"
                                    onClick={() => {
                                        setCatalogError(false);
                                        setCatalogTick(value => value + 1);
                                    }}
                                >
                                    {t('ship.retry')}
                                </button>
                            </div>
                        )}
                    </div>
                </section>

                {rows.length > 0 && (
                    <div className="q-results">
                        <section className="q-list" ref={listRef} aria-label={t('list.title')}>
                            <div className="q-section-head">
                                <h2>{t('list.title')}</h2>
                                <div className="q-section-meta">
                                    <span className="q-count">{rows.length === 1 ? t('list.countOne') : t('list.count', { n: rows.length })}</span>
                                    <button className="q-list-clear" type="button" onClick={clearQuote}>{t('composer.clear')}</button>
                                </div>
                            </div>
                            {attentionCount > 0 && (
                                <div className="q-list-alert" role="alert">
                                    <div>
                                        <strong>{attentionCount === 1 ? t('summary.blockedOne') : t('summary.blocked', { n: attentionCount })}</strong>
                                        <span>{t('summary.blockedHint')}</span>
                                    </div>
                                    <button type="button" className="q-btn q-btn-small q-btn-soft" onClick={focusFirstIssue}>
                                        {t('summary.fix')}
                                    </button>
                                </div>
                            )}
                            {derivedRows.map(row => (
                                <ItemCard
                                    key={row.id}
                                    row={row}
                                    t={t}
                                    onPatch={patchRow}
                                    onRemove={removeRow}
                                    onAsk={rowId => setDialog({ type: 'whatsapp', rowId })}
                                    onReplaceCode={replaceCode}
                                />
                            ))}
                        </section>

                        <section className="q-price" ref={shippingRef} aria-labelledby="q-ship-title">
                            <div className="q-price-grid">
                                <section className="q-card q-ship" aria-labelledby="q-ship-title">
                                    <div className="q-card-head">
                                        <h2 id="q-ship-title">{t('ship.title')}</h2>
                                    </div>
                                    <label className="q-field q-field-country">
                                        <span className="q-field-label">{t('ship.destination')}</span>
                                        <CountryPicker
                                            code={countryCode}
                                            query={countryQuery}
                                            onChange={value => {
                                                setCountryQuery(value);
                                                if (countryCode) setCountryCode('');
                                            }}
                                            onSelect={setDestination}
                                            onClear={() => { setCountryCode(''); setCountryQuery(''); }}
                                            t={t}
                                            inputRef={countryInputRef}
                                        />
                                    </label>
                                    {!selectedCountry && <p className="q-hint">{t('ship.noCountry')}</p>}

                                    {rateData && rateOptions.length > 0 && (
                                        <div className="q-ship-options" role="radiogroup" aria-label={t('ship.options')}>
                                            {rateOptions.map(option => (
                                                <button
                                                    key={option.id}
                                                    type="button"
                                                    role="radio"
                                                    aria-checked={selectedRate?.id === option.id}
                                                    className={`q-ship-option${selectedRate?.id === option.id ? ' is-selected' : ''}`}
                                                    onClick={() => chooseRate(option)}
                                                >
                                                    <span className="q-ship-option-main">
                                                        <span className="q-ship-option-carrier">
                                                            {option.carrierName}
                                                            {option.id === rateData.recommendedServiceId && <em>{t('ship.recommended')}</em>}
                                                        </span>
                                                        {option.carrierName !== option.serviceName && <span className="q-ship-option-service">{option.serviceName}</span>}
                                                    </span>
                                                    <span className="q-ship-option-meta">
                                                        <strong>{money1(Math.round(Number(option.shippingFee) * 100))}</strong>
                                                        <small>{option.estimatedDays || t('ship.transitPending')}</small>
                                                        <small>{option.includesDuties ? t('ship.ddp') : t('ship.ddu')}</small>
                                                    </span>
                                                </button>
                                            ))}
                                        </div>
                                    )}

                                    <dl className="q-ship-lines">
                                        <div>
                                            <dt>{t('ship.weight')}</dt>
                                            <dd>{readyRows.length ? `${weightKg.toFixed(2)} kg` : '—'}</dd>
                                        </div>
                                    </dl>

                                    {rateData && Number.isFinite(Number(rateData.exchangeRate)) && (
                                        <p className="q-ship-fx">
                                            {t('ship.fxLine', {
                                                rate: Number(rateData.exchangeRate).toFixed(4),
                                                markup: Number(rateData.markupUsd ?? 5).toFixed(0),
                                            })}
                                            {rateData.exchangeRateStale ? ` · ${t('ship.fxStale')}` : ''}
                                        </p>
                                    )}

                                    {shippingBusy && <p className="q-hint q-hint-info q-inline-loading"><span className="q-spinner q-spinner-dark" aria-hidden="true" />{shippingState === 'waiting' ? t('ship.update') : t('ship.calc')}</p>}
                                    {shippingState === 'error' && (
                                        <div className="q-ship-error" role="status">
                                            <p>{t('ship.error')}</p>
                                            <div className="q-inline-actions">
                                                <button type="button" className="q-btn q-btn-small q-btn-soft" onClick={() => setRetryTick(value => value + 1)}>{t('ship.retry')}</button>
                                                <button type="button" className="q-btn q-btn-small q-btn-text" onClick={() => setDialog({ type: 'whatsapp', rowId: null })}>{t('nav.whatsapp')}</button>
                                            </div>
                                        </div>
                                    )}
                                    {allReady && selectedCountry && !validForShipping && (
                                        <p className="q-hint q-hint-warn">{t('ship.manual')}</p>
                                    )}
                                    {rateData && <p className="q-hint q-hint-muted">{selectedIncludesDuties ? t('ship.noteDuties') : t('ship.note')}</p>}
                                </section>

                                <section className="q-card q-summary" aria-labelledby="q-summary-title">
                                    <div className="q-card-head">
                                        <h2 id="q-summary-title">{t('summary.title')}</h2>
                                    </div>
                                    <dl className="q-summary-lines">
                                        <div>
                                            <dt>{summarySubtotalLabel}</dt>
                                            <dd>{money(subtotalCents)}</dd>
                                        </div>
                                        {attentionCount > 0 && (
                                            <div className="q-summary-attention">
                                                <span>{t('summary.pending', { n: attentionCount })}</span>
                                            </div>
                                        )}
                                        <div>
                                            <dt>{t('ship.weight')}</dt>
                                            <dd>{readyRows.length ? `${weightKg.toFixed(2)} kg` : '—'}</dd>
                                        </div>
                                        <div>
                                            <dt>{t('ship.fee')}</dt>
                                            <dd>{rateData ? money1(shippingFeeCents) : shippingBusy ? t('summary.calculating') : t('summary.totalPending')}</dd>
                                        </div>
                                        {rateData && (
                                            <div className="q-summary-rate">
                                                <span>{selectedRateChannel}</span>
                                                <span>{selectedRateTransit}</span>
                                            </div>
                                        )}
                                        <div className="q-summary-total">
                                            <dt>{t('summary.total')}</dt>
                                            <dd>{rateData ? money1(totalCents) : '—'}</dd>
                                        </div>
                                    </dl>
                                    {attentionCount > 0 && <p className="q-hint q-hint-warn">{t('summary.partial')}</p>}
                                </section>
                            </div>

                            <div className="q-checkout-panel">
                                <p className="q-checkout-note">{t('summary.checkoutNote')}</p>
                                <button
                                    type="button"
                                    className="q-btn q-btn-primary q-checkout-button"
                                    onClick={onPrimary}
                                    disabled={primaryDisabled}
                                >
                                    {checkoutBusy && <span className="q-spinner" aria-hidden="true" />}
                                    {checkoutBusy ? t('checkout.preparing') : primaryLabel}
                                </button>
                                <div className="q-summary-actions">
                                    <button
                                        type="button"
                                        className="q-text-btn"
                                        disabled={!rows.length}
                                        onClick={() => copyText(buildQuoteText({ forInquiry: attentionCount > 0 }), 'toast.copied')}
                                    >
                                        {attentionCount > 0 ? t('summary.inquiry') : t('summary.copy')}
                                    </button>
                                    <button
                                        type="button"
                                        className="q-text-btn"
                                        disabled={!rateData}
                                        onClick={() => {
                                            try {
                                                downloadImage(buildQuoteText().split('\n').slice(1));
                                            } catch {
                                                setStatus({ kind: 'error', text: t('wa.copyFail') });
                                            }
                                        }}
                                    >
                                        {t('summary.png')}
                                    </button>
                                </div>
                            </div>
                        </section>
                    </div>
                )}

                {!rows.length && (
                    <section className="q-guide" aria-labelledby="q-guide-title">
                        <h2 id="q-guide-title">{t('guide.title')}</h2>
                        <p>{t('guide.intro')}</p>
                        <div className="q-guide-grid">
                            {['specs', 'shipping', 'bulk'].map(topic => (
                                <div key={topic}>
                                    <h3>{t(`guide.${topic}Title`)}</h3>
                                    <p>{t(`guide.${topic}`)}</p>
                                </div>
                            ))}
                        </div>
                        <a href="/products">{t('guide.catalog')}</a>
                    </section>
                )}
                {!rows.length && (
                    <footer className="q-trust q-trust-empty">
                        <a href="/feedback" target="_blank" rel="noopener noreferrer">{t('trust.feedback')}</a>
                        <span aria-hidden="true">·</span>
                        <a href="/quality#batch-certificates" target="_blank" rel="noopener noreferrer">{t('trust.coas')}</a>
                        <span aria-hidden="true">·</span>
                        <a href="/shipping" target="_blank" rel="noopener noreferrer">{t('trust.shipping')}</a>
                    </footer>
                )}
            </div>

            {rows.length > 0 && (
                <div className={`q-bottom-bar ${keyboardOpen ? 'is-hidden' : ''}`} role="region" aria-label={t('summary.title')}>
                    <div className="q-bottom-amount">
                        <strong>{rateData ? money1(totalCents) : money(subtotalCents)}</strong>
                        <span>{amountCaption}</span>
                    </div>
                    <div className="q-bottom-actions">
                        <button type="button" className="q-btn q-btn-primary q-bottom-primary" onClick={onPrimary} disabled={primaryDisabled}>
                            {checkoutBusy && <span className="q-spinner" aria-hidden="true" />}
                            {checkoutBusy ? t('checkout.preparing') : primaryLabel}
                        </button>
                        <button type="button" className="q-bottom-wa" aria-label={t('nav.whatsapp')} onClick={() => setDialog({ type: 'whatsapp', rowId: null })}>
                            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                                <path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.5L3 21l2-5.4A8.5 8.5 0 1 1 21 11.5Z" />
                            </svg>
                        </button>
                    </div>
                </div>
            )}

            {dialog?.type === 'merge' && pendingMerge && (
                <div className="q-overlay" onMouseDown={event => { if (event.target === event.currentTarget) setDialog(null); }}>
                    <div className="q-dialog" role="dialog" aria-modal="true" aria-labelledby="q-merge-title">
                        <div className="q-dialog-head">
                            <h2 id="q-merge-title">{t('merge.title')}</h2>
                            <button type="button" className="q-dialog-close" aria-label={t('wa.close')} onClick={() => setDialog(null)}>×</button>
                        </div>
                        <div className="q-dialog-body">
                            <p>{t('merge.text')}</p>
                            <ul className="q-dialog-list">
                                {pendingMerge.items.map((item, index) => (
                                    <li key={index}>{item.code} × {item.quantity || 1}</li>
                                ))}
                            </ul>
                        </div>
                        <div className="q-dialog-actions">
                            <button type="button" className="q-btn q-btn-primary" autoFocus onClick={() => applyParsed(pendingMerge, 'add')}>{t('merge.add')}</button>
                            <button type="button" className="q-btn q-btn-soft" onClick={() => applyParsed(pendingMerge, 'replace')}>{t('merge.replace')}</button>
                            <button type="button" className="q-btn q-btn-text" onClick={() => { setDialog(null); setPendingMerge(null); }}>{t('merge.cancel')}</button>
                        </div>
                    </div>
                </div>
            )}

            {dialog?.type === 'whatsapp' && (
                <div className="q-overlay" onMouseDown={event => { if (event.target === event.currentTarget) setDialog(null); }}>
                    <div className="q-dialog q-dialog-wa" role="dialog" aria-modal="true" aria-labelledby="q-wa-title">
                        <div className="q-dialog-head">
                            <h2 id="q-wa-title">{t('wa.title')}</h2>
                            <button type="button" className="q-dialog-close" aria-label={t('wa.close')} onClick={() => setDialog(null)}>×</button>
                        </div>
                        <div className="q-dialog-body">
                            <textarea className="q-preview" readOnly rows={Math.min(20, handoffText.split('\n').length + 3)} value={handoffText} aria-label={t('wa.title')} />
                            <p className="q-hint q-hint-muted">{t('wa.only')}</p>
                        </div>
                        <div className="q-dialog-actions">
                            <a className="q-btn q-btn-primary" href={whatsappHref} target="_blank" rel="noopener noreferrer">{t('wa.open')}</a>
                            <button type="button" className="q-btn q-btn-soft" onClick={() => copyText(handoffText)}>{copied ? t('wa.copied') : t('wa.copy')}</button>
                            <button type="button" className="q-btn q-btn-text" onClick={() => setDialog(null)}>{t('wa.close')}</button>
                        </div>
                    </div>
                </div>
            )}

            {toast && (
                <div className="q-toast" role="status">
                    {toast.message}
                </div>
            )}
        </div>
    );
}
