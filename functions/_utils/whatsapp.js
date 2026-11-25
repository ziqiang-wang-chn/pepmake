/**
 * Server-only WhatsApp routing layer.
 *
 * The REAL numbers and the randomly generated HIDDEN aliases live in this file
 * and are imported only by Functions (/api/whatsapp.js and email templates).
 * Nothing under src/ may import this module: the browser bundle therefore
 * contains no E.164 number at all.
 *
 * HIDDEN_ALIASES are random UK (+44) mobile numbers, disjoint from the real
 * numbers, each randomly assigned to exactly one agent. A redirect request
 * picks a random alias that belongs to the requested agent and resolves the
 * alias back to that agent's real number before building the wa.me URL. The
 * aliases are internal routing data: they are never rendered, never returned,
 * and never written into a redirect header.
 */

export const REAL_WHATSAPP_AGENTS = [
    { id: 'bella', number: '447784653904' },
    { id: 'calar', number: '8615933534430' },
    { id: 'noah', number: '447596320669' },
    { id: 'aria', number: '447518748534' },
];

// Generated with crypto.randomInt, deduplicated, and checked against the real
// numbers above. The agent assignment is shuffled (3 aliases per agent).
export const HIDDEN_ALIASES = [
    { alias: '447144506520', agentId: 'noah' },
    { alias: '447594995733', agentId: 'noah' },
    { alias: '447461268011', agentId: 'noah' },
    { alias: '447926078916', agentId: 'calar' },
    { alias: '447391328661', agentId: 'calar' },
    { alias: '447394447643', agentId: 'calar' },
    { alias: '447908699906', agentId: 'bella' },
    { alias: '447340738129', agentId: 'bella' },
    { alias: '447261796881', agentId: 'bella' },
    { alias: '447924587845', agentId: 'aria' },
    { alias: '447128681638', agentId: 'aria' },
    { alias: '447791987942', agentId: 'aria' },
];

const AGENT_BY_ID = new Map(REAL_WHATSAPP_AGENTS.map(a => [a.id, a]));
const AGENT_BY_ALIAS = new Map(
    HIDDEN_ALIASES.map(({ alias, agentId }) => [alias, AGENT_BY_ID.get(agentId)])
);
const ALIASES_BY_AGENT = new Map(
    REAL_WHATSAPP_AGENTS.map(a => [a.id, HIDDEN_ALIASES.filter(x => x.agentId === a.id).map(x => x.alias)])
);

export function hasWhatsAppAgent(agentId) {
    return AGENT_BY_ID.has(agentId);
}

/**
 * Resolve a public agent id to a real number through the hidden alias pool.
 * Returns null for an unknown agent so callers can 404 without leaking.
 */
export function resolveWhatsAppNumber(agentId) {
    const aliases = ALIASES_BY_AGENT.get(agentId);
    if (!aliases || aliases.length === 0) return null;
    const alias = aliases[Math.floor(Math.random() * aliases.length)];
    const agent = AGENT_BY_ALIAS.get(alias);
    return agent ? agent.number : null;
}

/**
 * Pick one real agent number at random (used by transactional email templates,
 * which run server-side and legitimately need the number).
 */
export function getRandomWhatsAppNumber() {
    return REAL_WHATSAPP_AGENTS[Math.floor(Math.random() * REAL_WHATSAPP_AGENTS.length)].number;
}
