import { errorResponse } from '../../_utils/response.js';

export function onRequestGet() {
    return errorResponse('This cart endpoint has been replaced by /api/cart.', 410);
}
