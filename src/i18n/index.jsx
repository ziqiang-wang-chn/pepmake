import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
    DEFAULT_LOCALE,
    LOCALES,
    htmlLang as htmlLangFor,
    isLocaleCode,
    localeEntry,
    localeFromPath,
    localeLabel,
    localePath,
    localizedArticlePath,
    matchBrowserLocale,
    stripLocale,
} from '../config/locales';
import en from './en.js';
import es from './es.js';
import pt from './pt.js';
import fr from './fr.js';
import de from './de.js';

const DICTIONARIES = { en, es, pt, fr, de };

/** Only an explicit language choice is stored, so a first visit is never poisoned. */
const STORAGE_KEY = 'pepmake_lang';

const LanguageContext = createContext({
    lang: DEFAULT_LOCALE,
    htmlLang: 'en',
    setLang: () => {},
    t: key => key,
    articleVersions: null,
    setArticleVersions: () => {},
});

const warnedKeys = new Set();

export function LanguageProvider({ children }) {
    const location = useLocation();
    const navigate = useNavigate();
    const pathLang = localeFromPath(location.pathname);
    const [lang, setLangState] = useState(pathLang);
    // Article translations available for the article currently open (if any).
    const [articleVersions, setArticleVersions] = useState(null);

    // The URL is authoritative: /pt/… renders Portuguese regardless of any preference.
    useEffect(() => {
        setLangState(pathLang);
    }, [pathLang]);

    useEffect(() => {
        document.documentElement.setAttribute('lang', htmlLangFor(lang));
    }, [lang]);

    // Auto-detect runs once, on the unprefixed root entry only. Priority:
    // saved preference → navigator.languages (order kept) → navigator.language → English.
    // `replace` keeps the back button from bouncing between locales, and the query
    // string / hash survive the hop.
    useEffect(() => {
        if (location.pathname !== '/' || typeof window === 'undefined') return;
        // Crawler snapshots must always be rendered in the default language.
        if (window.__PEPMAKE_PRERENDER__) return;
        let stored = null;
        try { stored = localStorage.getItem(STORAGE_KEY); } catch { /* storage blocked */ }
        const target = isLocaleCode(stored)
            ? stored
            : matchBrowserLocale(navigator.languages, navigator.language);
        if (target === DEFAULT_LOCALE) return;
        navigate(localePath(target, '/') + location.search + location.hash, { replace: true });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const setLang = useCallback((next) => {
        const code = isLocaleCode(next) ? next : DEFAULT_LOCALE;
        // An explicit pick is always remembered — including the language already shown.
        try { localStorage.setItem(STORAGE_KEY, code); } catch { /* storage blocked */ }
        if (code !== pathLang) {
            const base = stripLocale(location.pathname);
            navigate(localePath(code, base) + location.search + location.hash);
        }
        setLangState(code);
    }, [location.pathname, location.search, location.hash, navigate, pathLang]);

    const t = useCallback((key, vars) => {
        const dict = DICTIONARIES[lang] || en;
        let text = dict[key] !== undefined ? dict[key] : en[key];
        if (text === undefined) {
            if (import.meta.env?.DEV && !warnedKeys.has(key)) {
                warnedKeys.add(key);
                console.warn('[i18n] missing key:', key);
            }
            text = key;
        }
        if (vars) {
            for (const [name, value] of Object.entries(vars)) {
                text = String(text).split(`{${name}}`).join(String(value));
            }
        }
        return text;
    }, [lang]);

    return (
        <LanguageContext.Provider value={{
            lang,
            htmlLang: htmlLangFor(lang),
            setLang,
            t,
            articleVersions,
            setArticleVersions,
        }}>
            {children}
        </LanguageContext.Provider>
    );
}

export function useI18n() {
    return useContext(LanguageContext);
}

/** Locale-aware number formatting (prices stay USD; grouping follows the locale). */
export function useNumberFormat() {
    const { htmlLang } = useI18n();
    return useCallback((value, options = {}) => {
        const number = Number(value);
        if (!Number.isFinite(number)) return String(value ?? '');
        try {
            return new Intl.NumberFormat(htmlLang, options).format(number);
        } catch {
            return number.toLocaleString('en-US');
        }
    }, [htmlLang]);
}

export function LanguageSwitcher({ style }) {
    const { lang, setLang, t, articleVersions } = useI18n();
    const [open, setOpen] = useState(false);
    const [notice, setNotice] = useState(null);
    const ref = useRef(null);

    useEffect(() => {
        const onDocClick = (event) => {
            if (ref.current && !ref.current.contains(event.target)) {
                setOpen(false);
                setNotice(null);
            }
        };
        document.addEventListener('mousedown', onDocClick);
        return () => document.removeEventListener('mousedown', onDocClick);
    }, []);

    const options = LOCALES.map(({ code, label }) => ({ code, label }));

    const choose = (code) => {
        // On an article page, a missing translation is explained instead of 404'ing.
        if (articleVersions?.slug && code !== lang && !articleVersions.versions?.includes(code)) {
            setNotice({
                language: localeLabel(code),
                href: localizedArticlePath(DEFAULT_LOCALE, articleVersions.slug),
            });
            return;
        }
        setNotice(null);
        setLang(code);
        setOpen(false);
    };

    return (
        <div className="lang-switcher" ref={ref} style={style}>
            <button
                type="button"
                className="lang-switcher-btn"
                aria-label={`${localeEntry(lang).htmlLang.split('-')[0].toUpperCase()} — ${t('lang.switcherLabel')} (${localeLabel(lang)})`}
                aria-haspopup="listbox"
                aria-expanded={open}
                onClick={() => { setOpen(value => !value); setNotice(null); }}
            >
                <span>{localeEntry(lang).htmlLang.split('-')[0].toUpperCase()}</span>
                <span className="lang-chevron">▾</span>
            </button>
            {open && (
                <div className="lang-dropdown" role="listbox" aria-label={t('lang.switcherLabel')}>
                    {options.map(option => (
                        <button
                            key={option.code}
                            type="button"
                            role="option"
                            aria-selected={lang === option.code}
                            lang={htmlLangFor(option.code)}
                            className={`lang-option ${lang === option.code ? 'active' : ''}`}
                            onClick={() => choose(option.code)}
                        >
                            <span>{option.label}</span>
                            {lang === option.code && <span aria-hidden="true">✓</span>}
                        </button>
                    ))}
                    {notice && (
                        <p className="lang-notice" role="status">
                            {t('lang.articleMissing', { language: notice.language })}{' '}
                            <a href={notice.href} lang="en">{t('lang.articleMissingLink')}</a>
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}
