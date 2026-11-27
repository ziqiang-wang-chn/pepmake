import { zipSync, strToU8 } from 'fflate';

export function downloadArticleVersions(versions) {
    const files = Object.fromEntries(versions.map(({ slug, locale, content }) =>
        [slug + '/' + locale + '.md', strToU8(content)]));
    downloadArchive(new Blob([zipSync(files)], { type: 'application/zip' }), 'article-versions.zip');
}

function downloadArchive(blob, name) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
