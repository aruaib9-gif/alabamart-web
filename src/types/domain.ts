/**
 * Domain models.
 *
 * These mirror what the upstream API actually returns (verified against
 * dev-backend.alabamarketplace.ng), not what we wish it returned. Fields the
 * API omits on list endpoints but includes on detail endpoints are optional.
 */

// ─────────────────────────────── Catalog ────────────────────────────────────

export interface StoreSummary {
  id: string;
  store_name: string;
  slug: string;
  logo_upload: string | null;
  cover_image: string | null;
  averageRating: number;
  ratings: number;
  order_count?: string | number;
  delivery_period_minutes?: number;
  business_types?: string[];
}

export interface StoreProfile extends Omit<StoreSummary, "slug" | "order_count"> {
  /** `store_search/info/{slug}` does not echo the slug back; we thread it through. */
  slug?: string;
  name: string;
  code?: string;
  phone?: string;
  business_address?: string;
}

export interface ProductVariant {
  id?: number | string;
  _id?: number | string;
  name?: string;
  value?: string;
  price?: number;
  retail_rate?: number;
  unit?: number;
  image?: string;
  [key: string]: unknown;
}

export interface ProductImage {
  url: string;
  type?: string;
}

/** Shape returned by list/feed/search endpoints. */
export interface ProductSummary {
  _id: number | string;
  id?: number | string;
  pid: string;
  slug: string;
  name: string;
  title: string;
  description: string | null;
  image: string | null;
  price: number;
  retail_rate: number;
  /** Stock on hand. The API calls it `unit`. */
  unit: number;
  status: boolean;
  category: number | null;
  subCategory: number | null;
  store_id: number | string;
  createdAt?: string;
  averageRating: number;
  totalReviews: number;
  productVariant?: ProductVariant[];
  storeDetails?: Partial<StoreSummary> & { store_name: string };
}

/** Extra fields only `product_search/details/{pid}` returns. */
export interface ProductDetail extends ProductSummary {
  bar_code?: string | null;
  sku?: string | null;
  brand?: string | null;
  manufacture?: string | null;
  bulk_order?: boolean;
  specifications?: string | null;
  product_video?: string | null;
  product_weight?: number | null;
  categoryName?: { name: string } | null;
  subCategoryName?: { name: string } | null;
  productImages?: ProductImage[];
}

/**
 * A sub-category — "Samsung Phones", "LED TVs". These are what products
 * actually hang off (`product.subCategory`), and the API gives them a real
 * slug plus a banner image.
 */
export interface SubCategory {
  _id: string;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  bannerImg?: string | null;
  /** Id of the parent category. */
  category_id: string;
  position?: number;
}

/**
 * A top-level department — "Handset and accessories Line", "Television Line".
 *
 * `GET category/` returns these with their children nested. Note the API
 * sends `id` (not `_id`) and **no slug** for this level, so `slug` is derived
 * from the name on the way in; see `toCategory` in `lib/api/catalog.ts`.
 */
export interface Category {
  id: string;
  name: string;
  description: string | null;
  image: string | null;
  /** Derived from `name`; the API does not provide one at this level. */
  slug: string;
  sub_categories: SubCategory[];
}

export interface Banner {
  id: number;
  storeId: string;
  title: string | null;
  description: string | null;
  img_mob: string;
  img_desk: string;
  status: boolean;
  position: number;
  createdAt?: string;
  updatedAt?: string;
  storeDetails?: { store_name: string };
}

export interface Offer {
  id: number;
  title: string;
  image: string | null;
  type: string;
  percentage: number;
  amount: number;
  startDate: string;
  endDate: string;
}

/** A row from `productsReviews/review?productId=`. */
export interface ProductReview {
  _id: string;
  userName?: string | null;
  rating: number | string;
  message: string | null;
  createdAt: string;
  /** The reviewer's account id; compared with the viewer to find their own review. */
  user_id?: number | string | null;
  /** Older builds of the API flagged the viewer's own review this way. */
  isUserReview?: boolean;
  /**
   * Purchase-verification fields. The backend does not send any of these yet;
   * the "Verified purchase" badge renders only when one of them is truthy, so
   * it can never appear on a review that is not tied to an order.
   */
  verified_purchase?: boolean;
  is_verified?: boolean;
  orderId?: string | number | null;
  order_id?: string | number | null;
}

/** `order/get_one/user/{order_id}` — the buyer's own order, with line items. */
export interface BuyerOrderDetail {
  id: string;
  order_id: string;
  status: string;
  storeId?: number | string | null;
  store_name?: string | null;
  /** True once the buyer has rated the seller for this order. */
  review?: boolean;
  grandTotal: number;
  createdAt: string;
  orderItems?: Array<{
    id: string;
    productId: number;
    name: string;
    image?: string | null;
    quantity: number;
    totalPrice: number;
  }>;
}

