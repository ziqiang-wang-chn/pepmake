export function shippingSelection(rate, preferredId) {
    const options = Array.isArray(rate?.options) ? rate.options : [];
    const selected = (preferredId && options.find(option => option.id === preferredId || option.cardKey === preferredId))
        || options.find(option => option.id === rate?.recommendedServiceId)
        || options[0]
        || null;
    return { options, selected };
}
