import React from 'react';

const flags = {
    CO: (
        <svg viewBox="0 0 60 40" aria-hidden="true">
            <path fill="#FCD116" d="M0 0h60v20H0z" />
            <path fill="#003893" d="M0 20h60v10H0z" />
            <path fill="#CE1126" d="M0 30h60v10H0z" />
        </svg>
    ),
    AR: (
        <svg viewBox="0 0 60 40" aria-hidden="true">
            <path fill="#74ACDF" d="M0 0h60v40H0z" />
            <path fill="#fff" d="M0 13.33h60v13.34H0z" />
            <path fill="#F6B40E" d="m30 15 1 3 3-1-1 3 2 2-3 1-2 2-1-3-3 1 1-3-2-2 3-1z" />
        </svg>
    ),
    EC: (
        <svg viewBox="0 0 60 40" aria-hidden="true">
            <path fill="#FFDD00" d="M0 0h60v20H0z" />
            <path fill="#034EA2" d="M0 20h60v10H0z" />
            <path fill="#ED1C24" d="M0 30h60v10H0z" />
            <path fill="#6D4C32" d="m23 17 7 1 7-1-2 4-5 1-5-1z" />
            <ellipse cx="30" cy="23" rx="4" ry="5" fill="#9D721C" />
            <ellipse cx="30" cy="23" rx="2.5" ry="3.5" fill="#76C2E5" />
        </svg>
    ),
    BR: (
        <svg viewBox="0 0 70 50" aria-hidden="true">
            <path fill="#009739" d="M0 0h70v50H0z" />
            <path fill="#FEDD00" d="m35 6 28 19-28 19L7 25z" />
            <circle fill="#012169" cx="35" cy="25" r="12" />
            <path fill="#fff" d="M23 22a29 29 0 0 1 23 8l-1.6 2.4A27 27 0 0 0 23 25z" />
        </svg>
    ),
    PY: (
        <svg viewBox="0 0 640 480" width="100%" height="100%">
            <path fill="#d52b1e" d="M0 0h640v160H0z"/>
            <path fill="#ffffff" d="M0 160h640v160H0z"/>
            <path fill="#0038a8" d="M0 320h640v160H0z"/>
            <circle cx="320" cy="240" r="30" fill="none" stroke="#0038a8" strokeWidth="6"/>
            <path fill="#ffce00" d="M320 222l4 10h10l-8 6 3 10-9-6-9 6 3-10-8-6h10z"/>
        </svg>
    ),
    US: (
        <svg viewBox="0 0 640 480" width="100%" height="100%">
            <path fill="#bd3d44" d="M0 0h640v480H0z"/>
            <path stroke="#ffffff" strokeWidth="37" d="M0 55.4h640M0 129.2h640M0 203h640M0 276.9h640M0 350.8h640M0 424.6h640"/>
            <path fill="#192f5d" d="M0 0h256v258.5H0z"/>
            <g fill="#ffffff">
                <circle cx="25" cy="25" r="7"/><circle cx="75" cy="25" r="7"/><circle cx="125" cy="25" r="7"/><circle cx="175" cy="25" r="7"/><circle cx="225" cy="25" r="7"/>
                <circle cx="50" cy="50" r="7"/><circle cx="100" cy="50" r="7"/><circle cx="150" cy="50" r="7"/><circle cx="200" cy="50" r="7"/>
                <circle cx="25" cy="75" r="7"/><circle cx="75" cy="75" r="7"/><circle cx="125" cy="75" r="7"/><circle cx="175" cy="75" r="7"/><circle cx="225" cy="75" r="7"/>
                <circle cx="50" cy="100" r="7"/><circle cx="100" cy="100" r="7"/><circle cx="150" cy="100" r="7"/><circle cx="200" cy="100" r="7"/>
                <circle cx="25" cy="125" r="7"/><circle cx="75" cy="125" r="7"/><circle cx="125" cy="125" r="7"/><circle cx="175" cy="125" r="7"/><circle cx="225" cy="125" r="7"/>
                <circle cx="50" cy="150" r="7"/><circle cx="100" cy="150" r="7"/><circle cx="150" cy="150" r="7"/><circle cx="200" cy="150" r="7"/>
                <circle cx="25" cy="175" r="7"/><circle cx="75" cy="175" r="7"/><circle cx="125" cy="175" r="7"/><circle cx="175" cy="175" r="7"/><circle cx="225" cy="175" r="7"/>
                <circle cx="50" cy="200" r="7"/><circle cx="100" cy="200" r="7"/><circle cx="150" cy="200" r="7"/><circle cx="200" cy="200" r="7"/>
                <circle cx="25" cy="225" r="7"/><circle cx="75" cy="225" r="7"/><circle cx="125" cy="225" r="7"/><circle cx="175" cy="225" r="7"/><circle cx="225" cy="225" r="7"/>
            </g>
        </svg>
    ),
    GB: (
        <svg viewBox="0 0 640 480" width="100%" height="100%">
            <path fill="#012169" d="M0 0h640v480H0z"/>
            <path stroke="#ffffff" strokeWidth="60" d="m0 0 640 480M640 0 0 480"/>
            <path stroke="#c8102e" strokeWidth="40" d="m0 0 640 480M640 0 0 480"/>
            <path stroke="#ffffff" strokeWidth="100" d="M320 0v480M0 240h640"/>
            <path stroke="#c8102e" strokeWidth="60" d="M320 0v480M0 240h640"/>
        </svg>
    ),
    JP: (
        <svg viewBox="0 0 640 480" width="100%" height="100%">
            <path fill="#ffffff" d="M0 0h640v480H0z"/>
            <circle cx="320" cy="240" r="144" fill="#bc002d"/>
        </svg>
    ),
    DE: (
        <svg viewBox="0 0 640 480" width="100%" height="100%">
            <path fill="#000000" d="M0 0h640v160H0z"/>
            <path fill="#dd0000" d="M0 160h640v160H0z"/>
            <path fill="#ffce00" d="M0 320h640v160H0z"/>
        </svg>
    ),
    IT: (
        <svg viewBox="0 0 640 480" width="100%" height="100%">
            <path fill="#009246" d="M0 0h213.3v480H0z"/>
            <path fill="#ffffff" d="M213.3 0h213.4v480H213.3z"/>
            <path fill="#ce2b37" d="M426.7 0H640v480H426.7z"/>
        </svg>
    ),
    SG: (
        <svg viewBox="0 0 640 480" width="100%" height="100%">
            <path fill="#ed2939" d="M0 0h640v240H0z"/>
            <path fill="#ffffff" d="M0 240h640v240H0z"/>
            <path fill="#ffffff" d="M120 70a60 60 0 1 0 0 100 70 70 0 1 1 0-100z"/>
            <g fill="#ffffff">
                <path d="M170 85l3 7h7l-6 5 2 7-6-4-6 4 2-7-6-5h7zM145 105l3 7h7l-6 5 2 7-6-4-6 4 2-7-6-5h7zM195 105l3 7h7l-6 5 2 7-6-4-6 4 2-7-6-5h7zM155 135l3 7h7l-6 5 2 7-6-4-6 4 2-7-6-5h7zM185 135l3 7h7l-6 5 2 7-6-4-6 4 2-7-6-5h7z"/>
            </g>
        </svg>
    ),
    AE: (
        <svg viewBox="0 0 640 480" width="100%" height="100%">
            <path fill="#00732f" d="M0 0h640v160H0z"/>
            <path fill="#ffffff" d="M0 160h640v160H0z"/>
            <path fill="#000000" d="M0 320h640v160H0z"/>
            <path fill="#ff0000" d="M0 0h160v480H0z"/>
        </svg>
    )
};

export default function CountryFlagSVG({ code, width = 22, height = 15, style = {} }) {
    const flagSvg = flags[code?.toUpperCase()] || flags['US'];
    return (
        <span 
            className="country-flag-svg-wrapper"
            style={{ 
                display: 'inline-flex', 
                alignItems: 'center',
                justifyContent: 'center',
                width: typeof width === 'number' ? `${width}px` : width, 
                height: typeof height === 'number' ? `${height}px` : height,
                borderRadius: '3px',
                overflow: 'hidden',
                boxShadow: '0 1px 3px rgba(15, 23, 42, 0.25)',
                verticalAlign: 'middle',
                flexShrink: 0,
                lineHeight: 0,
                border: '1px solid rgba(255, 255, 255, 0.3)',
                ...style 
            }}
        >
            {flagSvg}
        </span>
    );
}
