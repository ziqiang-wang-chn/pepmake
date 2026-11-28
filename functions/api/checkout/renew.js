import { errorResponse } from '../../_utils/response.js';
import { processCheckout } from '../../_utils/checkout-service.js';
import { isValidOrderNumber, normalizeOrderNumber } from '../../_utils/order-number.js';

export async function onRequestPost(context) {
    let body;
    try {
        body = await context.request.clone().json();
    } catch {
        return errorResponse('Invalid request body.', 400);
    }
    const orderNumber = normalizeOrderNumber(body.orderId);
    if (!isValidOrderNumber(orderNumber)) return errorResponse('Invalid order ID.', 400);
    return processCheckout(context, { requestedOrderNumber: orderNumber });
}
