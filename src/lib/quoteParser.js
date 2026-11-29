// Lightweight, deterministic parsing for pasted quote lists.
// It never guesses a product from a plain English word: unknown tokens are only
// kept when they look like a code (contain a digit or were written in capitals),
// which matches the "keep the original input, show an unmatched card" rule.

const WORD_NUMBERS = {
    one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
    seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40,
    fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100,
    um: 1, uma: 1, dois: 2, duas: 2, três: 3, tres: 3, quatro: 4, cinco: 5, seis: 6,
    sete: 7, oito: 8, nove: 9, dez: 10, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50,
    uno: 1, una: 1, dos: 2, cuatro: 4, siete: 7, ocho: 8,
    nueve: 9, diez: 10, veinte: 20, treinta: 30, cuarenta: 40, cincuenta: 50,
};

const UNIT_WORDS = {
    box: 'box', boxes: 'box', bx: 'box', cx: 'box', x: 'box',
    caixa: 'box', caixas: 'box', caja: 'box', cajas: 'box',
    vial: 'vial', vials: 'vial', frasco: 'vial', frascos: 'vial', kit: 'box', kits: 'box',
};

const STRENGTH_UNITS = /\b(mg|mcg|ml|iu|g)\b/i;

const COUNTRY_ALIASES = {
    us: 'US', usa: 'US', 'u.s.': 'US', 'u.s.a.': 'US', america: 'US', 'united states': 'US', 'estados unidos': 'US',
    uk: 'GB', 'u.k.': 'GB', 'united kingdom': 'GB', 'great britain': 'GB', 'reino unido': 'GB',
    br: 'BR', brazil: 'BR', brasil: 'BR',
    ca: 'CA', canada: 'CA', canadá: 'CA',
    mx: 'MX', mexico: 'MX', méxico: 'MX',
    de: 'DE', germany: 'DE', alemania: 'DE', alemanha: 'DE',
    fr: 'FR', france: 'FR', francia: 'FR', frança: 'FR',
    es: 'ES', spain: 'ES', españa: 'ES', espana: 'ES', espanha: 'ES',
    it: 'IT', italy: 'IT', italia: 'IT', itália: 'IT',
    pt: 'PT', portugal: 'PT',
    nl: 'NL', netherlands: 'NL', holanda: 'NL', 'países bajos': 'NL',
    au: 'AU', australia: 'AU', austrália: 'AU',
    jp: 'JP', japan: 'JP', japón: 'JP', japao: 'JP', japão: 'JP',
    kr: 'KR', 'south korea': 'KR', 'corea del sur': 'KR', 'coreia do sul': 'KR',
    sg: 'SG', singapore: 'SG', singapur: 'SG', singapura: 'SG',
    my: 'MY', malaysia: 'MY', malásia: 'MY', malasia: 'MY',
    th: 'TH', thailand: 'TH', tailandia: 'TH', tailândia: 'TH',
    vn: 'VN', vietnam: 'VN', 'viet nam': 'VN',
    il: 'IL', israel: 'IL',
    za: 'ZA', 'south africa': 'ZA', 'sudáfrica': 'ZA', 'áfrica do sul': 'ZA',
    se: 'SE', sweden: 'SE', suecia: 'SE', suécia: 'SE',
    no: 'NO', norway: 'NO', noruega: 'NO',
    nz: 'NZ', 'new zealand': 'NZ', 'nueva zelanda': 'NZ', 'nova zelândia': 'NZ',
    fi: 'FI', finland: 'FI', finlandia: 'FI', finlândia: 'FI',
    dk: 'DK', denmark: 'DK', dinamarca: 'DK',
    ie: 'IE', ireland: 'IE', irlanda: 'IE',
    pl: 'PL', poland: 'PL', polonia: 'PL', polônia: 'PL',
    be: 'BE', belgium: 'BE', bélgica: 'BE', belgica: 'BE',
    ch: 'CH', switzerland: 'CH', suiza: 'CH', suíça: 'CH',
};

