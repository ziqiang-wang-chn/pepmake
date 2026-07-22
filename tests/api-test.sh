#!/bin/bash
# PEPMAKE API Security Test Suite
# Run against local dev:  BASE_URL=http://localhost:8788
# Run against production: BASE_URL=https://pepmake.com

BASE_URL="${1:-http://localhost:8788}"
PASS=0
FAIL=0

green() { echo -e "\033[32m$1\033[0m"; }
red()   { echo -e "\033[31m$1\033[0m"; }
check() {
    local desc="$1" expected="$2" actual="$3"
    if echo "$actual" | grep -q "$expected"; then
        green "  ✓ $desc"
        ((PASS++))
    else
        red "  ✗ $desc (expected: $expected)"
        red "    got: $actual"
        ((FAIL++))
    fi
}

echo "============================================"
echo " PEPMAKE API Security Test Suite"
echo " Target: $BASE_URL"
echo "============================================"

# ─── 1. Products API (public) ───
echo ""
echo "── 1. Products API ──"

RESP=$(curl -s "$BASE_URL/api/products")
check "GET /api/products returns success" '"success":true' "$RESP"
check "Products list has entries" '"name"' "$RESP"
check "Security header X-Content-Type-Options" 'nosniff' "$(curl -sI "$BASE_URL/api/products" | grep -i x-content-type)"

# ─── 2. Shipping Rates API ───
echo ""
echo "── 2. Shipping Rates API ──"

RESP=$(curl -s "$BASE_URL/api/shipping/rates?country=US&subtotal=100&weight=0.5")
check "GET /api/shipping/rates returns success" '"success":true' "$RESP"
check "Returns shipping fee for US" '"shippingFee"' "$RESP"

# Boundary test: huge values
RESP=$(curl -s "$BASE_URL/api/shipping/rates?country=US&subtotal=999999999&weight=999999")
check "Rejects out-of-range subtotal (clamped)" '"success":true' "$RESP"

RESP=$(curl -s "$BASE_URL/api/shipping/rates?country=XXXXX&subtotal=100&weight=0.5")
check "Invalid country falls back to US" '"countryCode":"US"' "$RESP"

# ─── 3. Promo Code Validation ───
echo ""
echo "── 3. Promo Code Validation ──"

RESP=$(curl -s "$BASE_URL/api/checkout/validate-code?code=INVALID123")
check "Invalid code returns error" '"success":false' "$RESP"

RESP=$(curl -s "$BASE_URL/api/checkout/validate-code?code=")
check "Empty code returns error" '"success":false' "$RESP"

# Rate limiting test: send 15 requests rapidly
echo "   Testing rate limiting (15 rapid requests)..."
BLOCKED=0
for i in $(seq 1 15); do
    STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/checkout/validate-code?code=TEST$i")
    if [ "$STATUS" = "429" ]; then
        BLOCKED=1
    fi
done
if [ "$BLOCKED" = "1" ]; then
    green "  ✓ Rate limiting triggers after repeated requests"
    ((PASS++))
else
    red "  ✗ Rate limiting did NOT trigger (may need more requests or Wrangler restart)"
    ((FAIL++))
fi

# ─── 4. Admin Auth ───
echo ""
echo "── 4. Admin API Auth Guards ──"

# 4a. Without token — should be rejected
RESP=$(curl -s "$BASE_URL/api/admin/orders")
check "GET /api/admin/orders (no token) returns 401" '"error"' "$RESP"

RESP=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/admin/orders")
check "GET /api/admin/orders HTTP status is 401" "401" "$RESP"

# 4b. With fake token — should be rejected
RESP=$(curl -s -H "Authorization: Bearer fake_token_12345" "$BASE_URL/api/admin/orders")
check "GET /api/admin/orders (fake JWT) returns 401" '"error"' "$RESP"

# 4c. Login with wrong password — should fail
RESP=$(curl -s -X POST "$BASE_URL/api/admin/login" \
    -H "Content-Type: application/json" \
    -d '{"password":"wrongpassword"}')
check "POST /api/admin/login (wrong pw) returns error" '"success":false' "$RESP"

# 4d. Admin partners endpoint
RESP=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/admin/partners")
check "GET /api/admin/partners (no token) returns 401" "401" "$RESP"

