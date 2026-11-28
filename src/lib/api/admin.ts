import { api } from "./client";
import { endpoints } from "./endpoints";
import type { Paged } from "@/types/api";
import { toPaged } from "@/types/api";
import type {
  AdminDashboardCounts,
  Banner,
  Category,
} from "@/types/domain";
import type {
  AdminOrder,
  AdminOrderDetail,
  AdminSubCategory,
  AdminUser,
  BoostRequest,
  Country,
  DistanceCharge,
  Enquiry,
  GuestOrder,
  IndividualSeller,
  Invoice,
  InvoiceItem,
  ManualSettlementAudit,
  MarketplaceSettings,
  NamedRecord,
  NewsArticle,
  OrderStatusEntry,
  PaginatedBlock,
  SettlementRecord,
  SettlementSummaryData,
  StoreDetails,
  StoreRow,
  Subaccount,
  SubscriptionPlan,
  UserAddress,
  ValueCharge,
  WeightCharge,
} from "@/types/admin";

export interface ListParams {
  page?: number;
  take?: number;
  search?: string;
  status?: string;
}

/** The backend names the free-text filter `name`, not `search`. */
const list = (p: ListParams = {}) => ({
  page: p.page ?? 1,
  take: p.take ?? 20,
  name: p.search,
  status: p.status,
});

/**
 * Boost requests and subscription plans page with `limit` and answer
 * `{ data, pagination }` *inside* the envelope's `data`. Normalise to `Paged`.
 */
async function getBlock<T>(
  path: string,
  params: Record<string, string | number | undefined>,
): Promise<Paged<T>> {
  const block = await api.get<PaginatedBlock<T> | T[]>(path, { params });
  if (Array.isArray(block)) return toPaged(block);
  const items = Array.isArray(block?.data) ? block.data : [];
  const p = block?.pagination;
  const totalPages = p?.totalPages ?? 1;
  const page = p?.page ?? 1;
  return {
    items,
    page,
    take: p?.limit ?? items.length,
    totalItems: p?.total ?? items.length,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  };
}

/** Some single-record endpoints double-wrap: `data.data`. */
function single<T>(value: T | { data: T }): T {
  if (value && typeof value === "object" && "data" in value && !Array.isArray(value)) {
    const inner = (value as { data: T }).data;
    if (inner && typeof inner === "object") return inner;
  }
  return value as T;
}

