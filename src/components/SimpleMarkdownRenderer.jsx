import React from 'react';
import { articleImageUrl } from '../data/articleImages';

// --- LIGHTWEIGHT MARKDOWN RENDERER ---
export default function SimpleMarkdownRenderer({ content }) {
    if (!content) return null;

    const lines = content.split('\n');
    const elements = [];
    let inCodeBlock = false;
    let codeBuffer = [];
    let codeLanguage = '';
    let inTable = false;
    let tableRows = [];

    const parseInline = (text) => text.split(/(!?\[[^\]]*\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*]+\*|\x60[^\x60]+\x60|\$[^$]+\$)/g)
        .map((part, index) => {
            if (index % 2 === 0) return part;
            const link = part.match(/^(!?)\[([^\]]*)\]\(([^)]+)\)$/);
            if (link) {
                const [, image, label, rawUrl] = link;
                const url = rawUrl.trim();
                if (!/^(https?:\/\/|\/(?![\/\\])|#|\.{1,2}\/)/i.test(url) || /[\\\u0000-\u0020]/.test(url)) return label;
                return image
                    ? <img key={index} src={articleImageUrl(url)} alt={label} loading="lazy" />
                    : <a key={index} href={url} className="markdown-link" target="_blank" rel="noopener">{label}</a>;
            }
            if (part.startsWith('**')) return <strong key={index}>{part.slice(2, -2)}</strong>;
            if (part.startsWith('*')) return <em key={index}>{part.slice(1, -1)}</em>;
            if (part.charCodeAt(0) === 96) return <code key={index} className="inline-code">{part.slice(1, -1)}</code>;
            return <span key={index} className="inline-math">{part.slice(1, -1)}</span>;
        });

    const flushTable = (key) => {
        if (tableRows.length === 0) return null;
        const headerRow = tableRows[0];
        const bodyRows = tableRows.slice(2);

        const parseCells = (rowStr) => {
            return rowStr.split('|').slice(1, -1).map(c => c.trim());
        };

        const headers = parseCells(headerRow);

        const tableNode = (
            <div key={key} className="markdown-table-wrapper" style={{ overflowX: 'auto', margin: '24px 0' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                    <thead>
                        <tr style={{ background: 'var(--bg-tertiary)', borderBottom: '1px solid var(--border-light)' }}>
                            {headers.map((h, i) => (
                                <th key={i} style={{ padding: '12px 16px', textAlign: 'left', color: 'var(--text-primary)', fontWeight: 700 }}>
                                    {parseInline(h)}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {bodyRows.map((r, ri) => {
                            const cells = parseCells(r);
                            return (
                                <tr key={ri} style={{ borderBottom: '1px solid var(--border-light)' }}>
                                    {cells.map((c, ci) => (
                                        <td key={ci} style={{ padding: '10px 16px' }}>
                                            {parseInline(c)}
                                        </td>
                                    ))}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        );

        tableRows = [];
        inTable = false;
        return tableNode;
    };

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        if (line.trim().startsWith('```')) {
            if (inCodeBlock) {
                elements.push(
                    <div key={`code-${i}`} style={{ background: 'var(--text-primary)', color: 'var(--bg-primary)', padding: '18px 20px', borderRadius: '8px', margin: '20px 0', overflowX: 'auto', fontFamily: 'monospace', fontSize: '0.88rem', border: '1px solid rgba(255,255,255,0.14)' }}>
                        {codeLanguage && <div style={{ fontSize: '0.75rem', color: 'var(--text-light)', fontWeight: 700, marginBottom: '8px', textTransform: 'uppercase' }}>{codeLanguage}</div>}
                        <pre style={{ margin: 0 }}><code>{codeBuffer.join('\n')}</code></pre>
                    </div>
                );
                codeBuffer = [];
                inCodeBlock = false;
            } else {
                inCodeBlock = true;
                codeLanguage = line.trim().replace('```', '');
            }
            continue;
        }

        if (inCodeBlock) {
            codeBuffer.push(line);
            continue;
        }

        if (line.trim().startsWith('|')) {
            inTable = true;
            tableRows.push(line.trim());
            if (i === lines.length - 1 || !lines[i + 1].trim().startsWith('|')) {
                const tableEl = flushTable(`table-${i}`);
                if (tableEl) elements.push(tableEl);
            }
            continue;
        } else if (inTable) {
            const tableEl = flushTable(`table-${i}`);
            if (tableEl) elements.push(tableEl);
        }

        const trimmed = line.trim();

        if (trimmed === '---' || trimmed === '***') {
            elements.push(<hr key={`hr-${i}`} style={{ border: 'none', borderTop: '1px solid var(--border-light)', margin: '30px 0' }} />);
            continue;
        }

        if (trimmed.startsWith('# ')) {
            elements.push(<h2 key={`h2-${i}`} style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-heading)', fontSize: '1.7rem', marginTop: '32px', marginBottom: '14px', lineHeight: 1.25 }}>{parseInline(trimmed.substring(2))}</h2>);
            continue;
        }
        if (trimmed.startsWith('## ')) {
            elements.push(<h2 key={`h2-${i}`} style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-heading)', fontSize: '1.45rem', marginTop: '30px', marginBottom: '14px', borderBottom: '1px solid var(--border-light)', paddingBottom: '8px' }}>{parseInline(trimmed.substring(3))}</h2>);
            continue;
        }
        if (trimmed.startsWith('### ')) {
            elements.push(<h3 key={`h3-${i}`} style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-heading)', fontSize: '1.15rem', marginTop: '24px', marginBottom: '10px' }}>{parseInline(trimmed.substring(4))}</h3>);
            continue;
        }

        if (trimmed.startsWith('> ')) {
            const quoteContent = trimmed.substring(2);
            let alertStyle = { background: 'var(--bg-tertiary)', borderLeft: '4px solid var(--border-color)', padding: '14px 18px', margin: '20px 0', borderRadius: '0 8px 8px 0', color: 'var(--text-secondary)' };
            
            if (quoteContent.includes('[!IMPORTANT]')) {
                alertStyle = { background: 'var(--bg-tertiary)', borderLeft: '4px solid var(--text-primary)', padding: '14px 18px', margin: '20px 0', borderRadius: '0 8px 8px 0', color: 'var(--text-primary)' };
            } else if (quoteContent.includes('[!TIP]')) {
                alertStyle = { background: 'var(--bg-tertiary)', borderLeft: '4px solid var(--border-color)', padding: '14px 18px', margin: '20px 0', borderRadius: '0 8px 8px 0', color: 'var(--text-primary)' };
            } else if (quoteContent.includes('[!NOTE]')) {
                alertStyle = { background: 'var(--bg-tertiary)', borderLeft: '4px solid var(--border-color)', padding: '14px 18px', margin: '20px 0', borderRadius: '0 8px 8px 0', color: 'var(--text-primary)' };
            }

            elements.push(
                <blockquote key={`bq-${i}`} style={alertStyle}>
                    {parseInline(quoteContent.replace(/\[!(IMPORTANT|TIP|NOTE|WARNING)\]/g, ''))}
                </blockquote>
            );
            continue;
        }

        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
            elements.push(
                <li key={`li-${i}`} style={{ margin: '6px 0 6px 20px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                    {parseInline(trimmed.substring(2))}
                </li>
            );
            continue;
        }

        if (/^\d+\.\s/.test(trimmed)) {
            const contentStr = trimmed.replace(/^\d+\.\s/, '');
            elements.push(
                <li key={`nli-${i}`} style={{ margin: '6px 0 6px 20px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                    {parseInline(contentStr)}
                </li>
            );
            continue;
        }

        if (trimmed === '') {
            continue;
        }

        elements.push(
            <p key={`p-${i}`} style={{ color: 'var(--text-secondary)', lineHeight: 1.75, margin: '14px 0', fontSize: '1rem' }}>
                {parseInline(trimmed)}
            </p>
        );
    }

    return <div>{elements}</div>;
}