const STOPWORDS = new Set([
    'a', 'an', 'and', 'any', 'are', 'as', 'at', 'be', 'box', 'boxes', 'but', 'buy', 'by',
    'can', 'change', 'code', 'confirm', 'could', 'do', 'for', 'from', 'get', 'give', 'hello',
    'help', 'hi', 'i', 'in', 'is', 'it', 'its', 'item', 'items', 'just', 'kind', 'like',
    'list', 'me', 'mg', 'mcg', 'ml', 'iu', 'my', 'need', 'of', 'on', 'or', 'order', 'our',
    'please', 'price', 'products', 'quote', 'send', 'ship', 'shipped', 'shipping', 'should',
    'so', 'some', 'thanks', 'that', 'the', 'these', 'this', 'those', 'to', 'unit', 'units',
    'vial', 'vials', 'want', 'we', 'what', 'when', 'which', 'will', 'with', 'would', 'you',
    'your', 'box', 'each', 'total', 'subtotal', 'destination', 'deliver', 'delivery',
    'caixa', 'caixas', 'frasco', 'frascos', 'quantidade', 'por', 'favor', 'preciso', 'quero',
    'para', 'com', 'sem', 'caja', 'cajas', 'cantidad', 'necesito', 'quiero', 'por', 'favor',
    'de', 'del', 'da', 'do', 'das', 'dos', 'e', 'y', 'o', 'os', 'as', 'los', 'las', 'la',
    'el', 'un', 'una', 'unos', 'unas', 'al', 'con', 'sin', 'envio', 'envío', 'enviar',
    'all', 'done', 'ok', 'okay', 'ready', 'now', 'also', 'plus', 'only', 'here', 'there',
    'thank', 'thankyou', 'sure', 'yes', 'no', 'not', 'new', 'same', 'again', 'still',
]);

const clean = value => String(value ?? '').normalize('NFKC').replace(/[\u2212\u2013\u2014]/g, '-');

export function parseQuantityToken(value) {
    if (value == null || value === '') return { value: null, valid: false, raw: '' };
    const raw = String(value).trim();
    const normalized = raw.replace(',', '.');
    if (!/^\d+(?:\.\d+)?$/.test(normalized)) return { value: null, valid: false, raw };
    const number = Number(normalized);
    if (!Number.isFinite(number) || !Number.isInteger(number) || number < 1 || number > 999) {
        return { value: null, valid: false, raw };
    }
    return { value: number, valid: true, raw };
}

export function findCountryInText(text, countries) {
    const source = clean(text).toLowerCase();
    if (!source.trim()) return null;
    let best = null;
    for (const [alias, code] of Object.entries(COUNTRY_ALIASES)) {
        const country = countries.find(item => item.code === code);
        if (!country) continue;
        const pattern = new RegExp(`(^|[^a-z0-9])${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`);
        const match = pattern.exec(source);
        if (!match) continue;
        const start = match.index + match[1].length;
        const end = start + alias.length;
        if (!best || alias.length > best.alias.length) {
            best = { country, start, end, alias };
        }
    }
    if (best) return best;

    // Two-letter code only when a destination preposition precedes it.
    const codeMatch = source.match(/\b(?:to|in|into|a|para|en|hacia)\s+([a-z]{2})\b/);
    if (codeMatch) {
        const country = countries.find(item => item.code.toLowerCase() === codeMatch[1]);
        if (country) {
            const start = codeMatch.index + codeMatch[0].length - 2;
            return { country, start, end: start + 2, alias: codeMatch[1] };
        }
    }
    return null;
}

export function destinationPhrase(text) {
    const source = clean(text).toLowerCase();
    return /(?:ship(?:ped|ping)?|deliver(?:y)?|send|env[ií]o|enviar)\s*(?:to|a|para|en|hacia)|(?:para|hacia)\s+(?:el|la|o|a)?\s*/.exec(source);
}

