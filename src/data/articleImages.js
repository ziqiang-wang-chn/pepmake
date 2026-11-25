export const DEFAULT_ARTICLE_COVER = '/r2/research/what-are-peptides.webp';

const legacyCovers = {
    'photo-1532187863486-abf9dbad1b69': DEFAULT_ARTICLE_COVER,
    'photo-1579154204601-01588f351e67': '/r2/research/bpc-157-vs-tb-500.webp',
    'photo-1507668077129-56e32842fceb': '/r2/research/peptide-coa-guide.webp',
};

export function articleImageUrl(value) {
    if (!value) return value;
    const path = value.replace(/^https?:\/\/(?:www\.)?pepmake\.com(?=\/)/i, '');
    if (/^\/(research|images|chejian)\//.test(path)) return '/r2' + path;
    const legacy = /^https:\/\/images\.unsplash\.com\/([^/?#]+)(?:[?#]|$)/i.exec(value);
    return (legacy && legacyCovers[legacy[1]]) || path;
}

export function isArticleR2Image(value) {
    return /^\/r2\/(?!payment-proofs\/|custom-specs\/)(?:[\w-]+\/)*[\w.-]+\.(?:webp|png|jpe?g|svg|gif)(?:\?[\w=&%.-]+)?$/i.test(value);
}

export function hasNonR2ArticleImages(content) {
    return [...content.matchAll(/!\[[^\]\n]*\]\(([^)\n]+)\)/g)]
        .some(([, url]) => !isArticleR2Image(articleImageUrl(url.trim())));
}