// ──────────────────────────────── Identity ──────────────────────────────────

/**
 * Role values exactly as the backend spells them. `super_admin` carries the
 * underscore; there is no `superadmin`.
 */
export type UserRole =
  | "user"
  | "seller"
  | "admin"
  | "super_admin"
  | "driver"
  | "delivery_company";

export interface AuthUser {
  id: number | string;
  name?: string;
  first_name?: string;
  last_name?: string;
  email: string;
  phone?: string;
  code?: string;
  countrycode?: string;
  photo?: string | null;
  image?: string | null;
  /** The account's granted role. */
  role?: UserRole | string;
  /**
   * The role the account is currently acting as. Independent of `role`: a
   * seller browsing as a buyer has `role: "seller"`, `active_role: "user"`.
   * Access is granted when *either* field qualifies.
   */
  active_role?: UserRole | string;
  type?: string;
  status?: boolean;
  mail_verify?: boolean;
  phone_verify?: boolean;
  store_id?: number | string | null;
  delivery_company_id?: number | string | null;
  driver_id?: number | string | null;
  isVerified?: boolean;
}

export interface AuthSession {
  token: string;
  refreshToken: string | null;
  user: AuthUser;
}

// ──────────────────────────── Cart & checkout ───────────────────────────────

export interface Address {
  id: number | string;
  name: string;
  phone: string;
  code?: string;
  address: string;
  street?: string;
  city?: string;
  state?: string;
  country?: string;
  postal_code?: string;
  latitude?: number;
  longitude?: number;
  is_default?: boolean;
  type?: string;
}

/** A line in the server-side cart. */
export interface CartItem {
  id: number | string;
  productId: number | string;
  variantId?: number | string | null;
  quantity: number;
  price: number;
  product?: ProductSummary;
}

/** A line in the local (guest / optimistic) cart. Self-contained so the cart
 *  renders without a round trip. */
export interface LocalCartItem {
  key: string;
  pid: string;
  productId: number | string;
  variantId: number | string | null;
  slug: string;
  title: string;
  image: string | null;
  price: number;
  retail_rate: number;
  quantity: number;
  maxQuantity: number;
  storeId: number | string;
  storeName: string;
}

export interface DeliveryQuote {
  delivery_charge: number;
  distance?: number;
  currency?: string;
  breakdown?: Record<string, number>;
}

// ──────────────────────────────── Orders ────────────────────────────────────

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "packed"
  | "shipped"
  | "out_for_delivery"
  | "delivered"
  | "cancelled"
  | "returned"
  | "refunded";

export interface OrderItem {
  id: number | string;
  productId: number | string;
  title: string;
  image: string | null;
  quantity: number;
  price: number;
  total: number;
  status?: OrderStatus | string;
  storeName?: string;
}

export interface Order {
  id: number | string;
  order_id?: string;
  reference?: string;
  status: OrderStatus | string;
  payment_status?: string;
  payment_method?: string;
  total_amount: number;
  sub_total?: number;
  delivery_charge?: number;
  discount?: number;
  createdAt: string;
  updatedAt?: string;
  items?: OrderItem[];
  orderItems?: OrderItem[];
  address?: Address;
  store?: Partial<StoreSummary>;
  user?: Partial<AuthUser>;
}

// ──────────────────────────── Seller & admin ────────────────────────────────

/** `coorporate_store/dashboard/{storeId}`, lifted out of the envelope. */
export interface SellerDashboard {
  totalOrders?: number;
  totalProducts?: number;
  /** `orderTotal` upstream: the value of paid orders. */
  totalRevenue?: number;
  /** Orders per day, most recent first. */
  ordersByDay?: Array<{ orderDate: string; orderCount: string }>;
}

export interface AdminDashboardCounts {
  users?: number;
  sellers?: number;
  orders?: number;
  products?: number;
  stores?: number;
  revenue?: number;
  [key: string]: unknown;
}

/** `settlements/summary/{storeId}` — values may be null for a new store. */
export interface SettlementSummary {
  /** Earned and not yet paid out. */
  amountToSettle: number | null;
  /** Value of the store's settled-eligible orders. */
  totalOrderPrice: number | null;
  totalSettledPrice: number | null;
  /** Requested by the seller, not yet paid. */
  settlementPending: number | null;
}

export interface SiteSettings {
  id: string;
  /** "multi" = marketplace-wide search, "single" = single-store search. */
  type: "multi" | "single";
  isLocation: boolean;
  currency: string;
  adminEmail: string;
  supportInfoEmail: string;
  contactEmail: string;
  contactNumber: string;
  address: string;
  radius: number;
}
