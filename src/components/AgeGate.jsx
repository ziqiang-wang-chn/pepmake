import React, { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n';

const AGE_KEY = 'pepmake_age_verified';

/**
 * First-visit age + research-use gate.
 * Blocks entry until the visitor confirms they are 21 or older and that they
 * understand the site is strictly for scientific research use.
 */
export default function AgeGate() {
    const { t } = useI18n();
    // Read the flag synchronously on first render so the gate appears immediately
    // (no content flash before the overlay).
    const [status, setStatus] = useState(() => {
        try { return localStorage.getItem(AGE_KEY) ? 'dismissed' : 'show'; }
        catch { return 'show'; }
    });
    const [under21, setUnder21] = useState(false);
    const dialogRef = useRef(null);

    // Keyboard containment: a modal gate must own focus. Move focus into the
    // first action, keep Tab cycling inside the panel, and lock page scroll so
    // keyboard and screen-reader users cannot wander into the covered page.
    useEffect(() => {
        if (status !== 'show') return;
        const node = dialogRef.current;
        if (!node) return;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const focusables = () => Array.from(node.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'))
            .filter((el) => !el.disabled && el.getClientRects().length > 0);
        // The overlay mounts before the prerender guard clears, so the first paint
        // can still report zero client rects for the buttons and silently swallow
        // focus(). Retry across a few frames instead of giving up on frame one.
        let focusTimer = 0;
        let attempts = 0;
        const grabFocus = () => {
            const target = focusables()[0];
            if (target) {
                target.focus();
                if (document.activeElement === target) return;
            }
            if (attempts++ < 6) focusTimer = window.setTimeout(grabFocus, 50);
        };
        grabFocus();
        const onKeyDown = (event) => {
            if (event.key !== 'Tab') return;
            const list = focusables();
            if (!list.length) return;
            const first = list[0];
            const last = list[list.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        };
        node.addEventListener('keydown', onKeyDown);
        return () => {
            window.clearTimeout(focusTimer);
            node.removeEventListener('keydown', onKeyDown);
            document.body.style.overflow = prevOverflow;
        };
    }, [status]);

    // Prerendered snapshots ship with a guard attribute that hides #root until the
    // age-gate decision renders. Clear it once we mount so verified users see the
    // page immediately (unverified users are covered by this overlay anyway).
    useEffect(() => {
        document.documentElement.removeAttribute('data-age-gate');
    }, []);

    if (status === 'dismissed') return null;

    const confirm = () => {
        try { localStorage.setItem(AGE_KEY, '1'); } catch {}
        setStatus('dismissed');
    };

    const block = () => {
        setUnder21(true);
    };

    return (
        <div style={{
            position: 'fixed', inset: 0, zIndex: 100000,
            backgroundColor: 'rgba(8, 12, 20, 0.78)', backdropFilter: 'blur(6px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px',
        }}>
            <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="agegate-title" style={{
                background: 'var(--bg-primary)', border: '1px solid var(--border-light)',
                borderRadius: 'var(--border-radius-lg)', maxWidth: '420px', width: '100%',
                maxHeight: 'min(92vh, 640px)', overflowY: 'auto',
                padding: '26px 24px 20px', boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
                textAlign: 'center', color: 'var(--text-primary)',
            }}>
                <div style={{ fontSize: '2.2rem', marginBottom: '6px' }}>🔬</div>
                <h2 id="agegate-title" style={{ fontSize: 'clamp(1.15rem, 4.4vw, 1.35rem)', fontWeight: 800, margin: '0 0 10px 0', color: 'var(--text-primary)' }}>
                    {t('agegate.ageTitle')}
                </h2>
                <p style={{ fontSize: '0.88rem', lineHeight: 1.6, color: 'var(--text-secondary)', margin: '0 0 16px 0' }}
                   dangerouslySetInnerHTML={{ __html: t('agegate.ageBody') }} />
                <div style={{ padding: '14px 16px', backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border-light)', borderRadius: 'var(--border-radius-md)', fontSize: '0.8rem', lineHeight: 1.55, color: 'var(--text-secondary)', textAlign: 'left', marginBottom: '18px' }}
                     dangerouslySetInnerHTML={{ __html: t('agegate.researchBody') }} />

                {under21 ? (
                    <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.35)', borderRadius: 'var(--border-radius-md)', padding: '16px 18px', marginBottom: '4px' }}>
                        <div style={{ fontSize: '1.4rem', marginBottom: '6px' }}>🚫</div>
                        <p style={{ fontSize: '0.9rem', fontWeight: 700, color: '#ef4444', margin: '0 0 6px 0' }}>{t('agegate.blockedTitle')}</p>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.6, margin: '0 0 12px 0' }}>{t('agegate.blockedBody')}</p>
                        <button
                            type="button"
                            onClick={() => { window.location.replace('about:blank'); }}
                            style={{ minHeight: '44px', padding: '10px 18px', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer', background: 'none', border: '1px solid var(--border-light)', borderRadius: 'var(--border-radius-sm)', color: 'var(--text-secondary)' }}
                        >
                            Leave this site
                        </button>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <button
                            type="button"
                            onClick={confirm}
                            className="btn btn-primary"
                            style={{ width: '100%', padding: '14px', fontSize: '0.95rem', fontWeight: 700, cursor: 'pointer' }}
                        >
                            {t('agegate.enter21')}
                        </button>
                        <button
                            type="button"
                            onClick={block}
                            style={{ width: '100%', minHeight: '44px', padding: '11px', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer', background: 'none', border: '1px solid var(--border-light)', borderRadius: 'var(--border-radius-sm)', color: 'var(--text-secondary)' }}
                        >
                            {t('agegate.under21')}
                        </button>
                    </div>
                )}
                <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', margin: '18px 0 0 0', lineHeight: 1.5 }}
                   dangerouslySetInnerHTML={{ __html: t('agegate.terms') }} />
            </div>
        </div>
    );
}
