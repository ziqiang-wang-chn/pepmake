// Structural + numeric validation for machine translations.
// The old checks compared the raw strings, so a German "99,89 %" or a French
// "10 mg" with a non-breaking space failed against the English "99.89%".
// These helpers normalise notation first and only then compare values, and they
// return every problem at once so the repair pass can fix them in one request.

const preservedNumber = /\d+(?:[.,\u00a0\u202f]\d+)*/g;
const unitPattern = '(?:µg|μg|mcg|mg|kg|g|mL|ml|µL|μL|ul|L|mm|cm|nm|mM|µM|μM|nM|°C|°F|%)';
const measurementPattern = new RegExp(`\\d+(?:[.,\\u00a0\\u202f]\\d+)*\\s*${unitPattern}`, 'gu');

/** Canonical numeric value: "99,89" and "99.89" both become 99.89. */
export function canonicalNumber(token) {
    let text = String(token).replace(/[\u00a0\u202f]/g, '').trim();
    const separators = text.match(/[.,]/g) || [];
    if (!separators.length) return Number(text);
    if (separators.length > 1) {
        // 1.234.567 / 1,234,567 are grouped integers; 1.234,56 has a real decimal tail.
        const last = Math.max(text.lastIndexOf('.'), text.lastIndexOf(','));
        const tail = text.slice(last + 1);
        const head = text.slice(0, last).replace(/[.,]/g, '');
        return tail.length === 3 ? Number(head + tail) : Number(head + '.' + tail);
    }
    const separatorIndex = text.search(/[.,]/);
    const head = text.slice(0, separatorIndex);
    const tail = text.slice(separatorIndex + 1);
    // A single separator with exactly three trailing digits reads as a thousands
    // group (1.500 / 1,500); anything else is a decimal point.
    if (tail.length === 3 && head.length > 0 && head.length <= 3) return Number(head + tail);
    return Number(head + '.' + tail);
}

export function numberTokens(text) {
    return (String(text).match(preservedNumber) || []).map(canonicalNumber)
        .filter(value => Number.isFinite(value));
}

function unitTokens(text) {
    return (String(text).match(measurementPattern) || []).map(item => {
        const [number] = item.match(/\d+(?:[.,\u00a0\u202f]\d+)*/) || [''];
        const unit = item.slice(item.indexOf(number) + number.length).replace(/[\s\u00a0\u202f]/g, '')
            .replace('μ', 'u').replace('µ', 'u').toLowerCase();
        return canonicalNumber(number) + '|' + unit;
    });
}

const sameMultiset = (left, right) => {
    if (left.length !== right.length) return false;
    const sortedLeft = [...left].sort((a, b) => a - b);
    const sortedRight = [...right].sort((a, b) => a - b);
    return sortedLeft.every((value, index) => Object.is(value, sortedRight[index]));
};

function faqIssues(sourceFaqInput, targetFaqInput) {
    const sourceFaq = Array.isArray(sourceFaqInput) ? sourceFaqInput : [];
    const targetFaq = Array.isArray(targetFaqInput) ? targetFaqInput : [];
    if (targetFaq.length !== sourceFaq.length) {
        return { issue: 'FAQ 条目数不一致：英文 ' + sourceFaq.length + ' 条，译文 ' + targetFaq.length + ' 条' };
    }
    const expectedKeys = new Set();
    for (const item of sourceFaq) if (item && typeof item === 'object') Object.keys(item).forEach(key => expectedKeys.add(key));
    for (const [index, item] of targetFaq.entries()) {
        if (!item || typeof item !== 'object' || Array.isArray(item)) {
            return { issue: 'FAQ 第 ' + (index + 1) + ' 条不是对象' };
        }
        for (const key of expectedKeys) {
            if (typeof item[key] !== 'string' || !item[key].trim()) {
                return { issue: 'FAQ 第 ' + (index + 1) + ' 条缺少字段 ' + key };
            }
        }
        const extra = Object.keys(item).filter(key => !expectedKeys.has(key));
        if (extra.length) return { issue: 'FAQ 第 ' + (index + 1) + ' 条多出字段 ' + extra.join(', ') };
    }
    return null;
}

