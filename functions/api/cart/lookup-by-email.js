import { errorResponse } from '../../_utils/response.js';

export function onRequestPost() {
    return errorResponse('Email cart lookup requires a verified recovery link.', 410);
}
