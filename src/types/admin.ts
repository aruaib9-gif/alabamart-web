/**
 * Response shapes for the admin console, modelled on what the dev backend
 * actually returns (probed with an admin token), not on the old app's guesses.
 *
 * Numeric ids arrive as strings on most tables; treat every id as `string`.
 */

export interface OrderAddress {
  full_name?: string;
  phone_no?: string;
  phone?: string;
  address?: string;
  full_address?: string;
  street?: string;
  city?: string;
  state?: string;
  country?: string;
  landmark?: string | null;
  address_type?: string;
  pincode?: string;
}

export interface OrderStoreRef {
  id: string;
  store_name: string;
  name?: string;
  email?: string;
  phone?: string;
  business_address?: string;
  logo_upload?: string | null;
  slug?: string;
}

export interface OrderUserRef {
  _id: number | string;
  name?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  image?: string | null;
}

/** A row from `order/getall`. */
export interface AdminOrder {
  id: string;
  order_id: string;
  userId?: number | null;
  storeId?: number | string | null;
  status: string;
  paymentType?: string;
  totalItems?: number;
  total: number;
  deliveryCharge?: number;
  discount?: number;
  tax?: number;
  grandTotal: number;
  is_guest_order?: boolean;
  is_multi_seller?: boolean;
  guest_email?: string | null;
  guest_first_name?: string | null;
  guest_last_name?: string | null;
  guest_phone?: string | null;
  delivery_full_name?: string | null;
  delivery_phone?: string | null;
  delivery_address?: string | null;
  delivery_city?: string | null;
  delivery_state?: string | null;
  delivery_date?: string | null;
  payment_reference?: string | null;
  transaction_reference?: string | null;
  order_notes?: string | null;
  order_source?: string | null;
  address?: OrderAddress | null;
  userDetails?: OrderUserRef | null;
  storeDetails?: OrderStoreRef | null;
  createdAt: string;
  updatedAt?: string;
}

export interface AdminOrderItem {
  id: string;
  productId: number;
  variantId?: number | null;
  quantity: number;
  price: number;
  totalPrice: number;
  image?: string | null;
  name: string;
  sku?: string | null;
  combination?: unknown;
}

export interface OrderStatusEntry {
  id?: string;
  status: string;
  remark?: string | null;
  createdAt: string;
}

/** `order/get_one/admin/{order_id}` — keyed on the 12-digit `order_id`. */
export interface AdminOrderDetail extends AdminOrder {
  customer_name?: string;
  customer_email?: string;
  orderItems?: AdminOrderItem[];
  orderStatus?: OrderStatusEntry[];
  orderPayment?: {
    paymentType?: string;
    status?: string;
    ref?: string;
    amount?: number;
    currency?: string | null;
    collection_mode?: string;
    requires_manual_settlement?: boolean;
    manual_settlement_reason?: string | null;
  } | null;
}

/** `order/guest/all` and `order/guest/details/{id}`. */
export interface GuestOrder {
  id: string;
  order_id: string;
  status: string;
  guest_email?: string;
  guest_first_name?: string;
  guest_last_name?: string;
  guest_phone?: string;
  address?: OrderAddress | null;
  delivery_address?: OrderAddress | null;
  store?: OrderStoreRef | null;
  stores?: OrderStoreRef[];
  items?: AdminOrderItem[];
  totalItems?: number;
  total: number;
  deliveryCharge?: number;
  discount?: number;
  tax?: number;
  grandTotal: number;
  payment?: { id?: string; paymentType?: string; status?: string; ref?: string; amount?: number };
  delivery_date?: string | null;
  createdAt: string;
  orderStatus?: OrderStatusEntry[];
  order_notes?: string | null;
}

/** `user` list rows and `user/details/{id}`. */
export interface AdminUser {
  _id: string;
  username?: string;
  first_name?: string;
  last_name?: string;
  name?: string;
  email: string;
  countrycode?: string;
  phone?: string;
  image?: string | null;
  type?: string;
  role?: string;
  roles?: string[];
  active_role?: string;
  mail_verify?: boolean;
  phone_verify?: boolean;
  status?: boolean;
  is_active?: boolean;
  is_deleted?: boolean;
  store_id?: string | null;
  admin_invited_at?: string | null;
  createdAt?: string;
}

export interface UserAddress {
  id: string;
  full_name?: string;
  phone_no?: string;
  full_address?: string;
  city?: string;
  state?: string;
  country?: string;
  type?: string;
  address_type?: string;
  is_default?: boolean;
}

/** `coorporate_store/pgn/{status}` rows. */
export interface StoreRow {
  id: string;
  store_name: string;
  name?: string;
  email?: string;
  phone?: string;
  code?: string;
  status?: string;
  logo_upload?: string | null;
  slug?: string;
  balance?: number;
  averageRating?: number;
  ratings?: number;
  order_count?: string | number;
  business_types?: string[];
}

/** `coorporate_store/sellerdetails/{id}` — the full KYC record. */
export interface StoreDetails extends StoreRow {
  first_name?: string;
  last_name?: string;
  seller_name?: string;
  seller_country?: string;
  business_address?: string;
  business_location?: string;
  business_type?: string | null;
  trn_number?: string;
  trade_lisc_no?: string;
  trn_upload?: string | null;
  id_type?: string;
  id_proof?: string | null;
  id_issue_country?: string;
  id_expiry_date?: string | null;
  dob?: string | null;
  status_remark?: string;
  description?: string | null;
  cover_image?: string | null;
  delivery_period?: number;
  delivery_period_minutes?: number;
  allow_refund?: boolean;
  auto_approve_refund?: boolean;
  account_name_or_code?: string;
  account_number?: string;
  subscription_plan?: string;
  subscription_plan_name?: string;
  subscription_price?: number;
  subscription_boosts?: number;
  subscription_plan_id?: string | number | null;
  paystack_subaccount_code?: string | null;
  lat?: number;
  long?: number;
  createdAt?: string;
}