function numberWordToDigit(word) {
    return WORD_NUMBERS[word.toLowerCase()] ?? null;
}

function preprocessNumberWords(text) {
    return text.replace(
        /\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|um|uma|dois|duas|três|tres|quatro|cinco|seis|sete|oito|nove|dez|vinte|trinta|quarenta|cinquenta|uno|dos|cuatro|siete|ocho|nueve|diez|veinte|treinta|cuarenta|cincuenta)\s+(boxes?|box|cx|caixas?|vials?|vial|frascos?|frasco|kits?|caja|cajas)\b/gi,
        (match, word, unit) => `${numberWordToDigit(word)} ${unit}`,
    );
}

function looksLikeStrictList(text) {
    const body = text
        .replace(/(?:ship(?:ped|ping)?|deliver(?:y)?|send|env[ií]o|enviar)\s*(?:to|a|para|en|hacia)\s+[a-z .-]{2,40}$/i, '')
        .trim();
    if (!body) return false;
    const segments = body.split(/[\n,;]+/).map(segment => segment.trim()).filter(Boolean);
    if (!segments.length) return false;
    return segments.every(segment => {
        const tokens = segment.split(/\s+/).filter(Boolean);
        if (!tokens.length || tokens.length > 4) return false;
        let rest = tokens.slice();
        if (/^\d+(?:[.,]\d+)?$/.test(rest[0])) rest = rest.slice(1);
        const unit = rest[0]?.toLowerCase();
        if (UNIT_WORDS[unit]) rest = rest.slice(1);
        if (rest[0]?.toLowerCase() === 'of') rest = rest.slice(1);
        if (!rest.length) return false;
        if (!/^[a-z][a-z0-9-]{0,23}$/i.test(rest[0])) return false;
        rest = rest.slice(1);
        if (rest.length) {
            if (!/^\d+(?:[.,]\d+)?$/.test(rest[0])) return false;
            rest = rest.slice(1);
            if (rest.length && !STRENGTH_UNITS.test(rest[0])) return false;
            rest = rest.slice(1);
        }
        return rest.length === 0;
    });
}

/**
 * @param {string} rawText
 * @param {Array} countries
 * @param {(token: string) => boolean} [isKnownProduct] optional catalogue check
 * @returns {{items: Array, country: object|null, strict: boolean, hasQuantityOnly: boolean}}
 */
