import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import GithubSlugger from 'github-slugger';

const parser = unified().use(remarkParse).use(remarkGfm);

export function articleMarkdownStructure(markdown) {
    const root = parser.parse(markdown);
    const links = [];
    const images = [];
    const blocks = [];
    const headingIds = [];
    const slugger = new GithubSlugger();
    const text = node => node.value ?? node.children?.map(text).join('') ?? '';
    function visit(node) {
        if (node.type === 'heading') headingIds.push(slugger.slug(text(node)));
        if (node.type === 'image') images.push(node.url);
        if (node.type === 'imageReference') {
            const definition = definitions.get(node.identifier);
            if (definition) images.push(definition.url);
        }
        if (node.type === 'link' || node.type === 'definition') links.push(node.url);
        if (['heading', 'list', 'listItem', 'table', 'tableRow', 'tableCell', 'blockquote', 'code'].includes(node.type)) {
            blocks.push([node.type, node.depth, node.ordered, node.start, node.checked, node.lang, node.type === 'code' ? node.value : undefined]);
        }
        for (const child of node.children || []) visit(child);
    }
    const definitions = new Map(root.children.filter(node => node.type === 'definition').map(node => [node.identifier, node]));
    visit(root);
    return { links, images, blocks, headingIds };
}
