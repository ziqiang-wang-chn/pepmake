export function isRenderedHtml(html) {
    if (typeof html !== 'string') return false;
    const document = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, '');
    return /<title\b[^>]*>\s*[^<\s][^<]*<\/title>/i.test(document)
        && /<h1\b[^>]*>[\s\S]*?<\/h1>/i.test(document)
        && !/<[^>]+\bclass=["'][^"']*\bboot-shell\b[^"']*["']/i.test(document);
}
