import React, { useState, useEffect } from 'react';
import { useI18n } from '../i18n';
import { Link } from 'react-router-dom';
import { localePath } from '../config/locales';
import { loadGoogleTag, readConsent } from '../lib/analytics';

/**
 * GDPR / CCPA consent bar.
 *
 * Layout: one slim full-width bar pinned to the bottom (never a floating card
 * that covers the hero or the mobile CTA), expanding to a compact preference
 * panel only when the visitor asks for it. Preference is stored for 365 days;
 * the Google Ads tag is only injected once marketing consent is granted.
 */
export default function CookieConsent({ suspended = false }) {
    const { t, lang } = useI18n();
    const [visible, setVisible] = useState(false);
    const [preferences, setPreferences] = useState({ necessary: true, analytics: false, marketing: false });
    const [showDetails, setShowDetails] = useState(false);

    const askAgain = () => {
        const timer = setTimeout(() => setVisible(true), 900);
        return () => clearTimeout(timer);
    };

    useEffect(() => {
        const consent = readConsent();
        if (!consent) return askAgain();

        // Older than 365 days → ask again
        if (consent.timestamp && Date.now() - consent.timestamp > 365 * 24 * 60 * 60 * 1000) {
            localStorage.removeItem('pepmake_cookie_consent');
            return askAgain();
        }

        // Returning visitor with marketing consent: this is the only place the
        // tag is loaded when the bar is not shown again.
        if (consent.marketing) loadGoogleTag();
        return undefined;
    }, []);

    const saveConsent = (prefs) => {
        localStorage.setItem('pepmake_cookie_consent', JSON.stringify({
            ...prefs,
            timestamp: Date.now(),
            version: 1,
        }));
    };

    const handleAcceptAll = () => {
        saveConsent({ necessary: true, analytics: true, marketing: true });
        setVisible(false);
        loadGoogleTag();
    };

    const handleAcceptNecessary = () => {
        saveConsent({ necessary: true, analytics: false, marketing: false });
        setVisible(false);
    };

    const handleSavePreferences = () => {
        saveConsent(preferences);
        setVisible(false);
        if (preferences.marketing) loadGoogleTag();
    };

    if (!visible || suspended) return null;

    return (
        <div
            className={`cookie-bar${showDetails ? ' cookie-bar-expanded' : ''}`}
            role="dialog"
            aria-modal="false"
            aria-label="Cookie consent"
        >
            <div className="cookie-bar-main">
                <p className="cookie-bar-text">
                    {t('cookie.text')}{' '}
                    <Link to={localePath(lang, '/privacy')}>{t('cookie.privacy')}</Link>
                </p>
                <div className="cookie-bar-actions">
                    <button
                        type="button"
                        className="cookie-bar-toggle"
                        onClick={() => setShowDetails(v => !v)}
                        aria-expanded={showDetails}
                    >
                        {showDetails ? t('cookie.hideDetails') : t('cookie.preferences')}
                    </button>
                    <button type="button" className="cookie-bar-secondary" onClick={handleAcceptNecessary}>
                        {t('cookie.necessaryOnly')}
                    </button>
                    {showDetails ? (
                        <button type="button" className="cookie-bar-primary" onClick={handleSavePreferences}>
                            {t('cookie.savePreferences')}
                        </button>
                    ) : (
                        <button type="button" className="cookie-bar-primary" onClick={handleAcceptAll}>
                            {t('cookie.accept')}
                        </button>
                    )}
                </div>
            </div>

            {showDetails && (
                <div className="cookie-bar-prefs">
                    <label className="cookie-bar-pref cookie-bar-pref-locked">
                        <input type="checkbox" checked disabled />
                        <span>
                            <strong>{t('cookie.necessaryTitle')}</strong>
                            <em>{t('cookie.necessaryBody')}</em>
                        </span>
                    </label>
                    <label className="cookie-bar-pref">
                        <input
                            type="checkbox"
                            checked={preferences.analytics}
                            onChange={(e) => setPreferences(p => ({ ...p, analytics: e.target.checked }))}
                        />
                        <span>
                            <strong>{t('cookie.analyticsTitle')}</strong>
                            <em>{t('cookie.analyticsBody')}</em>
                        </span>
                    </label>
                    <label className="cookie-bar-pref">
                        <input
                            type="checkbox"
                            checked={preferences.marketing}
                            onChange={(e) => setPreferences(p => ({ ...p, marketing: e.target.checked }))}
                        />
                        <span>
                            <strong>{t('cookie.marketingTitle')}</strong>
                            <em>{t('cookie.marketingBody')}</em>
                        </span>
                    </label>
                </div>
            )}
        </div>
    );
}



