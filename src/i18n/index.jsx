import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import en from './en.js';
import es from './es.js';

const DICTIONARIES = { en, es };
const STORAGE_KEY = 'pepmake_lang';

const LanguageContext = createContext({ lang: 'en', setLang: () => {}, t: (k) => k });

export function LanguageProvider({ children }) {
    const location = useLocation();
    const navigate = useNavigate();
    const pathLang = location.pathname.startsWith('/es') ? 'es' : 'en';
    const [lang, setLangState] = useState(pathLang);

    // Language follows the URL (/es prefix → Spanish, otherwise English).
    useEffect(() => {
        setLangState(pathLang);
    }, [pathLang]);

    useEffect(() => {
        try { localStorage.setItem(STORAGE_KEY, lang); } catch { /* ignore */ }
        document.documentElement.setAttribute('lang', lang);
    }, [lang]);

    const setLang = useCallback((next) => {
        if (next === pathLang) return;
        const basePath = location.pathname.replace(/^\/es(?=\/|$)/, '') || '/';
        navigate((next === 'es' ? '/es' : '') + basePath + location.search + location.hash);
        setLangState(next);
    }, [location.pathname, location.search, location.hash, navigate, pathLang]);

    const t = useCallback((key, vars) => {
        const dict = DICTIONARIES[lang] || en;
        let text = dict[key] !== undefined ? dict[key] : (en[key] !== undefined ? en[key] : key);
        if (vars) {
            for (const [k, v] of Object.entries(vars)) {
                text = String(text).replace(`{${k}}`, String(v));
            }
        }
        return text;
    }, [lang]);

    return (
        <LanguageContext.Provider value={{ lang, setLang, t }}>
            {children}
        </LanguageContext.Provider>
    );
}

export function useI18n() {
    return useContext(LanguageContext);
}

export function LanguageSwitcher({ style }) {
    const { lang, setLang } = useI18n();
    const [open, setOpen] = useState(false);
    const ref = useRef(null);

    useEffect(() => {
        const onDocClick = (e) => {
            if (ref.current && !ref.current.contains(e.target)) setOpen(false);
        };
        document.addEventListener('mousedown', onDocClick);
        return () => document.removeEventListener('mousedown', onDocClick);
    }, []);

    const options = [
        { code: 'en', label: 'English' },
        { code: 'es', label: 'Español' },
    ];

    return (
        <div className="lang-switcher" ref={ref} style={style}>
            <button
                type="button"
                className="lang-switcher-btn"
                aria-label="Change language"
                aria-haspopup="listbox"
                aria-expanded={open}
                onClick={() => setOpen(o => !o)}
            >
                <span>{lang.toUpperCase()}</span>
                <span className="lang-chevron">▾</span>
            </button>
            {open && (
                <div className="lang-dropdown" role="listbox">
                    {options.map(opt => (
                        <button
                            key={opt.code}
                            type="button"
                            role="option"
                            aria-selected={lang === opt.code}
                            className={`lang-option ${lang === opt.code ? 'active' : ''}`}
                            onClick={() => { setLang(opt.code); setOpen(false); }}
                        >
                            <span>{opt.label}</span>
                            {lang === opt.code && <span>✓</span>}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
