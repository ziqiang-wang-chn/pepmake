import React, { createContext, useContext, useCallback } from 'react';
import { DEFAULT_LOCALE } from '../config/locales';
import en from './en.js';

const DICTIONARIES = { en };

const LanguageContext = createContext({
    lang: DEFAULT_LOCALE,
    htmlLang: 'en',
    setLang: () => {},
    t: key => key,
});

const warnedKeys = new Set();

/**
 * English-only storefront. The provider and `t()` stay in place so existing
 * page code keeps working; there is no language state to switch and no
 * translated dictionary to fall back from.
 */
export function LanguageProvider({ children }) {
    const lang = DEFAULT_LOCALE;

    const setLang = useCallback(() => {}, []);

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
        <LanguageContext.Provider value={{ lang, htmlLang: 'en', setLang, t }}>
            {children}
        </LanguageContext.Provider>
    );
}

export function useI18n() {
    return useContext(LanguageContext);
}

/** Locale-aware number formatting (prices stay USD; grouping follows English). */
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