/** `individual_seller/pgn` and `individual_seller/{id}`. */
export interface IndividualSeller {
  id: string;
  name: string;
  email: string;
  phone?: string;
  code?: string;
  business_location?: string;
  education?: string;
  visa_status?: string;
  age?: number;
  gender?: string;
  language?: string;
  interest?: string;
  status: string;
  status_remark?: string;
  createdAt?: string;
}

export interface Subaccount {
  id: string;
  store_id: string;
  subaccount_code?: string;
  business_name: string;
  settlement_bank?: string;
  settlement_account_number?: string;
  settlement_account_name?: string;
  percentage_charge?: string;
  status: string;
  admin_approval_status: string;
  primary_contact_email?: string;
  primary_contact_name?: string;
  primary_contact_phone?: string;
  is_active?: boolean;
  createdAt: string;
  store?: Partial<StoreDetails>;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  min_products: number;
  max_products: number;
  duration_days: number;
  price: string | number;
  is_active: boolean;
  /** 1 Platinum, 2 Gold, 3 Silver, 4 Discounted deals — drives the home-page section. */
  featured_position: number;
  created_at?: string;
}

export interface BoostRequest {
  id: string;
  seller_id: string;
  plan_id: string;
  product_ids: number[];
  days: number;
  total_amount: string | number;
  boost_priority: number;
  status: string;
  requested_at?: string;
  approved_at?: string | null;
  remarks?: string | null;
  createdAt: string;
  seller?: { id: string; name?: string; email?: string; phone?: string };
  plan?: Partial<SubscriptionPlan>;
  products?: Array<{ id: number; name: string; image?: string | null; price?: number }>;
}

/** Boost requests and plans page as `{ data, pagination }` inside the envelope. */
export interface PaginatedBlock<T> {
  data: T[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
}

export interface SettlementRecord {
  id: string;
  storeId: number | string;
  total: number;
  balance: number;
  paid: number;
  status: string;
  payment_type: string;
  remark?: string | null;
  createdAt: string;
  storeDetails?: { store_name: string } | null;
}

export interface SettlementSummaryData {
  amountToSettle: number | null;
  totalOrderPrice: number | null;
  totalSettledPrice: number | null;
  settlementPending: number | null;
}

export interface ManualSettlementAudit {
  summary: {
    total_records: number;
    total_order_amount: number;
    total_company_amount: number;
    total_manual_payout_amount: number;
    manual_payout_count: number;
    unassigned_company_collection_count: number;
    legacy_review_count: number;
  };
  records: Array<{
    id: string;
    order_id: string;
    status: string;
    is_guest_order: boolean;
    grandTotal: number;
    createdAt: string;
    buyer?: { type?: string; name?: string; email?: string; phone?: string };
    store?: { id?: string; store_name?: string; name?: string; slug?: string } | null;
    audit?: {
      category?: string;
      reason?: string;
      requires_manual_payout?: boolean;
      requires_review?: boolean;
      settlement_estimate?: {
        order_amount?: number;
        seller_amount?: number;
        company_amount?: number;
        seller_percentage?: number;
        admin_percentage?: number;
      };
    };
    payment?: { ref?: string; status?: string; amount?: number; collection_mode?: string };
  }>;
}

export interface Invoice {
  id: string;
  invoice_id?: string;
  to_name: string;
  to_mail: string;
  from_name?: string;
  from_mail?: string;
  issue_date?: string;
  due_date?: string;
  invoice_address?: string;
  delivery_address?: string;
  total_amount?: number;
  createdAt?: string;
  invoiceItemDetails?: InvoiceItem[];
}

export interface InvoiceItem {
  id?: string;
  product: string;
  title: string;
  quantity: number;
  unitPrice: number;
  netAmount?: number;
  discount: number;
  delivery_charge: number;
  tax: number;
  total?: number;
}

export interface NewsArticle {
  id: string;
  title: string;
  description: string;
  content?: string | null;
  category?: string | null;
  image?: string | null;
  video?: string | null;
  thumbnail?: string | null;
  author?: string | null;
  views?: number;
  createdAt: string;
}

export interface MarketplaceSettings {
  id: string;
  type: "single" | "multi" | string;
  isLocation: boolean;
  currency: string;
  radius: number;
  adminEmail?: string;
  supportInfoEmail?: string;
  contactEmail?: string;
  contactNumber?: string;
  address?: string;
}

export interface NamedRecord {
  id: string;
  name: string;
  description?: string | null;
}

export interface Country {
  id: string;
  country_name: string;
  description?: string | null;
}

export interface ValueCharge {
  id?: string;
  comparisonOperator: string;
  amount: number;
  charge: number;
}

export interface DistanceCharge {
  id?: string;
  operator: string;
  distance: number;
  charge: number;
}

export interface WeightCharge {
  id: string;
  country_id?: string | null;
  state_id?: string | null;
  min_weight: number;
  max_weight: number;
  delivery_charge: number;
  countryDetails?: Country | null;
  stateDetails?: NamedRecord | null;
}

export interface AdminSubCategory {
  _id: string;
  name: string;
  description?: string | null;
  image?: string | null;
  bannerImg?: string | null;
  slug?: string;
  category_id: string;
  position?: number;
  category?: { name: string } | null;
}

export interface Enquiry {
  id: string;
  email: string;
  message: string;
  name?: string;
  createdAt: string;
}
