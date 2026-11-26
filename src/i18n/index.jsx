import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import en from './en.js';
import es from './es.js';

const DICTIONARIES = { en, es,
    fr: {
        'blog.listTitle': 'Articles scientifiques et bibliothèque de recherche',
        'blog.listSubtitle': 'Études, protocoles de laboratoire et méthodes analytiques.',
        'blog.listDesc': 'Consultez les articles scientifiques et les ressources de recherche de PEPMAKE.',
        'blog.searchPlaceholder': 'Rechercher un sujet, un auteur ou un mot-clé…',
        'blog.loading': 'Chargement de l’article…',
        'blog.retry': 'Réessayer',
        'blog.back': 'Retour à la bibliothèque',
        'blog.readTime': 'de lecture',
        'blog.byAuthor': 'Par',
        'blog.versionUnavailable': 'Cette version de l’article est indisponible.',
    },
    de: {
        'blog.listTitle': 'Wissenschaftliche Artikel und Forschungsbibliothek',
        'blog.listSubtitle': 'Studien, Laborprotokolle und analytische Methoden.',
        'blog.listDesc': 'Entdecken Sie wissenschaftliche Artikel und Forschungsressourcen von PEPMAKE.',
        'blog.searchPlaceholder': 'Nach Thema, Autor oder Stichwort suchen…',
        'blog.loading': 'Artikel wird geladen…',
        'blog.retry': 'Erneut versuchen',
        'blog.back': 'Zurück zur Forschungsbibliothek',
        'blog.readTime': 'Lesezeit',
        'blog.byAuthor': 'Von',
        'blog.versionUnavailable': 'Diese Artikelversion ist nicht verfügbar.',
    },
};
const STORAGE_KEY = 'pepmake_lang';

const LanguageContext = createContext({ lang: 'en', setLang: () => {}, t: (k) => k });

export function LanguageProvider({ children }) {
    const location = useLocation();
    const navigate = useNavigate();
    const pathLang = location.pathname.match(/^\/(es|fr|de)(?:\/|$)/)?.[1] || 'en';
    const [lang, setLangState] = useState(pathLang);

    // Language follows the URL (/es prefix → Spanish, otherwise English).
    useEffect(() => {
        setLangState(pathLang);
    }, [pathLang]);

    useEffect(() => {
        document.documentElement.setAttribute('lang', lang);
    }, [lang]);

    // One-time auto-detect: if the visitor hasn't explicitly chosen a language
    // and their browser locale is Spanish, route them to the /es site.
    // Default stays English. localStorage is only written on an explicit switch,
    // so a first visit is never poisoned into an 'en' default.
    useEffect(() => {
        if (pathLang !== 'en' || /^\/blog\//.test(location.pathname)) return;
        let stored = null;
        try { stored = localStorage.getItem(STORAGE_KEY); } catch {}
        if (stored === 'en') return;              // explicitly chose English
        const basePath = location.pathname.replace(/^\/(?:es|fr|de)(?=\/|$)/, '') || '/';
        const esUrl = (basePath === '/' ? '/es' : '/es' + basePath) + location.search + location.hash;
        if (stored === 'es') { navigate(esUrl); return; } // previously chose Spanish
        const nav = (navigator.language || (navigator.languages && navigator.languages[0]) || '').toLowerCase();
        if (nav.startsWith('es')) navigate(esUrl);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const setLang = useCallback((next) => {
        if (next === pathLang) return;
        const basePath = location.pathname.replace(/^\/(?:es|fr|de)(?=\/|$)/, '') || '/';
        navigate((next === 'es' ? '/es' : '') + basePath + location.search + location.hash);
        try { localStorage.setItem(STORAGE_KEY, next); } catch { /* ignore */ }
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
                aria-label={`Change language (current: ${lang.toUpperCase()})`}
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
