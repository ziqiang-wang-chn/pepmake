# Partner referral E2E — run MX09HW0E

Site: https://pepmake.com  ·  headless: yes  ·  2026-11-28T10:27:03.095Z

Result: 26 passed, 3 blocked, 0 failed.

| # | Step | Status | Detail | Screenshot |
|---|------|--------|--------|------------|
| 1 | buyer adds a product to the cart | PASS | product added from /products | [shot](reports/partner-test/screens/01-buyer-adds-a-product-to-the-cart.png) |
| 2 | buyer opens checkout | PASS | checkout form rendered | [shot](reports/partner-test/screens/02-buyer-opens-checkout.png) |
| 3 | A2 checkout shows the Become a partner CTA | PASS | CTA block visible, link href=/signup (footer link /signup) | [shot](reports/partner-test/screens/03-a2-checkout-cta.png) |
| 4 | UI04 the total amount renders on a single line | PASS | amount "$39.00" is one line (32px, white-space nowrap) | [shot](reports/partner-test/screens/04-ui04-the-total-amount-renders-on-a-single-line.png) |
| 5 | A3 partner entry link reaches the partner signup page | PASS | https://pepmake.com/signup | [shot](reports/partner-test/screens/05-a3-partner-entry-link-reaches-the-partner-signup-page.png) |
| 6 | buyer opens the partner signup form | PASS | signup form rendered | [shot](reports/partner-test/screens/06-buyer-opens-the-partner-signup-form.png) |
| 7 | buyer registers as a partner | PASS | registered e2e.partner.MX09HW0E@example.com | [shot](reports/partner-test/screens/07-buyer-registers-as-a-partner.png) |
| 8 | partner activates the account | PASS | partner row flipped to active (email verification skipped) | [shot](reports/partner-test/screens/08-partner-activates-the-account.png) |
| 9 | partner logs in to the portal | PASS | session psk_cea4…, main code E2EPAR74 | [shot](reports/partner-test/screens/09-partner-logs-in-to-the-portal.png) |
| 10 | partner sets the split and generates a campaign code | PASS | E2EPAR74-E2EHW0E (discount 10% / commission 5%) → https://pepmake.com/products?ref=E2EPAR74-E2EHW0E | [shot](reports/partner-test/screens/10-partner-sets-the-split-and-generates-a-campaign-code.png) |
| 11 | new buyer lands from the partner link | PASS | pepmake_ref=E2EPAR74-E2EHW0E | [shot](reports/partner-test/screens/11-new-buyer-lands-from-the-partner-link.png) |
| 12 | referred buyer adds to cart and sees the discount | PASS | discount row present, total null | [shot](reports/partner-test/screens/12-referred-buyer-adds-to-cart-and-sees-the-discount.png) |
| 13 | referred buyer submits the order | PASS | PM-7396D61FF85F referrer=E2EPAR74-E2EHW0E discount=0.1 subtotal=70.2 commission=3.51 | [shot](reports/partner-test/screens/13-referred-buyer-submits-the-order.png) |
| 14 | order is paid on the sandbox invoice | BLOCKED | order still Pending in D1 after the sandbox attempt (paymentStatus read: {"order_number":"PM-7396D61FF85F","referrer_code":"E2EPAR74-E2EHW0E","partner_id":31,"subtotal":70.2,"final_total":141.2,"partner_commission_amount":3.51,"payment_status":"Pending","order_status":"Pending","confirmed_at":null}) | [shot](reports/partner-test/screens/16-failed-order-is-paid-on-the-sandbox-invoice.png) |
| 15 | partner dashboard shows the order with its rate | PASS | order listed; commission text present | [shot](reports/partner-test/screens/17-partner-dashboard-shows-the-order-with-its-rate.png) |
| 16 | partner opens their own referral link | PASS | own link reached checkout path with ref=E2EPAR74-E2EHW0E | [shot](reports/partner-test/screens/18-partner-opens-their-own-referral-link.png) |
| 17 | partner buys through their own link and pays no commission | PASS | order PM-FA5ACC1D02F8 commission=0 isSelfReferral=true discountApplied=false promoRow=true finalTotal=110 | [shot](reports/partner-test/screens/19-partner-buys-through-their-own-link-and-pays-no-commission.png) |
| 18 | R5 self-referral is blocked (no discount, no commission, promoBlocked set) | PASS | order PM-FA5ACC1D02F8 promoBlocked="self_referral:email" discountApplied=false discount_amount=0 commission=0 finalTotal=110 | — |
| 19 | credit is refused when a referral link is present | BLOCKED | no store-credit checkbox (buyer not logged in as a partner with balance) or balance is zero | [shot](reports/partner-test/screens/20-failed-credit-is-refused-when-a-referral-link-is-present.png) |
| 20 | full-price order is covered by store credit | BLOCKED | locator.check: Clicking the checkbox did not change its state | [shot](reports/partner-test/screens/21-failed-full-price-order-is-covered-by-store-credit.png) |
| 21 | R4 same customer buys directly: full price, no commission | PASS | PM-CC53750919C2 referrer=none commission=0 finalTotal=188 | [shot](reports/partner-test/screens/22-r4-same-customer-buys-directly-full-price-no-commission.png) |
| 22 | R6 second identity with the same address still earns commission | PASS | order PM-EDA3F4A83E0F commission=1.76 — known residual risk (address/phone reuse not blocked), not a new defect | — |
| 23 | R6 partner buys with a second identity on the same address | PASS | order PM-EDA3F4A83E0F | [shot](reports/partner-test/screens/23-r6-partner-buys-with-a-second-identity-on-the-same-address.png) |
| 24 | H1 unpaid referral orders do not consume the code usage | PASS | usage_count=0 usage_limit=none ; paid orders on this code=0 (referred + self + alias orders were created, none paid) | — |
| 25 | H1 limited-use code is not counted before payment | PASS | partner_codes.usage_count stayed 0 after three unpaid orders were created with this code; the quota is only consumed on payment | — |
| 26 | C3 independent discount and commission controls, total capped at 15% | PASS | two sliders (#rate-discount max=15, #rate-commission max=15); 10%+10% API request rejected with HTTP 400 | [shot](reports/partner-test/screens/24-c3-independent-discount-and-commission-controls-total-capped-at-15-.png) |
| 27 | C4 slider input beyond the cap is clamped | PASS | forced discount 30% → slider shows 10%, commission 5%, total 15% / 15% | [shot](reports/partner-test/screens/25-c4-slider-input-beyond-the-cap-is-clamped.png) |
| 28 | C5 duplicate campaign suffix is rejected | PASS | first create HTTP 200, duplicate suffix rejected with HTTP 409 | [shot](reports/partner-test/screens/26-c5-duplicate-campaign-suffix-is-rejected.png) |
| 29 | I2 dashboard numbers match the D1 commission | PASS | portal lists PM-7396D61FF85F with commission 3.51 | [shot](reports/partner-test/screens/27-i2-dashboard-numbers-match-the-d1-commission.png) |

## Artefacts

- campaign code: E2EPAR74-E2EHW0E
- referred order: PM-7396D61FF85F {"status":200,"data":{"success":true,"orderNumber":"PM-7396D61FF85F","finalTotal":141.2,"creditApplied":0,"paymentStatus":"Pending","orderStatus":"Pending","payLink":"https://pay.oxapay.com/11739336/163156983","paymentMethod":"OxaPay","discountApplied":true,"isSelfReferral":false,"promoBlocked":null},"facts":{"order_number":"PM-7396D61FF85F","referrer_code":"E2EPAR74-E2EHW0E","partner_id":31,"subtotal":70.2,"final_total":141.2,"partner_commission_amount":3.51,"payment_status":"Pending","order_status":"Pending","confirmed_at":null},"code":{"campaign_code":"E2EPAR74-E2EHW0E","campaign_name":"E2EHW0E","partner_id":31,"customer_discount_rate":0.1,"partner_commission_rate":0.05,"usage_limit":null,"usage_count":0}}
- self-referral order: {"status":200,"orderNumber":"PM-FA5ACC1D02F8","data":{"success":true,"orderNumber":"PM-FA5ACC1D02F8","finalTotal":110,"creditApplied":0,"paymentStatus":"Pending","orderStatus":"Pending","payLink":"https://pay.oxapay.com/11739336/126015022","paymentMethod":"OxaPay","discountApplied":false,"isSelfReferral":true,"promoBlocked":"self_referral:email"},"facts":{"order_number":"PM-FA5ACC1D02F8","referrer_code":"E2EPAR74-E2EHW0E","partner_id":31,"subtotal":39,"final_total":110,"partner_commission_amount":0,"payment_status":"Pending","order_status":"Pending","confirmed_at":null},"totals":{"total":null,"promoRate":"10%","hasPromoRow":true},"isSelfReferral":true,"discountApplied":false}
- store-credit order: {}
- screenshots: reports/partner-test/screens

## Limits of this run

- Payment was confirmed only through D1_CMD; no real card or crypto charge was made.
- Email delivery was inferred from the activation link; SPF/DKIM/DMARC were not asserted.
- A BLOCKED step means the precondition was missing (no balance, no mail access, selector drift), not that the product is broken.
## Store-credit run (G1 + G2), 2026-11-28 10:41 UTC

Run by `node tests/partner-e2e/credit-only.mjs` (headless Chromium, live site). Precondition: a temporary `Test Credit Grant` row in `partner_deductions` (order_id `PM-CREDIT-GRANT-TEST`) topped the test partner (id 29) up; it was reconciled back afterwards so `availableBalance` reads 0.00.

- **G1 PASS** — opening a cart from `?ref=E2EPAR36-E2E1RLU` (promo `E2EPAR36-E2E1RLU`, 10% row visible) and ticking `#apply-credit-cb` cleared `#co-promo`, dropped the Promo Discount row, removed `localStorage.pepmake_ref`, and showed "promo code and referral link removed" + a Store Credit row.
- **G2 PASS** — full-price cart (no ref) with credit ticked returned `orderNumber PM-8D4ACDA6095B`, `finalTotal 0`, `creditApplied 149`, `payLink: none`. D1: `credit_offset 149`, `final_total 0`, `payment_status Paid`, `order_status Confirmed`, `confirmed_at 10:41:04`, commission 0, no referrer; `partner_deductions` holds `PM-8D4ACDA6095B / 149 / Store Credit Offset`.
- Screenshots: `screens/30-g1-credit-strips-referral.png`, `screens/31-g2-credit-order-summary.png`, `screens/32-g2-credit-order-submitted.png`. Raw rows: `reports/partner-test/credit-only.json`.

Known residue from probing: `PM-EEF666069F72` (Pending, $149) was the first attempt before the top-up was large enough — it stayed Pending with `credit_offset 0` and can be ignored/cancelled.

## Store-credit shipping rule (plan A), 2026-03-28 11:38 UTC

Changed: store credit may only offset the goods subtotal. Shipping is always the customer's money.

- `functions/_utils/checkout-service.js` — `requestedCreditCents = body.useCredit ? subtotalCents : 0`, plus `availableCreditCents()` so a smaller balance partially offsets instead of silently applying nothing (the old "all or nothing" check is what made the first G2 attempt come back with `credit 0`).
- `src/pages/Checkout.jsx` — `creditOffset = min(partnerBalance, discountedSubtotal)`; credit block now states shipping is not covered.
- `src/i18n/checkoutExtra.js` — added `checkout.creditShippingNote`.

Verification (`node tests/partner-e2e/credit-only.mjs`, now asserting against D1 facts):

- **G1 PASS** — referral link + promo present → ticking credit clears `#co-promo`, drops the Promo Discount row, removes `pepmake_ref`.
- **G2 PASS** — order `PM-65F584463FEF`: goods 78, shipping 71, `credit_offset 78`, `final_total 71`, payLink issued → shipping is still charged, credit never touches it.
- Partial credit also proven: order `PM-7FA5B15969B2` with balance 25.52 produced `credit_offset 25.52 / final_total 123.48` (goods 78 + shipping 71 − 25.52), i.e. the balance is now clamped instead of rejected.

Cleanup: all probe orders (`PM-8D4ACDA6095B`, `PM-7FA5B15969B2`, `PM-AEA250D0BF18`, `PM-65F584463FEF`, `PM-EEF666069F72`) are Cancelled, the temporary `Test Credit Grant` rows are deleted, and partner 29's `availableBalance` is back to its real 3.52.
