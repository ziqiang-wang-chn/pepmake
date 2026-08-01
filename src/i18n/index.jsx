import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import en from './en.js';
import es from './es.js';

const DICTIONARIES = { en, es };
const STORAGE_KEY = 'pepmake_lang';

const LanguageContext = createContext({ lang: 'en', setLang: () => {}, t: (k) => k });

export function LanguageProvider({ children }) {
    const [lang, setLang] = useState(() => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            return saved === 'es' || saved === 'en' ? saved : 'en';
        } catch {
            return 'en';
        }
    });

    useEffect(() => {
        try { localStorage.setItem(STORAGE_KEY, lang); } catch { /* ignore */ }
        document.documentElement.setAttribute('lang', lang);
    }, [lang]);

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
    return (
        <div style={{ display: 'inline-flex', gap: '4px', alignItems: 'center', ...(style || {}) }}>
            {['en', 'es'].map(code => (
                <button
                    key={code}
                    type="button"
                    onClick={() => setLang(code)}
                    aria-label={code === 'en' ? 'English' : 'Español'}
                    style={{
                        cursor: 'pointer',
                        border: lang === code ? '1px solid var(--accent-color)' : '1px solid var(--border-color)',
                        background: lang === code ? 'rgba(13,148,136,0.12)' : 'transparent',
                        color: lang === code ? 'var(--accent-color)' : 'var(--text-secondary)',
                        fontWeight: lang === code ? 700 : 500,
                        fontSize: '0.72rem',
                        padding: '3px 8px',
                        borderRadius: '6px',
                    }}
                >
                    {code.toUpperCase()}
                </button>
            ))}
        </div>
    );
}
