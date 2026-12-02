/**
 * GET /api/coa-manifest
 * Serves factory COA and independent laboratory records from D1.
 * The bundled manifests are an offline/local-preview fallback; production
 * should read the coa_records table.
 */
import { jsonResponse, handleOptions } from '../_utils/response.js';
import { cleanProductName, slugifyProductName } from '../_utils/product-slug.js';
import fallbackFactory from '../../content/coa-manifest.json' with { type: 'json' };
import fallbackLab from '../../content/coa-lab-reports.json' with { type: 'json' };

const fallbackCoas = [
  ...(fallbackFactory.coas || []),
  ...(fallbackLab.coas || []),
].map(coa => ({
  ...coa,
  reportType: coa.reportType || 'factory_coa',
  lab: coa.lab || null,
  labReportId: coa.labReportId || null,
  labResult: coa.labResult || null,
  claimEvidence: coa.claimEvidence !== false,
}));

const recordFromRow = (row) => ({
  id: row.id,
  source: row.source || 'image',
  productId: row.product_id || null,
  productName: row.live_name || row.product_name,
  productSlug: row.live_name ? slugifyProductName(cleanProductName(row.live_name)) : null,
  abbreviation: row.live_abbreviation || row.abbreviation || null,
  category: row.live_category || row.category || null,
  coaCode: row.coa_code,
  specSku: row.spec_sku || null,
  strength: row.strength,
  batch: row.batch,
  purityNote: row.purity_note,
  purity: row.purity,
  netContent: row.net_content,
  reported: row.reported,
  verified: row.verified === 1 || row.verified === true,
  catalogLinked: row.catalog_linked === 1 || row.catalog_linked === true,
  reportType: row.report_type || 'factory_coa',
  lab: row.lab || null,
  labReportId: row.lab_report_id || null,
  labResult: row.lab_result || null,
  claimEvidence: row.claim_evidence === 1 || row.claim_evidence === true,
  reviewReason: row.review_reason,
  title: row.title,
  url: row.url,
});

export async function onRequestOptions() {
  return handleOptions();
}

export async function onRequestGet({ request, env }) {
  let source = 'fallback';
  let coas = fallbackCoas;
  const productFilter = new URL(request.url).searchParams.get('product');

  if (env.DB) {
    try {
      const query = productFilter
        ? `SELECT
            c.id, c.source, c.product_id, c.product_name, c.abbreviation, c.category,
            c.coa_code, c.spec_sku, c.strength, c.batch, c.purity_note, c.purity, c.net_content,
            c.reported, c.verified, c.catalog_linked, c.report_type, c.lab,
            c.lab_report_id, c.lab_result, c.claim_evidence, c.review_reason,
            c.title, c.url,
            p.name AS live_name, p.abbreviation AS live_abbreviation, p.category AS live_category
         FROM coa_records c
         LEFT JOIN products p ON p.id = c.product_id
         WHERE c.product_id = ? AND c.is_available = 1
         ORDER BY c.sort_order ASC, c.strength ASC`
        : `SELECT
            c.id, c.source, c.product_id, c.product_name, c.abbreviation, c.category,
            c.coa_code, c.spec_sku, c.strength, c.batch, c.purity_note, c.purity, c.net_content,
            c.reported, c.verified, c.catalog_linked, c.report_type, c.lab,
            c.lab_report_id, c.lab_result, c.claim_evidence, c.review_reason,
            c.title, c.url,
            p.name AS live_name, p.abbreviation AS live_abbreviation, p.category AS live_category
         FROM coa_records c
         LEFT JOIN products p ON p.id = c.product_id
         WHERE c.is_available = 1
         ORDER BY c.sort_order ASC, c.product_name ASC, c.strength ASC`;
      const prepared = productFilter ? env.DB.prepare(query).bind(productFilter) : env.DB.prepare(query);
      const { results } = await prepared.all();

      if (Array.isArray(results)) {
        coas = results.map(recordFromRow);
        source = 'database';
      }
    } catch (err) {
      console.warn('[COA manifest] D1 unavailable, using bundled fallback:', err.message);
    }
  }

  if (productFilter) {
    coas = coas.filter(coa => coa.productId === productFilter);
  }

  return jsonResponse({ success: true, source, count: coas.length, coas }, 200, env);
}
