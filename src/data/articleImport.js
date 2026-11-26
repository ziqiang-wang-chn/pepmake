import { unzipSync, zipSync, strFromU8, strToU8 } from 'fflate';
import { parse } from 'csv-parse/browser/esm/sync';

const templateCsv = 'slug,title,body_file,excerpt,cover_image,cover_alt,seo_title,search_description,seo_keywords\nexample-article,Example article,articles/example-article.md,An example article,,,,,\n';

export function articleImportTemplate() {
    return new Blob([zipSync({
        'articles.csv': strToU8(templateCsv),
        'articles/example-article.md': strToU8('## Introduction\n\nRead [the reference](https://example.com).'),
        'README.txt': strToU8('Provide 1-20 English articles. Save articles.csv and Markdown files in UTF-8. Set body_file to a Markdown file in articles/. Use existing /r2/ URLs for images. For updates use JSON or the web editor.'),
    })], { type: 'application/zip' });
}

export async function readArticleBatch(file) {
    if (file.size > 2 * 1024 * 1024) throw new Error('批量文件不得超过 2 MB。');
    if (!file.name.toLowerCase().endsWith('.zip')) return JSON.parse(await file.text()).articles;
    let total = 0;
    const files = unzipSync(new Uint8Array(await file.arrayBuffer()), {
        filter(entry) {
            const allowed = entry.name === 'articles.csv' || /^articles\/[\w.-]+\.md$/i.test(entry.name);
            if (allowed) total += entry.originalSize;
            if (total > 2 * 1024 * 1024) throw new Error('批量模板解压后不得超过 2 MB。');
            return allowed;
        },
    });
    if (!files['articles.csv']) throw new Error('ZIP 缺少 articles.csv。');
    const records = parse(strFromU8(files['articles.csv']), { columns: true, bom: true, skip_empty_lines: true });
    return records.map(({ body_file, ...article }, index) => {
        if (!body_file || !Object.hasOwn(files, body_file) || !body_file.startsWith('articles/')) {
            throw new Error('第 ' + (index + 2) + ' 行找不到 Markdown 正文文件。');
        }
        return { ...article, content: strFromU8(files[body_file]) };
    });
}

export function downloadArticleImportTemplate() {
    downloadArchive(articleImportTemplate(), 'article-import-template.zip');
}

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
