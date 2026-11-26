import React, { useState } from 'react';
import { useI18n } from '../i18n';

const btnStyle = {
    display: 'inline-flex', alignItems: 'center', gap: '6px',
    padding: '9px 16px', fontSize: '0.85rem', fontWeight: 600, minHeight: '44px', boxSizing: 'border-box',
    border: '1px solid var(--border-light)', borderRadius: 'var(--border-radius-sm)',
    backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)', cursor: 'pointer',
    textDecoration: 'none',
};

export default function ShareLink({ url = typeof window === 'undefined' ? '' : window.location.href }) {
    const { t } = useI18n();
    const [copied, setCopied] = useState(false);
    const wa = `https://wa.me/?text=${encodeURIComponent(url)}`;

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {}
    };

    return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', flexWrap: 'wrap', marginTop: '4px' }}>
            <a href={wa} target="_blank" rel="noopener noreferrer" style={btnStyle}>💬 {t('share.whatsapp')}</a>
            <button type="button" onClick={copy} style={btnStyle}>
                {copied ? `✓ ${t('share.copied')}` : `🔗 ${t('share.copy')}`}
            </button>
        </div>
    );
}
