import { useEffect, useState } from "react";

const STORAGE_KEY = "checkout_coupon";

export default function useCoupon() {
  const [coupon, setCoupon] = useState(null);

  useEffect(() => {
    // Remove coupons cached by older builds. Discounts must be explicitly applied
    // by the customer during the current checkout.
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  const saveCoupon = (couponData) => {
    setCoupon(couponData);
  };

  const clearCoupon = () => {
    setCoupon(null);
  };

  return {
    coupon,
    saveCoupon,
    clearCoupon,
  };
}
