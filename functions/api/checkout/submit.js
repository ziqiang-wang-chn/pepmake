import { processCheckout } from '../../_utils/checkout-service.js';

export function onRequestPost(context) {
    return processCheckout(context);
}
