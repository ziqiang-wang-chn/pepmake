/**
 * Polls D1 until the handed-off order is paid, then reports the numbers the
 * partner tests depend on (usage_count, commission, available balance).
 *
 *   node tests/partner-e2e/verify-payment.mjs            # uses payment-handoff.json
 *   node tests/partner-e2e/verify-payment.mjs PM-XXXX    # explicit order
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ORDER = process.env.ORDER_NUMBER || process.argv[2] || (() => {
  try {
    return JSON.parse(fs.readFileSync(path.resolve('reports/partner-test/payment-handoff.json'), 'utf8')).orderNumber;
  } catch { return null; }
})();

const WAIT_MS = Number(process.env.WAIT_MS || 180000);

function d1(sql) {
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    const run = spawnSync('npx wrangler d1 execute pepmake-db --remote --json --command ' + JSON.stringify(sql), { shell: true, encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
    const out = (run.stdout || '') + (run.stderr || '');
    const start = out.indexOf('[');
    if (start >= 0) {
      try {
        const parsed = JSON.parse(out.slice(start));
        const first = Array.isArray(parsed) ? parsed[0] : parsed;
        if (first && first.success !== false) return first.results || [];
      } catch { /* retry */ }
    }
    const until = Date.now() + 4000 * attempt;
    while (Date.now() < until) { /* spin */ }
  }
  return null;
}

function q(value) {
  return "'" + String(value).replace(/'/g, "''") + "'";
}

if (!ORDER) {
  console.error('No order number. Pass one or run make-payable-order.mjs first.');
  process.exit(1);
}

const deadline = Date.now() + WAIT_MS;
let rows = null;
let lastStatus = null;
while (Date.now() < deadline) {
  rows = d1(`SELECT order_number, referrer_code, partner_id, subtotal, discount_amount, final_total, partner_commission_amount, payment_status, order_status, confirmed_at, payment_id FROM orders WHERE order_number=${q(ORDER)}`);
  lastStatus = rows && rows[0] ? rows[0].payment_status : null;
  console.log(new Date().toISOString() + '  ' + ORDER + ' → ' + lastStatus);
  if (lastStatus === 'Paid') break;
  await new Promise((r) => setTimeout(r, 6000));
}

if (!rows || !rows.length) {
  console.error('Order not found in D1.');
  process.exit(1);
}

const order = rows[0];
const code = order.referrer_code
  ? (d1(`SELECT campaign_code, customer_discount_rate, partner_commission_rate, usage_limit, usage_count FROM partner_codes WHERE campaign_code=${q(order.referrer_code)}`) || [])[0]
  : null;
const partner = order.partner_id
  ? (d1(`SELECT p.id, p.email, (SELECT ROUND(SUM(o.partner_commission_amount), 2) FROM orders o WHERE o.partner_id = p.id AND o.payment_status IN ('Paid','Completed','Shipped')) AS earned, (SELECT ROUND(SUM(d.amount), 2) FROM partner_deductions d WHERE d.partner_id = p.id) AS deducted FROM partners p WHERE p.id = ${Number(order.partner_id)}`) || [])[0]
  : null;

const summary = {
  order,
  code,
  partner,
  balance: partner ? Number((Number(partner.earned || 0) - Number(partner.deducted || 0)).toFixed(2)) : null,
  paid: order.payment_status === 'Paid',
};
console.log(JSON.stringify(summary, null, 2));
fs.writeFileSync(path.resolve('reports/partner-test/payment-verified.json'), JSON.stringify(summary, null, 2));
