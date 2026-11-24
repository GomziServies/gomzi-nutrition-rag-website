// Mirrors the API's coupon pricing (src/helpers/coupon-pricing.js) so the checkout preview
// matches what the server charges. Each selected product can have its own discount %.

const FLAT_TYPES = new Set(["flat", "fixed", "rupees"]);
const idOf = (value) => (value == null ? "" : String(value?._id ?? value));
const round2 = (value) => Math.round((Number(value) || 0) * 100) / 100;

export function getCouponDiscount(coupon, lines) {
  if (!coupon) return 0;

  const rules = new Map(
    (Array.isArray(coupon.product_rules) ? coupon.product_rules : []).map((rule) => [
      idOf(rule.product_id),
      Number(rule.discount_percent) || 0,
    ]),
  );
  const applicable = new Set([
    ...(Array.isArray(coupon.applicable_products) ? coupon.applicable_products : []).map(idOf),
    ...rules.keys(),
  ]);
  const scoped = coupon.scope === "SPECIFIC_PRODUCTS" && applicable.size > 0;

  const eligible = lines.filter((line) => !scoped || applicable.has(idOf(line.product_id)));
  const eligibleTotal = eligible.reduce((sum, line) => sum + line.unit_price * line.quantity, 0);

  if (FLAT_TYPES.has(String(coupon.discount_type || "").toLowerCase())) {
    return round2(Math.min(Number(coupon.discount) || 0, eligibleTotal));
  }

  const fallbackPercent = Number(coupon.discount) || 0;
  return round2(
    eligible.reduce((sum, line) => {
      const id = idOf(line.product_id);
      const percent = rules.has(id) ? rules.get(id) : fallbackPercent;
      return sum + (line.unit_price * line.quantity * percent) / 100;
    }, 0),
  );
}