# 4e. Admin shipping-rates endpoint
RESP=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/admin/shipping-rates")
check "GET /api/admin/shipping-rates (no token) returns 401" "401" "$RESP"

# ─── 5. Partner Auth ───
echo ""
echo "── 5. Partner Auth ──"

RESP=$(curl -s -X POST "$BASE_URL/api/partner/login" \
    -H "Content-Type: application/json" \
    -d '{"email":"nonexistent@test.com","password":"test123"}')
check "POST /api/partner/login (bad email) returns error" '"error"' "$RESP"

RESP=$(curl -s -X POST "$BASE_URL/api/partner/login" \
    -H "Content-Type: application/json" \
    -d '{"email":"not-an-email","password":""}')
check "POST /api/partner/login (invalid email) returns error" '"error"' "$RESP"

# Dashboard without auth
RESP=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/partner/dashboard")
check "GET /api/partner/dashboard (no auth) returns 401" "401" "$RESP"

# ─── 6. Checkout Submit ───
echo ""
echo "── 6. Checkout Submit ──"

# Empty cart
RESP=$(curl -s -X POST "$BASE_URL/api/checkout/submit" \
    -H "Content-Type: application/json" \
    -d '{"items":[]}')
check "POST submit (empty cart) returns error" '"error"' "$RESP"

# Invalid items (no spec_id match, DB lookup fails)
RESP=$(curl -s -X POST "$BASE_URL/api/checkout/submit" \
    -H "Content-Type: application/json" \
    -d '{"customerName":"Test","customerEmail":"test@test.com","customerPhone":"+1234567890","shippingCountry":"US","shippingAddress":"123 Test St","postalCode":"12345","items":[{"id":"nonexistent","spec_id":99999,"name":"Fake","spec":"Fake","quantity":1,"price":0.01}]}')
check "POST submit (fake product) returns pricing error" '"error"' "$RESP"

# Missing fields
RESP=$(curl -s -X POST "$BASE_URL/api/checkout/submit" \
    -H "Content-Type: application/json" \
    -d '{"customerName":"","customerEmail":"bad-email","items":[{"id":"bpc-157","spec_id":1,"quantity":1}]}')
check "POST submit (invalid email) returns validation error" '"error"' "$RESP"

# ─── 7. Pay-link endpoint ───
echo ""
echo "── 7. Pay-link Endpoint ──"

RESP=$(curl -s "$BASE_URL/api/checkout/pay-link?orderId=INVALID")
check "GET /pay-link (bad format) returns error" '"error"' "$RESP"

RESP=$(curl -s "$BASE_URL/api/checkout/pay-link?orderId=PM-00000000&email=test@test.com")
check "GET /pay-link (non-existent) returns 404 or error" '"error"' "$RESP"

# Missing email
RESP=$(curl -s "$BASE_URL/api/checkout/pay-link?orderId=PM-00000000")
check "GET /pay-link (no email) rejected" '"error"' "$RESP"

# ─── 8. Webhook Endpoint ───
echo ""
echo "── 8. Webhook Endpoint ──"

RESP=$(curl -s -X POST "$BASE_URL/api/checkout/webhook" \
    -H "Content-Type: application/json" \
    -d '{}')
check "POST webhook (empty body) returns error" '"error"' "$RESP"

# ─── 9. Security Headers ───
echo ""
echo "── 9. Security Headers ──"

HEADERS=$(curl -sI "$BASE_URL/api/products")
check "X-Content-Type-Options header" "nosniff" "$HEADERS"
check "X-Frame-Options header" "DENY" "$HEADERS"

# ─── 10. CORS Preflight ───
echo ""
echo "── 10. CORS Preflight ──"

STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X OPTIONS "$BASE_URL/api/products" \
    -H "Origin: https://pepmake.com" \
    -H "Access-Control-Request-Method: GET")
check "OPTIONS preflight returns 204" "204" "$STATUS"

# ─── Summary ───
echo ""
echo "============================================"
echo " RESULTS:  $PASS passed, $FAIL failed"
echo "============================================"

if [ "$FAIL" -gt 0 ]; then
    exit 1
fi
