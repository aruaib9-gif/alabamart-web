import { api } from "./client";
import { endpoints } from "./endpoints";
import type {
  BuyerOrderDetail,
  CartItem,
  LocalCartItem,
  Order,
  ProductReview,
  ProductSummary,
} from "@/types/domain";

/**
 * Cart, delivery quoting, checkout and payment.
 *
 * Two things about this API shape the code here:
 *
 * 1. **The delivery and payment endpoints answer outside the envelope.**
 *    `calculate_delivery/public` returns `{ status, token, details }` at the
 *    top level, and the Paystack initialisers put `authorization_url` either
 *    at the top level or under `data`. So these calls use `postEnvelope` and
 *    read both positions, rather than unwrapping to `data`.
 *
 * 2. **Guests never create an order directly.** There is no guest equivalent
 *    of `POST order/`. The whole order is handed to
 *    `paystack/initialize-guest` as `order_payload`, and the backend writes
 *    it only once payment verifies. Which means a guest order exists only
 *    after `paystack/verify-guest` succeeds.
 */

// ── Guest identity ──────────────────────────────────────────────────────────

export interface GuestInfo {
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  country_code: string;
}

/** The delivery address, in the field names the backend expects. */
export interface DeliveryAddress {
  id: string;
  full_name: string;
  phone_no: string;
  country_code: string;
  full_address: string;
  city: string;
  state: string;
  state_id: number;
  country: string;
  country_id: number;
  landmark: string;
  address_type: string;
}

export interface DeliveryQuote {
  /** Opaque token proving this quote; checkout must echo it back. */
  token: string;
  totalCharge: number;
  discount: number;
}

interface RawDeliveryResponse {
  status?: boolean;
  /** Top-level, beside the envelope — not inside `data`. */
  token?: string;
  /** Shape returned by the authenticated endpoint. */
  details?: { totalCharge?: number; discount?: number };
  /** Shape returned by the public endpoint. */
  data?: { amount?: number; discount?: number; totalWeight?: number };
  message?: string;
}

interface RawInitResponse {
  status?: boolean;
  authorization_url?: string;
  reference?: string;
  data?: { authorization_url?: string; reference?: string };
  message?: string;
}

function readAuthorizationUrl(raw: RawInitResponse): { url: string; reference?: string } {
  const url = raw.data?.authorization_url ?? raw.authorization_url ?? "";
  if (!url) {
    throw new Error(
      raw.message || "Payment could not be started. Please try again.",
    );
  }
  return { url, reference: raw.data?.reference ?? raw.reference };
}

/**
 * The quote endpoint prices by weight, so sending the whole basket scales the
 * charge with quantity. The previous build deliberately sends a single line
 * at quantity 1; this mirrors that so quotes match what buyers saw before.
 */
function quotationCart(items: LocalCartItem[]) {
  const first = items[0];
  if (!first) return [];
  return [
    {
      id: Number(first.productId) || 0,
      productId: Number(first.productId) || 0,
      product_id: Number(first.productId) || 0,
      // The endpoint rejects the request without `name`.
      name: first.title,
      storeId: Number(first.storeId) || 0,
      quantity: 1,
      weight: 1,
      totalPrice: Number(first.price) || 0,
    },
  ];
}

