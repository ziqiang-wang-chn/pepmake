// Google Ads / gtag loader — loaded ONLY after marketing consent.
//
// index.html used to load googletagmanager + a doubleclick conversion ping on
// every page view, before any consent decision, which is a GDPR/CCPA problem
// and costs two blocking third-party requests on first paint. Keep the tag id
// here and inject the script when (a) a stored consent says marketing = true or
// (b) the visitor clicks "Accept all".

const GOOGLE_TAG_ID = 'AW-18536782363';
const CONSENT_KEY = 'pepmake_cookie_consent';

export function readConsent() {
    try {
        const raw = localStorage.getItem(CONSENT_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

export function marketingAllowed() {
    const consent = readConsent();
    return Boolean(consent && consent.marketing);
}

export function loadGoogleTag() {
    if (typeof window === 'undefined' || window.__pepmakeGtagLoaded) return;
    window.__pepmakeGtagLoaded = true;

    window.dataLayer = window.dataLayer || [];
    // gtag.js expects the arguments object, not a spread array.
    window.gtag = window.gtag || function gtag() { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GOOGLE_TAG_ID);

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${GOOGLE_TAG_ID}`;
    script.crossOrigin = 'anonymous';
    document.head.appendChild(script);
}