export const admin = {
  // ─────────────────────────────── Dashboard ───────────────────────────────
  counts: () => api.get<AdminDashboardCounts>(endpoints.adminCounts),
  dashboard: () => api.get<AdminDashboardCounts>(endpoints.adminDashboard),
  statistics: (params: { from?: string; to?: string } = {}) =>
    api.get<Record<string, unknown>>(endpoints.adminStatistics, { params }),
  /** Orders by status for one day (`YYYY-MM-DD`); defaults to today upstream. */
  orderStatistics: (params: { date?: string } = {}) =>
    api.get<Record<string, unknown>>(endpoints.adminOrderStatistics, { params }),

  // ───────────────────────────────── Users ─────────────────────────────────
  users: (p: ListParams = {}) =>
    api.getPaged<AdminUser>(endpoints.adminUsers, { params: list(p) }),
  user: (id: string | number) => api.get<AdminUser>(`${endpoints.me}${id}`),
  userOrders: (id: string | number, p: ListParams = {}) =>
    api.getPaged<AdminOrder>(`${endpoints.ordersByUser}${id}`, {
      params: { page: p.page ?? 1, take: p.take ?? 10, order: "DESC" },
    }),
  userAddresses: (id: string | number) =>
    api.get<UserAddress[]>(`${endpoints.addressesByUser}${id}`),
  inviteAdmin: (payload: { email: string; first_name?: string; last_name?: string }) =>
    api.post<unknown>(endpoints.adminUserInvite, payload),
  assignAdmin: (id: string | number, makeActiveRole: boolean) =>
    api.patch<unknown>(`${endpoints.adminUserBase}${id}/assign-admin`, {
      make_active_role: makeActiveRole,
    }),
  upgradeToSeller: (id: string | number, payload: Record<string, unknown>) =>
    api.post<unknown>(`${endpoints.adminUserBase}${id}/upgrade-to-seller`, payload),
  downgradeToBuyer: (id: string | number) =>
    api.post<unknown>(endpoints.adminDowngradeToBuyer, { user_id: id }),
  changePassword: (payload: { oldPassword: string; newPassword: string; confirmPassword: string }) =>
    api.patch<unknown>(endpoints.adminChangePassword, payload),

  // ───────────────────────────── Stores & sellers ──────────────────────────
  /**
   * Stores by approval state. The status is a path segment, not a query
   * parameter — `coorporate_store/pgn` on its own is a 404.
   */
  stores: (p: ListParams & { sellerStatus?: string } = {}) =>
    api.getPaged<StoreRow>(`${endpoints.adminStores}${p.sellerStatus ?? "approved"}`, {
      params: { ...list(p), status: undefined },
    }),
  storeDetails: (id: string | number) =>
    api.get<StoreDetails>(`${endpoints.adminStoreDetails}${id}`),
  setStoreStatus: (id: string | number, status: string, statusRemark?: string) =>
    api.put<unknown>(`${endpoints.adminStoreStatus}${id}`, {
      status,
      ...(statusRemark ? { status_remark: statusRemark } : {}),
    }),
  requestStoreDocuments: (id: string | number, subject: string) =>
    api.post<unknown>(endpoints.adminStoreRequestDocuments, { id, subject }),
  deactivateStore: (id: string | number) =>
    api.put<unknown>(`${endpoints.adminStoreDeactivate}${id}`, {}),
  /**
   * A store's catalogue. `products/bystore/{id}` only 302s to this search,
   * so call the search directly.
   */
  storeProducts: (storeId: string | number, p: ListParams = {}) =>
    api.getPaged<import("@/types/domain").ProductSummary>(endpoints.searchSingle, {
      params: { storeId, page: p.page ?? 1, take: p.take ?? 10, order: "DESC", query: p.search },
    }),
  storeOrders: (storeId: string | number, p: ListParams = {}) =>
    api.getPaged<AdminOrder>(`${endpoints.ordersByStoreId}${storeId}`, {
      params: { page: p.page ?? 1, take: p.take ?? 10, order: "DESC", status: p.status },
    }),

  individualSellers: (p: ListParams = {}) =>
    api.getPaged<IndividualSeller>(endpoints.adminIndividualSellers, { params: list(p) }),
  individualSeller: (id: string | number) =>
    api.get<IndividualSeller>(`${endpoints.adminIndividualSeller}${id}`),
  setIndividualSellerStatus: (id: string | number, status: string, statusRemark?: string) =>
    api.put<unknown>(`${endpoints.adminIndividualSellerStatus}${id}`, {
      status,
      ...(statusRemark ? { status_remark: statusRemark } : {}),
    }),
  requestIndividualDocuments: (id: string | number, subject: string) =>
    api.post<unknown>(endpoints.adminIndividualSellerRequestDocuments, { id, subject }),

  // ─────────────────────────── Paystack subaccounts ────────────────────────
  subaccountsPending: (p: ListParams = {}) =>
    api.getPaged<Subaccount>(endpoints.adminSubaccountsPending, {
      params: { page: p.page ?? 1, take: p.take ?? 20 },
    }),
  approveSubaccount: (id: string | number) =>
    api.put<unknown>(`${endpoints.adminSubaccount}${id}/approve`, {}),
  rejectSubaccount: (id: string | number, reason: string) =>
    api.put<unknown>(`${endpoints.adminSubaccount}${id}/reject`, { rejection_reason: reason }),

  // ──────────────────────────────── Orders ─────────────────────────────────
  /**
   * Every marketplace order. The endpoint ignores `page`, `take`, `status`
   * and every other filter and returns the full list with no `meta`, so the
   * table filters and pages on the client.
   */
  orders: () => api.get<AdminOrder[]>(endpoints.ordersAll),
  /** Keyed on the 12-digit `order_id`, not the numeric `id`. */
  order: (orderId: string) => api.get<AdminOrderDetail>(`${endpoints.orderDetailAdmin}${orderId}`),
  orderStatusHistory: (id: string | number) =>
    api.get<OrderStatusEntry[]>(`${endpoints.orderStatusHistory}${id}`),
  updateOrderStatus: (
    id: string | number,
    payload: { status: string; remark?: string; delivery_date?: string },
  ) => api.put<unknown>(`${endpoints.updateOrderStatus}${id}`, payload),
  markOrderPaid: (id: string | number) =>
    api.put<unknown>(`${endpoints.updateOrderPayment}${id}`, {}),

  /** Pages and filters by `status` server-side; search and dates are ignored upstream. */
  guestOrders: (p: ListParams = {}) =>
    api.getPaged<GuestOrder>(endpoints.guestOrdersAll, {
      params: { page: p.page ?? 1, take: p.take ?? 20, status: p.status },
    }),
  guestOrder: (id: string | number) =>
    api.get<GuestOrder>(`${endpoints.adminGuestOrderDetail}${id}`),
  updateGuestOrderStatus: (
    id: string | number,
    payload: { status: string; remark?: string; delivery_date?: string },
  ) => api.put<unknown>(`${endpoints.adminGuestOrderStatus}${id}`, payload),

  // ─────────────────────────── Categories & banners ────────────────────────
  categories: (p: ListParams = {}) =>
    api.getPaged<Category>(endpoints.categories, { params: list(p) }),
  createCategory: (payload: Partial<Category>) =>
    api.post<Category>(endpoints.adminCategory, payload),
  updateCategory: (id: string | number, payload: Partial<Category>) =>
    api.put<Category>(`${endpoints.adminCategory}${id}`, payload),
  deleteCategory: (id: string | number) =>
    api.delete<unknown>(`${endpoints.adminCategory}${id}`),

  subCategories: (p: ListParams & { category?: string } = {}) =>
    api.getPaged<AdminSubCategory>(endpoints.subCategories, {
      params: { ...list(p), category: p.category, order: "DESC" },
    }),
  createSubCategory: (payload: Partial<AdminSubCategory>) =>
    api.post<AdminSubCategory>(endpoints.adminSubCategory, payload),
  updateSubCategory: (id: string | number, payload: Partial<AdminSubCategory>) =>
    api.put<AdminSubCategory>(`${endpoints.adminSubCategory}${id}`, payload),
  deleteSubCategory: (id: string | number) =>
    api.delete<unknown>(`${endpoints.adminSubCategory}${id}`),
  setSubCategoryPosition: (id: string | number, position: number) =>
    api.put<unknown>(`${endpoints.adminSubCategoryPosition}${id}`, { position }),

  banners: (p: ListParams = {}) =>
    api.getPaged<Banner>(endpoints.adminBanners, { params: list(p) }),
  createBanner: (payload: Partial<Banner>) => api.post<Banner>(endpoints.adminBanner, payload),
  deleteBanner: (id: string | number) => api.delete<unknown>(`${endpoints.adminBanner}${id}`),

  // ──────────────────────────────── Support ────────────────────────────────
  enquiries: (p: ListParams = {}) =>
    api.getPaged<Enquiry>(endpoints.adminEnquiries, { params: { ...list(p), order: "DESC" } }),
  deleteEnquiry: (id: string | number) =>
    api.delete<unknown>(`${endpoints.adminEnquiryDelete}${id}`),

  // ─────────────────────────────── Finance ─────────────────────────────────
  paymentSplits: (p: ListParams = {}) =>
    api.get<{
      splits: Record<string, unknown>[];
      summary: {
        total_admin_earnings: number;
        total_seller_payouts: number;
        total_transactions: number;
      };
    }>(endpoints.adminPaymentSplits, { params: list(p) }),
  /** Without a store id: every store's settlement history. */
  settlementHistory: (storeId?: string | number, p: ListParams = {}) =>
    api.getPaged<SettlementRecord>(`${endpoints.adminSettlementHistory}${storeId ?? ""}`, {
      params: { page: p.page ?? 1, take: p.take ?? 10, order: "DESC", status: p.status },
    }),
  /** Without a store id: marketplace-wide totals. */
  settlementSummary: (storeId?: string | number) =>
    api.get<SettlementSummaryData>(`${endpoints.adminSettlementSummary}${storeId ?? ""}`),
  createSettlement: (payload: {
    storeId: string | number;
    paid: number;
    payment_type: string;
    status: string;
  }) => api.post<unknown>(endpoints.adminSettlementCreate, payload),
  manualSettlementAudit: (p: ListParams = {}) =>
    api.getEnvelope<ManualSettlementAudit>(endpoints.adminManualSettlementAudit, {
      params: { page: p.page ?? 1, take: p.take ?? 10 },
    }),

  invoices: (p: ListParams = {}) =>
    api.getPaged<Invoice>(endpoints.adminInvoices, {
      params: { page: p.page ?? 1, take: p.take ?? 20, order: "DESC", invoiceId: p.search },
    }),
  invoice: (id: string | number) => api.get<Invoice>(`${endpoints.adminInvoice}${id}`),
  createInvoice: (payload: InvoicePayload) => api.post<Invoice>(endpoints.adminInvoiceCreate, payload),
  updateInvoice: (id: string | number, payload: InvoicePayload & { id: string; invoice_id?: string }) =>
    api.put<Invoice>(`${endpoints.adminInvoice}${id}`, payload),

  // ───────────────────────────── Growth & boosts ───────────────────────────
  boostRequests: (p: ListParams = {}) =>
    getBlock<BoostRequest>(endpoints.adminBoostRequests, {
      page: p.page ?? 1,
      limit: p.take ?? 10,
      search: p.search,
      status: p.status && p.status !== "all" ? p.status : undefined,
    }),
  boostRequest: async (id: string | number) =>
    single(await api.get<BoostRequest | { data: BoostRequest }>(`${endpoints.adminBoostRequests}${id}`)),
  reviewBoost: (payload: { id: number; status: "approved" | "rejected"; remarks?: string }) =>
    api.post<unknown>(endpoints.adminBoostApprove, payload),
  setBoostPriority: (payload: { id: number; priority: number }) =>
    api.put<unknown>(endpoints.adminBoostPriority, payload),

  subscriptionPlans: (p: ListParams = {}) =>
    getBlock<SubscriptionPlan>(endpoints.adminSubscriptionPlans, {
      page: p.page ?? 1,
      limit: p.take ?? 50,
    }),
  createSubscriptionPlan: (payload: Omit<SubscriptionPlan, "id" | "created_at">) =>
    api.post<SubscriptionPlan>(endpoints.adminSubscriptionPlans, payload),
  /** The update takes the id in the body, on the collection path. */
  updateSubscriptionPlan: (payload: Omit<Partial<SubscriptionPlan>, "id"> & { id: number }) =>
    api.put<SubscriptionPlan>(endpoints.adminSubscriptionPlans, payload),
  deleteSubscriptionPlan: (id: string | number) =>
    api.delete<unknown>(`${endpoints.adminSubscriptionPlans}/${id}`),

  // ───────────────────────────────── News ──────────────────────────────────
  news: (p: ListParams = {}) =>
    api.getPaged<NewsArticle>(endpoints.adminNews, {
      params: { page: p.page ?? 1, limit: p.take ?? 50 },
    }),
  /** Multipart: text fields plus optional `image`, `video`, `thumbnail` files. */
  saveNews: (form: FormData, id?: string | number) =>
    id
      ? api.put<NewsArticle>(`${endpoints.adminNews}${id}`, form)
      : api.post<NewsArticle>(endpoints.adminNews, form),
  deleteNews: (id: string | number) => api.delete<unknown>(`${endpoints.adminNews}${id}`),

  // ─────────────────────────────── Settings ────────────────────────────────
  settings: () => api.get<MarketplaceSettings>(endpoints.adminSettings),
  updateSettings: (id: string | number, payload: Partial<MarketplaceSettings>) =>
    api.put<MarketplaceSettings>(`${endpoints.adminSettings}${id}`, payload),

  businessTypes: () =>
    api.get<NamedRecord[]>(endpoints.adminBusinessTypes, { params: { order: "DESC" } }),
  saveBusinessType: (payload: { name: string; description?: string }, id?: string) =>
    id
      ? api.put<NamedRecord>(`${endpoints.adminBusinessTypes}${id}`, payload)
      : api.post<NamedRecord>(endpoints.adminBusinessTypes, payload),
  deleteBusinessType: (id: string) => api.delete<unknown>(`${endpoints.adminBusinessTypes}${id}`),

  states: () => api.get<NamedRecord[]>(endpoints.adminStates, { params: { order: "DESC" } }),
  saveState: (payload: { name: string; description?: string }, id?: string) =>
    id
      ? api.put<NamedRecord>(`${endpoints.adminStates}${id}`, payload)
      : api.post<NamedRecord>(endpoints.adminStates, payload),
  deleteState: (id: string) => api.delete<unknown>(`${endpoints.adminStates}${id}`),

  countries: () => api.get<Country[]>(endpoints.adminCountries, { params: { order: "DESC" } }),
  saveCountry: (payload: { country_name: string; description?: string }, id?: string) =>
    id
      ? api.put<Country>(`${endpoints.adminCountries}${id}`, payload)
      : api.post<Country>(endpoints.adminCountries, payload),
  deleteCountry: (id: string) => api.delete<unknown>(`${endpoints.adminCountries}${id}`),

  valueCharges: () => api.get<ValueCharge[]>(endpoints.adminDeliveryCharges),
  /** Upsert: rows with an id update, rows without are created, missing ids are deleted. */
  saveValueCharges: (rows: ValueCharge[]) =>
    api.post<unknown>(endpoints.adminDeliveryChargesUpsert, { deliveryChargeItems: rows }),
  distanceCharges: () => api.get<DistanceCharge[]>(endpoints.adminDistanceCharges),
  saveDistanceCharges: (rows: DistanceCharge[]) =>
    api.post<unknown>(endpoints.adminDistanceChargesUpsert, { distanceChargeItems: rows }),

  weightCharges: (p: ListParams = {}) =>
    api.getPaged<WeightCharge>(endpoints.adminWeightCharges.slice(0, -1), {
      params: { page: p.page ?? 1, take: p.take ?? 20, order: "DESC" },
    }),
  saveWeightCharge: (
    payload: {
      min_weight: number;
      max_weight: number;
      delivery_charge: number;
      state_id?: string;
      country_id?: string;
    },
    id?: string,
  ) =>
    id
      ? api.put<WeightCharge>(`${endpoints.adminWeightCharges}${id}`, payload)
      : api.post<WeightCharge>(endpoints.adminWeightCharges, payload),
  deleteWeightCharge: (id: string) => api.delete<unknown>(`${endpoints.adminWeightCharges}${id}`),

  // ──────────────────────────────── Uploads ────────────────────────────────
  /** Uploads an image and returns its public URL. */
  uploadImage: async (file: File): Promise<string> => {
    const form = new FormData();
    form.append("file", file);
    const res = await api.postEnvelope<{ Location?: string; url?: string }>(
      endpoints.uploadImage,
      form,
    );
    const data = (res.data ?? {}) as { Location?: string; url?: string };
    const url =
      data.Location ?? data.url ?? (res as { Location?: string }).Location ?? (res as { url?: string }).url;
    if (!url) throw new Error("The upload finished but no image URL came back.");
    return url;
  },
};

export interface InvoicePayload {
  from_name: string;
  from_mail: string;
  issue_date: string;
  to_name: string;
  to_mail: string;
  due_date: string;
  invoice_address: string;
  delivery_address: string;
  invoice_item: InvoiceItem[];
}