export const commerce = {
  // ── Server-side cart (signed-in buyers) ──────────────────────────────────
  cart: () => api.getPaged<CartItem>(endpoints.cartAll),

  addToCart: (productId: string | number, quantity: number, variantId?: string | number | null) =>
    api.post<CartItem>(endpoints.cart, { productId, quantity, variantId }),

  updateCartItem: (id: string | number, quantity: number) =>
    api.put<CartItem>(`${endpoints.cart}${id}`, { quantity }),

  removeCartItem: (id: string | number) => api.delete<unknown>(`${endpoints.cart}${id}`),

  clearCart: () => api.delete<unknown>(endpoints.cartClear),

  // ── Delivery quote ───────────────────────────────────────────────────────

  /**
   * Prices delivery to `address`.
   *
   * The endpoint validates strictly: the cart line needs `name`, and the
   * address needs `id`, `full_name`, `phone_no` and `is_guest` or it answers
   * 400. The two endpoints also report the figure differently — the
   * authenticated one as `details.totalCharge`, the public one as
   * `data.amount` — so both are read.
   */
  quoteDelivery: async (
    items: LocalCartItem[],
    address: Record<string, unknown>,
    opts: { authenticated: boolean },
  ): Promise<DeliveryQuote | null> => {
    const raw = (await api.postEnvelope<unknown>(
      opts.authenticated ? endpoints.calculateDelivery : endpoints.calculateDeliveryPublic,
      { cart: quotationCart(items), address },
      opts.authenticated ? {} : { anonymous: true },
    )) as unknown as RawDeliveryResponse;

    // `status: false` means no charge is configured for this destination,
    // which the previous build treated as free rather than as an error.
    if (raw.status === false) return null;

    return {
      token: raw.token ?? "",
      totalCharge: Number(raw.details?.totalCharge ?? raw.data?.amount ?? 0),
      discount: Number(raw.details?.discount ?? raw.data?.discount ?? 0),
    };
  },

  // ── Checkout: signed-in ──────────────────────────────────────────────────

  /**
   * Creates the order and starts payment in one call. Returns the Paystack
   * URL to send the buyer to.
   */
  checkoutAuthenticated: async (params: {
    items: LocalCartItem[];
    addressId: string | number;
    deliveryToken: string;
    callbackUrl: string;
  }) => {
    const cart = params.items.map((item) => ({
      id: Number(item.productId) || 0,
      productId: Number(item.productId) || 0,
      variantId: item.variantId ? Number(item.variantId) : null,
      storeId: Number(item.storeId) || 0,
      quantity: Number(item.quantity) || 0,
    }));

    const raw = (await api.postEnvelope<unknown>(endpoints.order, {
      cart,
      payment: { type: "paystack", callback_url: params.callbackUrl },
      address: { id: Number(params.addressId) },
      charges: { token: params.deliveryToken },
      payment_provider: "paystack",
    })) as unknown as RawInitResponse;

    return readAuthorizationUrl(raw);
  },

  // ── Checkout: guest ──────────────────────────────────────────────────────

  /**
   * Starts a guest payment. The entire order travels inside `order_payload`
   * and is only persisted by the backend once payment verifies.
   *
   * `amount` is in **kobo** — Paystack's smallest unit.
   */
  checkoutGuest: async (params: {
    guest: GuestInfo;
    address: DeliveryAddress;
    items: LocalCartItem[];
    subtotal: number;
    deliveryCharge: number;
    discount: number;
    total: number;
    deliveryToken: string;
    callbackUrl: string;
  }) => {
    const guest_info = {
      email: params.guest.email,
      first_name: params.guest.first_name,
      last_name: params.guest.last_name,
      phone: params.guest.phone,
    };

    const cart_items = params.items.map((item) => ({
      product_id: Number(item.productId) || 0,
      store_id: Number(item.storeId) || 0,
      variant_id: item.variantId ? Number(item.variantId) : null,
      quantity: Number(item.quantity) || 0,
      unit_price: Number(item.price) || 0,
    }));

    const raw = (await api.postEnvelope<unknown>(
      endpoints.paystackInitializeGuest,
      {
        guest_info,
        cart_items,
        amount: Math.round(params.total * 100),
        delivery_charge: params.deliveryCharge,
        callback_url: params.callbackUrl,
        payment_provider: "paystack",
        order_payload: {
          guest_info,
          delivery_address: params.address,
          cart_items: params.items.map((item) => ({
            product_id: Number(item.productId) || 0,
            store_id: Number(item.storeId) || 0,
            variant_id: item.variantId ? Number(item.variantId) : null,
            quantity: Number(item.quantity) || 0,
            unit_price: Number(item.price) || 0,
            total_price: Number(item.price) * Number(item.quantity),
            product_name: item.title,
            image: item.image ?? "",
          })),
          payment: {
            payment_method: "paystack",
            amount_paid: params.total,
            payment_status: "pending",
          },
          delivery: {
            delivery_token: params.deliveryToken,
            delivery_charge: params.deliveryCharge,
          },
          order_summary: {
            subtotal: params.subtotal,
            delivery_fee: params.deliveryCharge,
            discount: params.discount,
            total: params.total,
          },
        },
      },
      { anonymous: true },
    )) as unknown as RawInitResponse;

    return readAuthorizationUrl(raw);
  },

  // ── Payment verification ─────────────────────────────────────────────────

  verifyPayment: (reference: string) =>
    api.postEnvelope<unknown>(endpoints.paystackVerify, { reference }),

  verifyGuestPayment: (reference: string, guestEmail: string) =>
    api.postEnvelope<unknown>(
      endpoints.paystackVerifyGuest,
      { reference, guest_email: guestEmail },
      { anonymous: true },
    ),

  // ── Orders ───────────────────────────────────────────────────────────────

  trackOrder: (reference: string) =>
    api.get<Order>(`${endpoints.trackOrder}${encodeURIComponent(reference)}`, {
      anonymous: true,
    }),

  guestOrders: (email: string) =>
    api.getPaged<Order>(endpoints.guestOrdersByEmail, {
      anonymous: true,
      params: { email },
    }),

  // ── Reviews ──────────────────────────────────────────────────────────────

  /** Keyed on the product's `pid` (UUID). Newest first. */
  productReviews: (pid: string, params: { page?: number; take?: number } = {}) =>
    api.getPaged<ProductReview>(`${endpoints.productReviews}review`, {
      params: { productId: pid, page: params.page ?? 1, take: params.take ?? 50, order: "DESC" },
    }),

  reviewProduct: (payload: { product_id: string; rating: number; message: string }) =>
    api.post<unknown>(endpoints.productReviews, payload),

  deleteReview: (reviewId: string) => api.delete<unknown>(`${endpoints.productReviews}${reviewId}`),

  /** Rates the seller for one delivered order. */
  reviewStore: (payload: { orderId: string | number; rating: number; remark: string }) =>
    api.post<unknown>(endpoints.storeReview, payload),

  /** The buyer's own order with line items; keyed on the 12-digit `order_id`. */
  buyerOrder: (orderId: string) =>
    api.get<BuyerOrderDetail>(`${endpoints.orderDetailUser}${orderId}`),

  /**
   * Order lines carry the numeric product id, but reviews key on the `pid`.
   * Search the seller's catalogue by name and match on the numeric id.
   */
  resolveProductPid: async (item: { productId: number; name: string }, storeId?: string | number | null) => {
    const res = await api.getPaged<ProductSummary>(endpoints.searchSingle, {
      params: { query: item.name, storeId: storeId ?? undefined, take: 20, page: 1 },
    });
    const hit = res.items.find((p) => Number(p._id) === Number(item.productId));
    return hit ? { pid: hit.pid, slug: hit.slug } : null;
  },
};
