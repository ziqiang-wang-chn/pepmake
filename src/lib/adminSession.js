/** Read a JWT's `exp` value without verifying the signature (UI-only guard). */
export function tokenExpiresAt(token) {
    try {
        const payload = String(token || '').split('.')[1];
        if (!payload) return 0;
        const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
        const padded = base64 + '='.repeat((4 - base64.length % 4) % 4);
        const data = JSON.parse(atob(padded));
        return Number(data.exp) ? Number(data.exp) * 1000 : 0;
    } catch {
        return 0;
    }
}

export function isTokenExpired(token) {
    const expiresAt = tokenExpiresAt(token);
    return !expiresAt || expiresAt <= Date.now();
}
