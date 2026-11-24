// ---------------------------------------------------------------------------
// Verified dispatch records rendered on /shipping ("Recent Dispatches").
//
// One entry = one real photo from a real shipment. Photo files live in
// public/images/proof/ as dispatch-XXX-{480,960,1440}.webp and are produced by
// scripts/process-proof-images.mjs (which also strips EXIF and applies the
// privacy masks). Never edit an image in place without re-running that script.
//
// PRIVACY RULES — do not break these:
//   * No tracking number, recipient name, phone or street address here.
//   * `id` is an internal batch reference, not an order number.
//   * `date` comes from the photo or its filename; never invent one.
//   * Country is only filled in when the shipment itself confirms it.
// ---------------------------------------------------------------------------

const DISPATCHES = [
    {
        id: 'PM-2611-01',
        date: '2026-11-16',
        country: '',
        carrier: '',
        tag: 'bulk',
        base: 'dispatch-001',
        w: 1440,
        h: 1920,
        alt: {
            en: 'Cartons of sealed vials packed into a shipping box',
            es: 'Cajas de viales sellados embaladas en una caja de envío',
        },
    },
    {
        id: 'PM-2609-02',
        date: '2026-09-11',
        country: '',
        carrier: '',
        tag: 'packing',
        base: 'dispatch-002',
        w: 1440,
        h: 1440,
        alt: {
            en: 'Sealed carton with a dated label and vials ready for dispatch',
            es: 'Caja sellada con etiqueta fechada y viales listos para el envío',
        },
    },
    {
        id: 'PM-2609-03',
        date: '2026-09-10',
        country: 'CO',
        carrier: '',
        tag: 'bulk',
        base: 'dispatch-003',
        w: 842,
        h: 1280,
        alt: {
            en: 'Twenty sealed boxes laid out for a Colombia-bound order',
            es: 'Veinte cajas selladas preparadas para un pedido con destino a Colombia',
        },
    },
    {
        id: 'PM-2611-04',
        date: '2026-11-06',
        country: '',
        carrier: '',
        tag: 'packing',
        base: 'dispatch-004',
        w: 1440,
        h: 1920,
        alt: {
            en: 'Vials arranged inside an open shipping box before sealing',
            es: 'Viales colocados dentro de una caja abierta antes de sellarla',
        },
    },
    {
        id: 'PM-2610-05',
        date: '2026-10-31',
        country: 'US',
        carrier: '',
        tag: 'parcel',
        base: 'dispatch-005',
        w: 849,
        h: 1280,
        alt: {
            en: 'Parcels in a sorting basket awaiting hand-off to the carrier',
            es: 'Paquetes en una cesta de clasificación a la espera de la entrega al transportista',
        },
    },
    {
        id: 'PM-2610-06',
        date: '2026-10-22',
        country: '',
        carrier: '',
        tag: 'bulk',
        base: 'dispatch-006',
        w: 1279,
        h: 1706,
        alt: {
            en: 'Several cartons stacked and ready for international dispatch',
            es: 'Varias cajas apiladas y listas para el envío internacional',
        },
    },
    {
        id: 'PM-2609-07',
        date: '2026-09-14',
        country: '',
        carrier: '',
        tag: 'packing',
        base: 'dispatch-007',
        w: 1001,
        h: 1554,
        alt: {
            en: 'Vials set out beside the dispatch paperwork',
            es: 'Viales colocados junto a la documentación del envío',
        },
    },
    {
        id: 'PM-2610-08',
        date: '2026-10-13',
        country: 'US',
        carrier: '',
        tag: 'bulk',
        base: 'dispatch-008',
        w: 1440,
        h: 1920,
        alt: {
            en: 'A full tray of sealed vials before packing',
            es: 'Una bandeja completa de viales sellados antes del embalaje',
        },
    },
];

export default DISPATCHES;