export function structuralIssues(source, translated, structureOf) {
    const sourceStructure = structureOf(source.content);
    const translatedStructure = structureOf(translated.content);
    for (const key of ['links', 'images', 'blocks']) {
        if (JSON.stringify(sourceStructure[key]) !== JSON.stringify(translatedStructure[key])) {
            return { key, expected: sourceStructure[key], actual: translatedStructure[key] };
        }
    }
    return null;
}

/**
 * Compare a translation against its English source.
 * Returns { errors, warnings } where errors carry a stable code the UI can show.
 */
export function validateTranslation(source, translated, { structureOf, glossaryViolations }) {
    const errors = [];
    const warnings = [];

    for (const field of ['title', 'excerpt', 'content', 'seo_title', 'search_description']) {
        if (typeof translated?.[field] !== 'string' || !translated[field].trim()) {
            errors.push({ code: 'FIELDS_INVALID', message: '译文字段缺失：' + field, detail: { field } });
        }
    }
    if (errors.length) return { errors, warnings };

    const faq = faqIssues(source.faq_json, translated.faq_json);
    if (faq) errors.push({ code: 'FAQ_SHAPE', message: '译文 FAQ 条目与英文原稿不一致', detail: faq });

    const sourceNumbers = numberTokens(source.content);
    const translatedNumbers = numberTokens(translated.content);
    if (!sameMultiset(sourceNumbers, translatedNumbers)) {
        errors.push({
            code: 'NUMERIC_MISMATCH',
            message: '正文数字与英文原稿不一致',
            detail: {
                missing: sourceNumbers.filter(value => !translatedNumbers.includes(value)),
                extra: translatedNumbers.filter(value => !sourceNumbers.includes(value)),
                expected: sourceNumbers,
                actual: translatedNumbers,
            },
        });
    }

    const sourceUnits = unitTokens(source.content);
    const translatedUnits = unitTokens(translated.content);
    if (!sameMultiset(sourceUnits, translatedUnits)) {
        errors.push({
            code: 'UNIT_MISMATCH',
            message: '正文计量单位与英文原稿不一致',
            detail: {
                missing: sourceUnits.filter(value => !translatedUnits.includes(value)),
                extra: translatedUnits.filter(value => !sourceUnits.includes(value)),
            },
        });
    }

    const structure = structuralIssues(source, translated, structureOf);
    if (structure) {
        errors.push({
            code: 'STRUCTURE_MISMATCH',
            message: '正文链接、图片或 Markdown 结构与英文原稿不一致',
            detail: { section: structure.key },
        });
    }

    if (glossaryViolations) {
        const missing = glossaryViolations(
            [source.title, source.excerpt, source.content, source.seo_title, source.search_description].join('\n'),
            [translated.title, translated.excerpt, translated.content, translated.seo_title, translated.search_description].join('\n'),
        );
        if (missing.length) {
            warnings.push({
                code: 'GLOSSARY_MISSING',
                message: '译文未保留专业缩写：' + missing.join(', '),
                detail: { terms: missing },
            });
        }
    }

    return { errors, warnings };
}

/** Human-readable list for the repair request. */
export function describeIssues(errors) {
    return errors.map(({ code, message, detail }) => {
        const suffix = detail && (detail.missing?.length || detail.extra?.length || detail.issue)
            ? '（' + (detail.issue || [
                detail.missing?.length ? '缺：' + detail.missing.join(', ') : '',
                detail.extra?.length ? '多：' + detail.extra.join(', ') : '',
            ].filter(Boolean).join('；')) + '）'
            : '';
        return '[' + code + '] ' + message + suffix;
    }).join('\n');
}
