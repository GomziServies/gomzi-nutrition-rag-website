import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { getOrdersApi, cancelOrderApi } from "../../../api/order.api";
import { Link } from "react-router-dom";
import { OrderListSkeleton } from "../../../component/common/LoadingSkeletons";

import { GymAccessOffer } from "../../../component/common/GymAccessOffer";
import { getProductImageUrl } from "../../../data/homeProducts";

function OrdersSection() {
  const [orders, setOrders] = useState([]);
  const [openOrder, setOpenOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState(null);

  async function loadOrders() {
    try {
      setError("");
      const response = await getOrdersApi();
      setOrders(response.data.data || []);
    } catch {
      setError("We couldn't load your orders. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCancelOrder(orderId) {
    if (!window.confirm("Are you sure you want to cancel this order?")) return;
    try {
      setCancellingId(orderId);
      await cancelOrderApi({ order_id: orderId, reason: "Cancelled by Customer" });
      await loadOrders();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to cancel order. Please contact support.");
    } finally {
      setCancellingId(null);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  const toggleOrder = (id) => {
    setOpenOrder(openOrder === id ? null : id);
  };

  return (
    <div>
      <h2 className="text-2xl md:text-xl sm:text-2xl font-bold mb-6">My Orders</h2>

      <div className="space-y-6">
        {loading ? (
          <OrderListSkeleton />
        ) : error ? (
          <div role="alert" className="site-surface p-10 text-center">
            <p className="text-text-light">{error}</p>
            <button type="button" onClick={() => { setLoading(true); loadOrders(); }} className="site-button mt-5">Try again</button>
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white rounded-3xl border border-border p-10 text-center">
            <div className="text-6xl mb-4">🛍️</div>

            <h2 className="text-2xl font-bold text-gray-800 mb-2">
              No Orders Found
            </h2>

            <p className="text-gray-500 mb-6">
              You haven't placed any orders yet. Start shopping and discover our
              amazing products.
            </p>

            <Link
              to="/gomzi-supplement"
              className="bg-primary text-white px-6 py-3 rounded-xl font-semibold hover:bg-hover transition"
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          <>
            {orders.map((order, index) => {
              const isOpen = openOrder === order._id;
              const isCancelled =
                order.status === "CANCELLED" ||
                order.user_meal_product?.shiprocket?.current_status === "CANCELLED" ||
                order.user_meal_product?.tracking?.some((t) => t.shipment_status === "CANCELLED");
              const isDispatched = order.user_meal_product?.tracking?.some((t) =>
                ["SHIPPED", "DISPATCHED", "OUT FOR DELIVERY", "DELIVERED"].includes(t.shipment_status)
              );
              const canCancel = !isCancelled && !isDispatched && order.status !== "CANCELLED";

              return (
                <div
                  key={index}
                  className="bg-white rounded-2xl md:rounded-3xl shadow-sm hover:shadow-md border border-border overflow-hidden transition-all duration-300"
                >
                  {order.status === "SUCCESS" && order.notes?.gym_access_offer && <div className="px-5"><GymAccessOffer offer={order.notes.gym_access_offer} confirmed /></div>}

                  {/* HEADER */}
                  <button
                    type="button"
                    onClick={() => toggleOrder(order._id)}
                    aria-expanded={isOpen}
                    aria-controls={`order-${order._id}`}
                    className="w-full cursor-pointer p-6 text-left hover:bg-gray-50 transition"
                  >
                    <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-5">
                      {/* LEFT */}
                      <div>
                        <h2 className="text-lg md:text-xl font-bold text-black">
                          #{order.receipt_id}
                        </h2>

                        <p className="text-xs md:text-sm text-gray-500 mt-1">
                          {new Date(order.createdAt).toLocaleString()}
                        </p>

                        <div className="flex gap-3 mt-4 flex-wrap">
                          {order.CART?.slice(0, 2).map((item, itemIndex) => (
                            <div
                              key={`${order._id}-${itemIndex}`}
                              className="bg-gray-100 px-3 py-1.5 rounded-full text-xs md:text-sm font-medium"
                            >
                              {order.multiple_items?.[itemIndex]?.notes?.product_name || item?.name || "Product"}
                            </div>
                          ))}

                          {order.CART?.length > 2 && (
                            <div className="bg-primary text-white px-4 py-2 rounded-full text-sm">
                              +{order.CART.length - 2} more
                            </div>
                          )}
                        </div>
                      </div>

                      {/* RIGHT */}
                      <div className="flex items-center justify-between sm:justify-end gap-4 w-full xl:w-auto">
                        {/* TOTAL */}
                        <div className="text-right">
                          <p className="text-gray-500 text-sm">Total</p>

                          <h3 className="text-xl md:text-2xl font-bold">
                            ₹{order.amount.toLocaleString()}
                          </h3>
                        </div>

                        {/* STATUS */}
                        <div>
                          <span
                            className={`px-3 py-1.5 rounded-full text-xs md:text-sm font-semibold ${
                              isCancelled
                                ? "bg-red-100 text-red-700"
                                : order.status === "SUCCESS"
                                ? "bg-green-100 text-green-700"
                                : "bg-yellow-100 text-yellow-700"
                            }`}
                          >
                            {isCancelled
                              ? "Cancelled"
                              : order.purchase_mode === "Cash On Delivery" && order.status === "SUCCESS"
                              ? "Placed · Pay on delivery"
                              : order.status}
                          </span>
                        </div>

                        {/* ICON */}
                        <div>
                          {isOpen ? (
                            <ChevronUp size={28} />
                          ) : (
                            <ChevronDown size={28} />
                          )}
                        </div>
                      </div>
                    </div>
                  </button>

                  {/* EXPANDED CONTENT */}
                  <div
                    id={`order-${order._id}`}
                    className={`transition-all duration-500 overflow-hidden ${
                      isOpen
                        ? "max-h-[2000px] opacity-100"
                        : "max-h-0 opacity-0"
                    }`}
                  >
                    <div className="border-t border-border p-4 md:p-6">
                      {/* PRODUCTS */}
                      <div>
                        <h3 className="text-xl font-bold mb-5">Products</h3>

                        <div className="space-y-4">
                          {order.CART?.map((item, index) => {
                            const matchedItem = order.multiple_items?.[index];
                            const variation = item?.variations?.find((entry) => String(entry._id) === String(matchedItem?.notes?.variation_id));
                            const productImage = getProductImageUrl(variation?.displayImages?.[0] || item?.displayImages?.[0]);

                            return (
                              <div
                                key={`${order._id}-${index}`}
                                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gray-50 rounded-2xl p-4"
                              >
                                <div className="flex items-center gap-4">
                                  {/* IMAGE */}
                                  <img
                                    src={productImage}
                                    alt={matchedItem?.notes?.product_name || item?.name || "Product"}
                                    className="w-14 h-14 md:w-16 md:h-16 rounded-xl bg-white object-contain"
                                    onError={(event) => {
                                      if (!event.currentTarget.src.endsWith("/images/product-placeholder.webp")) {
                                        event.currentTarget.src = "/images/product-placeholder.webp";
                                      }
                                    }}
                                  />

                                  <div>
                                    <h4 className="font-semibold text-sm md:text-base">
                                      {matchedItem?.notes?.product_name || [item?.name || "Product", variation?.name].filter(Boolean).join(" - ")}
                                    </h4>

                                    <p className="text-xs md:text-sm text-gray-500">
                                      Quantity: {matchedItem?.quantity || 1}
                                    </p>
                                  </div>
                                </div>

                                <h3 className="text-lg md:text-xl font-bold">
                                  ₹{Number(matchedItem?.amount ?? item?.price ?? 0).toLocaleString()}
                                </h3>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* ORDER DETAILS */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
                        <div className="bg-primary text-white rounded-2xl p-5">
                          <p className="text-gray-400 text-sm">Total Amount</p>

                          <h3 className="text-xl sm:text-2xl font-bold mt-2">
                            ₹{order.amount.toLocaleString()}
                          </h3>
                        </div>

                        <div className="bg-gray-50 rounded-2xl p-4">
                          <p className="text-gray-500 text-sm">
                            Payment Method
                          </p>

                          <h3 className="font-bold text-lg mt-2">
                            {order.purchase_mode}
                          </h3>
                        </div>

                        <div className="bg-gray-50 rounded-2xl p-4">
                          <p className="text-gray-500 text-sm">Order Status</p>

                          <h3 className={`font-bold text-lg mt-2 ${isCancelled ? "text-red-600" : "text-primary"}`}>
                            {isCancelled
                              ? "CANCELLED"
                              : order.user_meal_product?.tracking?.filter((entry) => entry.status !== false).at(-1)?.shipment_status ||
                                (order.status === "SUCCESS" ? "PLACED" : order.status)}
                          </h3>
                        </div>
                      </div>

                      {/* ADDRESS */}
                      <div className="mt-8 bg-gray-50 rounded-2xl p-4">
                        <h3 className="font-bold text-lg mb-3">
                          Shipping Address
                        </h3>

                        <p className="text-gray-600 leading-7">
                          {order.notes?.address_line_1},{" "}
                          {order.notes?.address_line_2}, {order.notes?.city},{" "}
                          {order.notes?.state} - {order.notes?.pin_code},{" "}
                          {order.notes?.country}
                        </p>
                      </div>

                      {/* TRACKER / CANCELLED STATE */}
                      <div className="mt-10">
                        {isCancelled ? (
                          <div className="bg-red-50 border border-red-200 rounded-2xl p-6">
                            <div className="flex items-start gap-4">
                              <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center font-bold text-xl flex-shrink-0">
                                ✕
                              </div>
                              <div className="flex-1">
                                <h4 className="font-bold text-red-800 text-base md:text-lg">
                                  This order has been cancelled
                                </h4>
                                <p className="text-red-600 text-sm mt-1 leading-relaxed">
                                  {order.purchase_mode === "Cash On Delivery"
                                    ? "Your order and courier dispatch have been cancelled. No payment was collected."
                                    : "Your order and courier dispatch have been cancelled. If your payment was deducted online, the refund will be credited to your original payment method in 3–5 working days."}
                                </p>
                                {order.notes?.cancelled_reason && (
                                  <p className="text-xs text-red-500 mt-2 font-medium">
                                    Reason: {order.notes.cancelled_reason}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
                              <h3 className="text-xl font-bold">
                                Order Tracking
                              </h3>
                              <div className="flex items-center gap-2 flex-wrap">
                                {(order.user_meal_product?.shiprocket?.courier_name || order.notes?.courier_name) && (
                                  <span className="bg-blue-50 text-blue-700 border border-blue-200 text-xs px-3 py-1 rounded-full font-medium">
                                    Courier: {order.user_meal_product?.shiprocket?.courier_name || order.notes?.courier_name}
                                  </span>
                                )}
                                {(order.user_meal_product?.shiprocket?.awb_code || order.notes?.awb_code) && (
                                  <span className="bg-gray-100 text-gray-700 text-xs px-3 py-1 rounded-full font-mono font-medium">
                                    AWB: {order.user_meal_product?.shiprocket?.awb_code || order.notes?.awb_code}
                                  </span>
                                )}
                                {(order.user_meal_product?.shiprocket?.tracking_url || order.notes?.tracking_url || order.user_meal_product?.shiprocket?.awb_code || order.notes?.awb_code) && (
                                  <a
                                    href={order.user_meal_product?.shiprocket?.tracking_url || order.notes?.tracking_url || `https://shiprocket.co/tracking/${order.user_meal_product?.shiprocket?.awb_code || order.notes?.awb_code}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1.5 bg-primary text-white text-xs px-3.5 py-1.5 rounded-full font-medium hover:bg-hover transition shadow-sm"
                                  >
                                    <span>Track Courier Live</span>
                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                                  </a>
                                )}
                                {canCancel && (
                                  <button
                                    type="button"
                                    disabled={cancellingId === order._id}
                                    onClick={() => handleCancelOrder(order._id)}
                                    className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-full font-medium text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 transition"
                                  >
                                    {cancellingId === order._id ? "Cancelling..." : "Cancel Order"}
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className="overflow-x-auto pb-3 scrollbar-hide">
                            <div className="flex min-w-[620px] items-center justify-between relative">
                              <div className="absolute top-5 left-0 w-full h-1 bg-gray-200"></div>
                              {(() => {
                                const trackingSteps = [
                                  "PLACED",
                                  "CONFIRMED",
                                  "SHIPPED",
                                  "OUT FOR DELIVERY",
                                  "DELIVERED",
                                ];
                                const trackingList = order.user_meal_product?.tracking || [];
                                const highestIndex = Math.max(
                                  -1,
                                  ...trackingList.map((t) => {
                                    const statusName = t.shipment_status === 'DISPATCHED' ? 'SHIPPED' : t.shipment_status;
                                    return trackingSteps.indexOf(statusName);
                                  })
                                );

                                return (
                                  <>
                                    {highestIndex >= 0 && (
                                      <div
                                        className="absolute top-5 left-0 h-1 bg-green-500 transition-all duration-300"
                                        style={{
                                          width: `${(highestIndex / (trackingSteps.length - 1)) * 100}%`,
                                        }}
                                      ></div>
                                    )}
                                    {trackingSteps.map((step, index) => {
                                      const completed =
                                        highestIndex >= index ||
                                        trackingList.some(
                                          (t) =>
                                            t.shipment_status === step ||
                                            (step === "SHIPPED" && t.shipment_status === "DISPATCHED")
                                        );

                                      return (
                                        <div
                                          key={index}
                                          className="relative z-10 flex flex-col items-center flex-1"
                                        >
                                          <div
                                            className={`w-12 h-12 rounded-full flex items-center justify-center font-bold border-4 transition-all duration-200 ${
                                              completed
                                                ? "bg-green-500 border-green-500 text-white"
                                                : "bg-white border-gray-300 text-gray-400"
                                            }`}
                                          >
                                            ✓
                                          </div>

                                          <p
                                            className={`mt-3 text-sm text-center font-semibold ${
                                              completed ? "text-black" : "text-gray-400"
                                            }`}
                                          >
                                            {step}
                                          </p>
                                        </div>
                                      );
                                    })}
                                  </>
                                );
                              })()}
                            </div>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}

export default OrdersSection;
