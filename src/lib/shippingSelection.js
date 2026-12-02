export function shippingSelection(rate, preferredId) {
    const options = Array.isArray(rate?.options) ? rate.options : [];
    // A suspended line is listed for transparency but cannot be ordered.
    const selectable = options.filter(option => option.available !== false);
    const selected = (preferredId && selectable.find(option => option.id === preferredId || option.cardKey === preferredId))
        || selectable.find(option => option.id === rate?.recommendedServiceId)
        || selectable[0]
        || null;
    return { options, selected };
}
