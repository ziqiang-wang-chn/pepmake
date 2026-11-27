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

import { L10N } from './feedback-l10n';

const RAW_FEEDBACK = [
    {
        id: 'fb-br-20261126',
        country: 'BR',
        source: 'whatsapp',
        heading: { en: 'Brazil customer case study: all samples passed batch testing', es: 'Caso de un cliente de Brasil: todas las muestras superaron los análisis' },
        body: {
            en: [
                'A customer in Brazil submitted multiple research peptide samples for laboratory testing and reported that all samples in this batch passed.',
                'The five result screenshots document the samples individually or in groups. The tables show two separate measurements: purity as a percentage and net peptide mass in milligrams. Purity describes the proportion attributed to the target peptide, while net mass shows the measured amount of peptide in the sample.',
                'The two WhatsApp screenshots show the exchange of the lab results and the customer’s response. After reviewing the results, the customer said they were very happy and looked forward to placing another order.',
            ],
            es: [
                'Un cliente de Brasil envió varias muestras de péptidos de investigación a un laboratorio e informó que todas las muestras de este lote superaron los análisis.',
                'Las cinco capturas de resultados documentan las muestras de forma individual o en grupos. Las tablas muestran dos mediciones: la pureza como porcentaje y la masa neta de péptido en miligramos. La pureza indica la proporción atribuida al péptido objetivo y la masa neta indica la cantidad medida en la muestra.',
                'Las dos capturas de WhatsApp muestran el intercambio de resultados y la respuesta del cliente. Tras revisar los resultados, el cliente expresó su satisfacción y sus ganas de hacer otro pedido.',
            ],
        },
        gallery: [1, 3, 4, 5, 6, 2, 7].map((number, index) => ({
            src: `/images/feedback/batch-testing-${number}.webp`,
            caption: index < 5
                ? { en: `Laboratory results (${index + 1} of 5)`, es: `Resultados de laboratorio (${index + 1} de 5)` }
                : index === 5
                    ? { en: 'Sharing the laboratory results', es: 'Intercambio de resultados del laboratorio' }
                    : { en: 'Customer response after reviewing the results', es: 'Respuesta del cliente tras revisar los resultados' },
        })),
        base: 'feedback-br-20261126',
        w: 828,
        h: 1792,
        alt: { en: 'WhatsApp feedback from a customer in Brazil', es: 'Opinión por WhatsApp de un cliente de Brasil' },
    },
    {
        id: 'fb-001',
        source: 'whatsapp',
        heading: {
            en: "Research peptide sample testing: purity and net mass",
            es: "Análisis de muestras de péptidos: pureza y masa neta",
        },
        quote: {
            en: 'great great great purity and net mass',
            es: 'pureza y masa neta excelentes, excelentes, excelentes',
        },
        body: {
            en: [
                "After receiving six test results, the buyer highlighted two measurements: purity and net mass. Their WhatsApp message records positive feedback on both.",
                "The buyer’s wording is emphatic: “great great great purity and net mass.” They also said they intended to place a larger order after a few weeks. The message gives a specific reason for their enthusiasm, with praise directed at the two measurements.",
            ],
            es: [
                "Tras recibir seis resultados de análisis, el comprador destacó dos mediciones: la pureza y la masa neta. Su mensaje de WhatsApp recoge una valoración positiva de ambas.",
                "El comprador insistió en que la pureza y la masa neta eran excelentes. También dijo que tenía intención de hacer un pedido mayor al cabo de unas semanas. Así, su valoración positiva queda vinculada a dos mediciones concretas.",
            ],
        },
        base: 'feedback-001',
        w: 739,
        h: 1600,
        alt: {
            en: 'Redacted WhatsApp message praising purity and net mass after six test results',
            es: 'Mensaje de WhatsApp anonimizado que elogia la pureza y la masa neta tras seis resultados',
        },
    },
    {
        id: 'fb-003',
        source: 'whatsapp',
        heading: {
            en: "Research peptide delivery: parcel received in good condition",
            es: "Entrega de péptidos de investigación: paquete recibido en buen estado",
        },
        quote: {
            en: 'Parcel received in great condition, thank you so much!',
            es: '¡Recibí el paquete en muy buen estado, muchas gracias!',
        },
        body: {
            en: [
                "After receiving the parcel, the buyer wrote that it arrived in great condition and said they were already looking forward to their next order.",
                "The screenshot starts with a carrier update. The buyer later confirms receipt in their own words, specifically mentioning the condition of the parcel. Their next line looks ahead to another order.",
            ],
            es: [
                "Tras recibir el paquete, el comprador escribió que llegó en muy buen estado y dijo que ya esperaba con ganas su próximo pedido.",
                "La captura empieza con un aviso del transportista. Más adelante, el comprador confirma la recepción con sus propias palabras, destaca el estado del paquete y menciona que espera hacer otro pedido.",
            ],
        },
        base: 'feedback-003-parcel',
        w: 921,
        h: 2048,
        alt: {
            en: 'Redacted WhatsApp screenshot confirming that a parcel arrived in great condition',
            es: 'Captura anonimizada de WhatsApp que confirma que el paquete llegó en muy buen estado',
        },
    },
    {
        id: "fb-004",
        source: "whatsapp",
        heading: {
            en: "Research peptide vial packaging in a WhatsApp photo",
            es: "Embalaje de viales de péptidos en una foto de WhatsApp",
        },
        quote: {
            en: "Perfect",
            es: "Perfecto"
        },
        body: {
            en: [
                "The WhatsApp exchange includes a photo of boxed research vials with visible labels. The customer replied “Perfect” after the photo was shared.",
                "The photo shows several boxes together, including clear cases with the vial caps visible and labels on the outside. The buyer’s brief reply comes immediately after the picture, so readers can see what prompted it.",
            ],
            es: [
                "El intercambio de WhatsApp incluye una foto de viales de investigación en cajas con etiquetas visibles. El cliente respondió «Perfecto» después de ver la foto.",
                "La foto muestra varias cajas juntas, incluidas cajas transparentes que dejan ver los tapones y llevan etiquetas en el exterior. La respuesta breve del cliente aparece justo después de la imagen.",
            ],
        },
        base: "feedback-004",
        w: 828,
        h: 1792,
        alt: {
            en: "Redacted WhatsApp screenshot showing packaged research vials and the customer’s reply",
            es: "Captura anonimizada de WhatsApp con viales de investigación embalados y la respuesta del cliente"
        }
    },
    {
        id: "fb-007",
        source: "whatsapp",
        heading: {
            en: "Retatrutide customer feedback and a question about sourcing",
            es: "Opinión sobre la retatrutida y una consulta sobre su procedencia",
        },
        quote: {
            en: "People here really like your Retatrutide.",
            es: "Aquí a la gente le gusta mucho su Retatrutida."
        },
        body: {
            en: [
                "In a Portuguese-language WhatsApp exchange, the buyer shared a favorable opinion about Retatrutide and asked which laboratory supplied it.",
                "The buyer said people in their group liked the Retatrutide and compared it favorably with others they had sold. They then confirmed that they were referring to this product when asked to clarify.",
            ],
            es: [
                "En una conversación de WhatsApp en portugués, el comprador compartió una opinión favorable sobre la retatrutida y preguntó qué laboratorio la suministró.",
                "El comprador dijo que a la gente de su grupo le gustaba la retatrutida y la comparó favorablemente con otras que había vendido. Cuando se le pidió que aclarara a cuál se refería, confirmó que hablaba de este producto.",
            ],
        },
        base: "feedback-007",
        w: 1243,
        h: 397,
        alt: {
            en: "Redacted WhatsApp screenshot: Customer feedback mentioning Retatrutide",
            es: "Captura anonimizada de WhatsApp: Opinión de un cliente sobre Retatrutida"
        }
    },
    {
        id: "fb-006",
        source: "whatsapp",
        heading: {
            en: "A buyer’s follow-up on two catalog products",
            es: "Seguimiento de un comprador sobre dos productos del catálogo",
        },
        body: {
            en: [
                "The buyer followed up on WhatsApp with personal impressions of two products from the catalog. The exchange continued with a question about whether the buyer had obtained any test results.",
                "They gave both products a thumbs-up and asked the team to keep it up. When asked whether they had obtained test results, they answered no and explained that their comments came from personal experience.",
            ],
            es: [
                "El comprador envió por WhatsApp sus impresiones personales sobre dos productos del catálogo. La conversación continuó con una pregunta sobre si había obtenido resultados de análisis.",
                "El comprador dio el visto bueno a ambos productos y animó al equipo a seguir así. Cuando se le preguntó si tenía resultados de análisis, respondió que no y explicó que sus comentarios se basaban en su experiencia personal.",
            ],
        },
        base: "feedback-006",
        w: 946,
        h: 2048,
        alt: {
            en: "WhatsApp screenshot: Buyer conversation about product feedback",
            es: "Captura de WhatsApp: Conversación con un comprador sobre el producto"
        }
    },
    {
        id: "fb-008",
        source: "whatsapp",
        heading: {
            en: "Feedback passed along in a buyer conversation",
            es: "Comentarios transmitidos en una conversación con un comprador",
        },
        body: {
            en: [
                "In this WhatsApp exchange, the buyer passed along favorable comments received from others and said their group was growing.",
                "The buyer added that the positive feedback reflected well on the team, too. The team replied that it was glad to hear the positive review.",
            ],
            es: [
                "En este intercambio de WhatsApp, el comprador transmitió opiniones favorables de otras personas y comentó que su grupo estaba creciendo.",
                "El comprador añadió que los comentarios positivos también hablaban bien del equipo. El equipo respondió que le alegraba conocer esa opinión y recibir el reconocimiento.",
            ],
        },
        base: "feedback-008",
        w: 739,
        h: 1600,
        alt: {
            en: "WhatsApp screenshot: Customer shares positive feedback",
            es: "Captura de WhatsApp: Un cliente comparte comentarios positivos"
        }
    },
    {
        id: "fb-009",
        source: "whatsapp",
        heading: {
            en: "Customer feedback on communication and ongoing support",
            es: "Opinión de un cliente sobre la comunicación y el apoyo continuo",
        },
        body: {
            en: [
                "The WhatsApp exchange includes a message forwarded by a buyer. In it, the writer thanks the team for guidance and ongoing support.",
                "The forwarded note specifically mentions guidance and ongoing support alongside its praise of the products. The buyer shared it as a message from someone in their group, which explains whose words are shown in the screenshot.",
            ],
            es: [
                "La conversación de WhatsApp incluye un mensaje que reenvió un comprador. En él, la persona agradece al equipo la orientación y el apoyo continuo.",
                "La nota reenviada destaca la orientación y el apoyo continuo junto con su valoración positiva de los productos. El comprador explicó que el mensaje procedía de alguien de su grupo, lo que aclara de quién son las palabras de la captura.",
            ],
        },
        base: "feedback-009",
        w: 739,
        h: 1600,
        alt: {
            en: "WhatsApp screenshot: Customer mentions ongoing support",
            es: "Captura de WhatsApp: Un cliente menciona el apoyo recibido"
        }
    },
    {
        id: "fb-010",
        source: "whatsapp",
        heading: {
            en: "Customer follow-up in a WhatsApp conversation",
            es: "Seguimiento de un cliente en una conversación de WhatsApp",
        },
        body: {
            en: [
                "This screenshot shows a customer returning to the conversation to share personal feedback after an earlier exchange.",
                "After the earlier exchange, the customer came back with an update and responded “Yes very good.” The team replied to the update and expressed confidence in its product quality.",
            ],
            es: [
                "La captura muestra cómo un cliente retomó una conversación anterior para compartir sus impresiones personales.",
                "Después del intercambio anterior, el cliente volvió para contar cómo le había ido y respondió «Sí, muy bien». El equipo reaccionó al mensaje y a los comentarios que compartió.",
            ],
        },
        base: "feedback-010",
        w: 739,
        h: 1600,
        alt: {
            en: "WhatsApp screenshot: WhatsApp customer conversation",
            es: "Captura de WhatsApp: Conversación con un cliente por WhatsApp"
        }
    },
];

// pt / fr / de copy lives in feedback-l10n.js; merge it in once at module load so
// every consumer (home cards, /feedback, lightbox alt text) sees the same object.
const LOCALIZED_CODES = ['pt', 'fr', 'de'];

function localize(entry) {
    let out = entry;
    for (const code of LOCALIZED_CODES) {
        const tr = L10N[code]?.[entry.id];
        if (!tr) continue;
        out = {
            ...out,
            heading: tr.heading ? { ...out.heading, [code]: tr.heading } : out.heading,
            quote: tr.quote ? { ...out.quote, [code]: tr.quote } : out.quote,
            body: tr.body ? { ...out.body, [code]: tr.body } : out.body,
            alt: tr.alt ? { ...out.alt, [code]: tr.alt } : out.alt,
            gallery: tr.captions
                ? out.gallery.map((item, index) => (tr.captions[index]
                    ? { ...item, caption: { ...item.caption, [code]: tr.captions[index] } }
                    : item))
                : out.gallery,
        };
    }
    return out;
}

const FEEDBACK = RAW_FEEDBACK.map(localize);

export default FEEDBACK;