export function parseQuoteText(rawText, countries = [], isKnownProduct = () => false) {
    const original = clean(rawText);
    const trimmed = original.trim();
    if (!trimmed) return { items: [], country: null, strict: false, hasQuantityOnly: false };

    const strict = looksLikeStrictList(trimmed);
    const countryHit = findCountryInText(trimmed, countries);
    let work = trimmed;
    if (countryHit) {
        work = work.slice(0, countryHit.start) + ' ' + work.slice(countryHit.end);
    }
    work = work.replace(/(?:ship(?:ped|ping)?|deliver(?:y)?|send|env[ií]o|enviar|destination|destino)\b/gi, ' ');
    work = preprocessNumberWords(work);

    const items = [];
    const seen = new Set();
    let hasQuantityOnly = false;

    // Accept both "2 x 10 mg ss31" and "ss31 10 mg", plus plain natural
    // language such as "I want a Reta" when the token is a known product.
    const pattern = /(?:(-?[0-9]+(?:[.,][0-9]+)?)\s*(boxes?|box|bx|cx|x|caixas?|caixa|cajas|caja|vials?|vial|frascos?|frasco|kits?|kit)?\s*(?:of\s+|de\s+|del\s+)?)?(?:([0-9]+(?:[.,][0-9]+)?)\s*(mg|mcg|ml|iu|g)\s*)?([A-Za-z][A-Za-z0-9-]{0,23})(?:\s*(?:[-/]\s*)?([0-9]+(?:[.,][0-9]+)?)\s*(mg|mcg|ml|iu|g)\b)?/g;

    let match;
    while ((match = pattern.exec(work)) !== null) {
        const [, quantityRaw, unitRaw, strengthBefore, strengthBeforeUnit, codeRaw, strengthAfter, strengthAfterUnit] = match;
        const code = String(codeRaw || '');
        const lowerCode = code.toLowerCase();
        const originalToken = trimmed.match(new RegExp(`\\b${code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i'))?.[0] || code;
        const wasUppercase = /[A-Z]/.test(originalToken) && originalToken === originalToken.toUpperCase();
        const quantityUnit = UNIT_WORDS[String(unitRaw || '').toLowerCase()] || null;
        const quantity = quantityRaw != null ? parseQuantityToken(quantityRaw) : null;

        if (STOPWORDS.has(lowerCode) || UNIT_WORDS[lowerCode] || lowerCode === 'x') continue;
        if (lowerCode.length < 2) continue;
        if (!quantityRaw && !wasUppercase && !/[0-9]/.test(code) && !strict && !isKnownProduct(code)) continue;

        const strengthRaw = strengthBefore ?? strengthAfter;
        const strengthUnitRaw = strengthBeforeUnit ?? strengthAfterUnit;
        const strength = strengthRaw != null ? Number(strengthRaw.replace(',', '.')) : null;

        const key = `${code.toLowerCase()}|${quantity?.raw || ''}|${strength ?? ''}|${quantityUnit || ''}`;
        if (seen.has(key)) continue;
        seen.add(key);

        items.push({
            code,
            displayCode: code,
            quantity: quantity?.valid ? quantity.value : null,
            quantityRaw: quantityRaw ?? '',
            quantityInvalid: Boolean(quantity && !quantity.valid),
            unit: quantityUnit || 'box',
            unitWord: unitRaw ? String(unitRaw).toLowerCase() : '',
            strength,
            strengthUnit: strengthUnitRaw ? strengthUnitRaw.toLowerCase() : null,
        });
    }

    // A standalone "3 boxes" line still tells us a box quantity is present but
    // there is no product to attach it to; the composer treats that as unclear.
    if (!items.length && /\b(?:box(?:es)?|caixa(?:s)?|caja(?:s)?|vial(?:s)?)\b/i.test(work) && /\d/.test(work)) {
        hasQuantityOnly = true;
    }

    return { items, country: countryHit?.country || null, strict, hasQuantityOnly };
}

const CHANGE_PATTERN = /(?:change|update|set|alterar|actualizar|cambiar|mudar)\s+([A-Za-z][A-Za-z0-9-]{0,23})\s+(?:to|a|para|en)\s+(\w+(?:\s+\w+)?)\b/i;

/**
 * Detect "change RT20 to five boxes" style edits to an existing quote.
 * Returns null when the message is not an edit command.
 */
export function parseChangeCommand(rawText) {
    const text = clean(rawText);
    const match = text.match(CHANGE_PATTERN);
    if (!match) return null;
    const target = match[1];
    const rest = match[2].trim();
    const segments = rest.split(/\s+/);
    let quantityRaw = segments[0];
    let unit = 'box';
    if (segments[1] && UNIT_WORDS[segments[1].toLowerCase()]) unit = UNIT_WORDS[segments[1].toLowerCase()];
    if (!/^\d/.test(quantityRaw)) {
        const word = numberWordToDigit(quantityRaw);
        if (word == null) return { target, quantity: null, unit, invalid: true };
        quantityRaw = String(word);
    }
    const quantity = parseQuantityToken(quantityRaw);
    return { target, quantity: quantity.valid ? quantity.value : null, unit, invalid: !quantity.valid };
}

export function parseStrengthOnly(rawText) {
    const text = clean(rawText).trim();
    const match = text.match(/^(?:strength\s*)?(\d+(?:[.,]\d+)?)\s*(mg|mcg|ml|iu|g)$/i);
    if (!match) return null;
    return { strength: Number(match[1].replace(',', '.')), unit: match[2].toLowerCase() };
}
