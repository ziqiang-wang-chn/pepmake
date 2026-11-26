import React from 'react';
import Markdown, { defaultUrlTransform } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import GithubSlugger from 'github-slugger';
import { articleImageUrl, isArticleR2Image } from '../data/articleImages.js';

function headingIds(ids) {
    return tree => {
        const slugger = new GithubSlugger();
        const text = node => node.value ?? node.children?.map(text).join('') ?? '';
        let index = 0;
        function visit(node) {
            if (node.type === 'heading') {
                const id = ids?.[index++] ?? slugger.slug(text(node));
                node.data = { ...node.data, hProperties: { id } };
            }
            for (const child of node.children || []) visit(child);
        }
        visit(tree);
    };
}

function urlTransform(value, key) {
    if (key === 'src') {
        const path = articleImageUrl(value);
        return isArticleR2Image(path) ? path : '';
    }
    if (value.startsWith('//') || /[\\\u0000-\u001f]/.test(value)) return '';
    return defaultUrlTransform(value);
}

const components = {
    h1: ({ node, ...props }) => <h2 {...props} />,
    a: ({ node, href, children, ...props }) => {
        if (!href) return <>{children}</>;
        const external = /^https?:\/\//i.test(href);
        const target = external ? { target: '_blank', rel: 'noopener noreferrer' } : {};
        return <a {...props} {...target} className="markdown-link" href={href}>{children}</a>;
    },
    img: ({ node, src, alt, ...props }) => src
        ? <img {...props} src={src} alt={alt || ''} loading="lazy" />
        : <span>{alt}</span>,
    table: ({ node, ...props }) => <div className="markdown-table-wrapper"><table {...props} /></div>,
};

export default function SimpleMarkdownRenderer({ content, sourceHeadingIds }) {
    return <Markdown skipHtml remarkPlugins={[remarkGfm, [headingIds, sourceHeadingIds]]} components={components}
        urlTransform={urlTransform}>{content || ''}</Markdown>;
}
