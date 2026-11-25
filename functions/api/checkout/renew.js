import { errorResponse } from '../../_utils/response.js';
import { processCheckout } from '../../_utils/checkout-service.js';

export async function onRequestPost(context) {
    let body;
    try {
        body = await context.request.clone().json();
    } catch {
        return errorResponse('Invalid request body.', 400);
    }
    const orderNumber = String(body.orderId || '').trim();
    if (!/^PM-[A-F0-9]{8,12}$/.test(orderNumber)) return errorResponse('Invalid order ID.', 400);
    return processCheckout(context, { requestedOrderNumber: orderNumber });
}
