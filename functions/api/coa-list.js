/**
 * GET /api/coa-list
 * Returns all COA PDFs from R2 bucket under coa/ prefix.
 * Response: { success: true, coas: [{ key, name, batch, url, size, uploaded }] }
 */
import { jsonResponse, handleOptions } from '../_utils/response.js';

export async function onRequestOptions() {
    return handleOptions();
}

export async function onRequestGet({ env }) {
    try {
        if (!env.BUCKET) return jsonResponse({ success: true, coas: [] }, 200, env);
        const listed = await env.BUCKET.list({ prefix: 'coa/' });
        const objects = (listed?.objects || []).filter((obj) => /\/[^/]+\.pdf$/i.test(obj.key) && obj.size > 0);
        const coas = objects.map(obj => ({
            key: obj.key,
            name: (obj.key || '').replace(/^coa\//, '').replace(/\.pdf$/i, ''),
            url: `/r2/${obj.key}`,
            size: obj.size || 0,
            uploaded: obj.uploaded || '',
        }));
        coas.sort((a, b) => String(b.uploaded || '').localeCompare(String(a.uploaded || '')));
        return jsonResponse({ success: true, coas }, 200, env);
    } catch (err) {
        return jsonResponse({ success: false, error: String(err.message || err) }, 500, env);
    }
}
