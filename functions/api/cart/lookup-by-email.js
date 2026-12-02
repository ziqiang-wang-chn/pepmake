import { errorResponse } from '../../_utils/response.js';

export function onRequestPost() {
    return errorResponse('Email cart lookup requires a verified recovery link.', 410);
}

// GET must not fall through to the legacy /api/cart/[sessionId] handler
// (which reports "replaced by /api/cart") — the documented message is the
// verified-recovery-link one.
export function onRequestGet() {
    return errorResponse('Email cart lookup requires a verified recovery link.', 410);
}
