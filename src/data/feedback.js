// ---------------------------------------------------------------------------
// Customer feedback shown on /feedback (nav label: Blog).
//
// One entry = one customer message we can publish, paired with the screenshot
// it came from. `quote` and `body` run together into a short post: the quote
// keeps the customer's own words, the body is our write-up of what the
// screenshot actually shows. The page renders the empty state while this array
// is empty, so it is safe to ship ahead of content.
//
// ENTRY SHAPE
// {
//   id: 'fb-001',
//   date: '2026-11-20',            // ISO date the message was sent; leave '' when the
//                                  // screenshot carries no date — never invent one
//   country: 'BR',                 // ISO-3166 alpha-2, only when the screenshot shows it
//   product: 'Retatrutide 10mg',   // what the note refers to
//   source: 'whatsapp',            // whatsapp | telegram | email | other
//   heading: { en: '...', es: '...' },   // optional editorial headline
//   quote:   { en: '...', es: '...' },   // the customer's own words, translated not embellished
//   body:    { en: ['...','...'], es: ['...','...'] }, // optional paragraphs
//   base: 'feedback-001',          // image base name
//   w: 739, h: 1600,               // intrinsic size of the -1440 webp
//   alt: { en: '...', es: '...' },
//   verified: true,                // the order was confirmed in the back office
// }
//
// IMAGE PIPELINE — same script as the dispatch photos, pointed elsewhere:
//   node scripts/process-proof-images.mjs ^
//     --src "F:\客户反馈截图" ^
//     --out public/images/feedback ^
//     --prefix feedback ^
//     --manifest src/data/feedback-manifest.json ^
//     --mask content/feedback-masks.json
// It auto-orients, strips EXIF/GPS, pixelates whatever the mask file marks and
// writes feedback-XXX-{480,960,1440}.webp.
//
// CONTENT RULES — do not break these:
//   * Ask the customer before publishing the screenshot; a note is not consent.
//   * Mask names, phone numbers, avatars, order and tracking numbers. A mask
//     file is required, not optional — chat screenshots always carry an ID.
//   * Keep to service, dispatch, packaging, testing and settlement topics.
//     No efficacy, dosing or human-use claims, and never a screenshot that
//     shows us advising a customer on how to use the product: the catalogue is
//     research-use only and that stays true in the marketing.
//   * Quote in the customer's own words. Translate, do not embellish.
// ---------------------------------------------------------------------------

const FEEDBACK = [
    {
        id: 'fb-001',
        date: '',
        country: '',
        product: 'Mixed peptides · 6 samples',
        source: 'whatsapp',
        heading: {
            en: "A buyer's own lab report came back clean: six results, purity and net mass",
            es: 'Los análisis del propio comprador volvieron limpios: seis resultados, pureza y masa neta',
        },
        quote: {
            en: '6 results came out — great great great purity and net mass',
            es: 'Salieron 6 resultados: pureza y masa neta excelentes, excelentes, excelentes',
        },
        body: {
            en: [
                'This buyer did not take the certificate in the box on trust. They had the vials tested at their own lab and sent back six results — purity and net mass, one line per sample.',
                'All six came back at the level the batch released at. That counts for more than a tick on our own paperwork: the samples travelled the same route as the goods, and the numbers came off an instrument we do not own.',
                'What followed was a message about volume, not quality — a few weeks, then a larger order. That is the part a new buyer should take away: ask for the batch number, test it independently, and let the report settle the question.',
            ],
            es: [
                'Este comprador no se fió del certificado que va en la caja. Mandó analizar los viales en su propio laboratorio y nos devolvió seis resultados: pureza y masa neta, uno por muestra.',
                'Los seis coincidieron con lo declarado en el lote. Eso vale más que una marca en nuestro propio papeleo: las muestras recorrieron la misma ruta que la mercancía y los números salieron de un equipo que no es nuestro.',
                'Después llegó un mensaje sobre volumen, no sobre calidad: unas semanas y luego un pedido mayor. Eso es lo que debería quedarse un comprador nuevo: pida el número de lote, analícelo por su cuenta y deje que el informe decida.',
            ],
        },
        base: 'feedback-001',
        w: 739,
        h: 1600,
        alt: {
            en: 'WhatsApp screenshot of a buyer reporting six independent test results, contact name masked',
            es: 'Captura de WhatsApp de un comprador que informa seis resultados de análisis independientes, con el nombre del contacto oculto',
        },
        verified: false,
    },
];

export default FEEDBACK;
