// Mirrors the API's coupon pricing (src/helpers/coupon-pricing.js) so the checkout preview
// matches what the server charges. Each selected product can have its own discount.

const FLAT_TYPES = new Set(["flat", "fixed", "rupees"]);
const idOf = (value) => (value == null ? "" : String(value?._id ?? value));
const round2 = (value) => Math.round((Number(value) || 0) * 100) / 100;

export function getCouponDiscount(coupon, lines) {
  if (!coupon) return 0;

  const rules = new Map(
    (Array.isArray(coupon.product_discounts) ? coupon.product_discounts : []).map((rule) => [
      idOf(rule.product_id),
      rule,
    ]),
  );
  const applicable = new Set([
    ...(Array.isArray(coupon.applicable_products) ? coupon.applicable_products : []).map(idOf),
    ...rules.keys(),
  ]);
  const scoped = coupon.scope === "SPECIFIC_PRODUCTS" && applicable.size > 0;

  return round2(
    lines.reduce((sum, line) => {
      const id = idOf(line.product_id);
      if (scoped && !applicable.has(id)) return sum;

      const rule = rules.get(id);
      const type = String(rule?.discount_type || coupon.discount_type || "percent").toLowerCase();
      const value = Number(rule?.discount ?? coupon.discount) || 0;
      const lineTotal = line.unit_price * line.quantity;

      if (FLAT_TYPES.has(type)) {
        return sum + Math.min(value * Math.max(1, Number(line.quantity) || 1), lineTotal);
      }
      return sum + (lineTotal * value) / 100;
    }, 0),
  );
}
