// ---------------------------------------------------------------------------
// Customer feedback shown on /feedback (nav label: Blog).
//
// One entry = one short note a customer actually wrote, paired with the
// screenshot it came from. The page renders nothing but the empty state while
// this array is empty, so it is safe to ship ahead of content.
//
// ENTRY SHAPE
// {
//   id: 'fb-001',
//   date: '2026-11-20',            // ISO date the message was sent — never invent one
//   country: 'BR',                 // ISO-3166 alpha-2, optional
//   product: 'Retatrutide 10mg',   // what the note refers to, optional
//   source: 'whatsapp',            // whatsapp | telegram | email | other
//   quote: { en: '...', es: '...' },
//   base: 'feedback-001',          // image base name, files below
//   w: 1080, h: 1920,              // intrinsic size of the -1440 webp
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
//     --mask feedback-masks.json
// It auto-orients, strips EXIF/GPS, pixelates whatever the mask file marks and
// writes feedback-XXX-{480,960,1440}.webp.
//
// CONTENT RULES — do not break these:
//   * Ask the customer before publishing the screenshot; a note is not consent.
//   * Mask names, phone numbers, avatars, order and tracking numbers. A mask
//     file is required, not optional — chat screenshots always carry an ID.
//   * Keep to service, dispatch, packaging, testing and settlement topics.
//     No efficacy, dosing or medical-outcome claims: this is a research-use
//     catalogue, and a customer quote does not change that.
//   * Quote in the customer's own words. Translate, do not embellish.
// ---------------------------------------------------------------------------

const FEEDBACK = [];

export default FEEDBACK;
