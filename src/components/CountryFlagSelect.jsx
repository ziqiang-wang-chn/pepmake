import React, { useEffect, useRef, useState } from 'react';
import CountryFlagSVG from './CountryFlagSVG';

const chevron = (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, opacity: 0.75 }}>
        <path d="m6 9 6 6 6-6" />
    </svg>
);

export default function CountryFlagSelect({
    countries = [],
    codeByCountry = {},
    value = '',
    onChange,
    placeholder = '',
    disabled = false,
    style = {},
}) {
    const [open, setOpen] = useState(false);
    const [highlight, setHighlight] = useState(-1);
    const rootRef = useRef(null);
    const listRef = useRef(null);

    // Close on outside pointer/touch or Escape
    useEffect(() => {
        if (!open) return;
        const onDocPointerDown = (e) => {
            if (rootRef.current && !rootRef.current.contains(e.target)) {
                setOpen(false);
                setHighlight(-1);
            }
        };
        const onDocKeyDown = (e) => {
            if (e.key === 'Escape') {
                setOpen(false);
                setHighlight(-1);
            }
        };
        document.addEventListener('mousedown', onDocPointerDown);
        document.addEventListener('touchstart', onDocPointerDown);
        document.addEventListener('keydown', onDocKeyDown);
        return () => {
            document.removeEventListener('mousedown', onDocPointerDown);
            document.removeEventListener('touchstart', onDocPointerDown);
            document.removeEventListener('keydown', onDocKeyDown);
        };
    }, [open]);

    // Keep the highlighted option visible inside the scrollable list
    useEffect(() => {
        if (!open || highlight < 0 || !listRef.current) return;
        const el = listRef.current.children[highlight];
        const container = listRef.current;
        if (el) {
            if (el.offsetTop < container.scrollTop) {
                container.scrollTop = el.offsetTop;
            } else if (el.offsetTop + el.offsetHeight > container.scrollTop + container.clientHeight) {
                container.scrollTop = el.offsetTop + el.offsetHeight - container.clientHeight;
            }
        }
    }, [open, highlight, countries]);

    const select = (c) => {
        onChange(c);
        setOpen(false);
        setHighlight(-1);
    };

    const moveHighlight = (step) => {
        if (!countries.length) return;
        setHighlight((prev) => {
            if (prev < 0) return step > 0 ? 0 : countries.length - 1;
            return (prev + step + countries.length) % countries.length;
        });
    };

    const handleButtonKeyDown = (e) => {
        if (disabled) return;
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            if (!open) {
                setOpen(true);
                setHighlight(e.key === 'ArrowDown' ? 0 : countries.length - 1);
            } else {
                moveHighlight(e.key === 'ArrowDown' ? 1 : -1);
            }
        } else if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (open && highlight >= 0 && countries[highlight]) {
                select(countries[highlight]);
            } else {
                setOpen((v) => !v);
            }
        } else if (e.key === 'Tab') {
            setOpen(false);
            setHighlight(-1);
        }
    };

    const selectedCode = codeByCountry[value];

    return (
        <div ref={rootRef} style={{ position: 'relative', ...style }}>
            <button
                type="button"
                role="combobox"
                aria-expanded={open}
                aria-haspopup="listbox"
                aria-label={placeholder}
                disabled={disabled}
                onClick={() => { if (!disabled) setOpen((v) => !v); }}
                onKeyDown={handleButtonKeyDown}
                style={{
                    width: '100%',
                    height: 44,
                    padding: '0 14px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    fontSize: '0.9rem',
                    borderRadius: 'var(--border-radius-sm)',
                    border: open ? '1px solid var(--accent-color)' : '1px solid var(--border-color)',
                    boxShadow: open ? '0 0 0 3px rgba(13,148,136,0.14)' : 'none',
                    backgroundColor: 'var(--bg-primary)',
                    color: 'var(--text-primary)',
                    boxSizing: 'border-box',
                    cursor: disabled ? 'not-allowed' : 'pointer',
                    textAlign: 'left',
                    fontFamily: 'inherit',
                    outline: 'none',
                    transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
                }}
            >
                {value ? (
                    <>
                        <CountryFlagSVG code={selectedCode} width={22} height={15} />
                        <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{value}</span>
                    </>
                ) : (
                    <span style={{ flex: 1, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{placeholder}</span>
                )}
                {chevron}
            </button>

            {open && (
                <ul
                    ref={listRef}
                    role="listbox"
                    aria-label={placeholder}
                    style={{
                        position: 'absolute',
                        top: 'calc(100% + 6px)',
                        left: 0,
                        right: 0,
                        margin: 0,
                        padding: 6,
                        listStyle: 'none',
                        background: 'var(--bg-primary)',
                        border: '1px solid var(--border-color)',
                        borderRadius: 'var(--border-radius-sm)',
                        boxShadow: '0 12px 32px rgba(15, 23, 42, 0.18)',
                        zIndex: 50,
                        maxHeight: 260,
                        overflowY: 'auto',
                    }}
                >
                    {countries.map((c, i) => (
                        <li
                            key={c}
                            role="option"
                            aria-selected={c === value}
                            onClick={() => select(c)}
                            onMouseEnter={() => setHighlight(i)}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 10,
                                padding: '9px 10px',
                                borderRadius: 6,
                                cursor: 'pointer',
                                background: i === highlight ? 'var(--bg-secondary)' : 'transparent',
                                fontWeight: c === value ? 700 : 400,
                                color: 'var(--text-primary)',
                                fontSize: '0.88rem',
                            }}
                        >
                            <CountryFlagSVG code={codeByCountry[c]} width={22} height={15} />
                            <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c}</span>
                            {c === value && <span style={{ color: 'var(--accent-color)', flexShrink: 0 }}>✓</span>}
                        </li>
                    ))}
                    {countries.length === 0 && (
                        <li style={{ padding: '10px', color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center' }}>{placeholder}</li>
                    )}
                </ul>
            )}
        </div>
    );
}
