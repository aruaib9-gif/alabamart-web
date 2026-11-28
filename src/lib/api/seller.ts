import { api } from "./client";
import { endpoints } from "./endpoints";
import type {
  Order,
  ProductSummary,
  SellerDashboard,
  SettlementSummary,
  StoreProfile,
} from "@/types/domain";

export interface ProductDraft {
  name: string;
  title: string;
  description: string;
  specifications?: string;
  brand?: string;
  sku?: string;
  bar_code?: string;
  category: number | string;
  subCategory: number | string;
  price: number;
  retail_rate: number;
  unit: number;
  product_weight?: number;
  image?: string;
  productImages?: Array<{ url: string; type?: string }>;
  status?: boolean;
}

export const seller = {
  /**
   * The signed-in seller's store. `storeId` is for cache keying only: with an
   * id in the path the endpoint 404s; without one it reads the token.
   */
  store: (_storeId?: string | number) => api.get<StoreProfile>(endpoints.sellerStore),

  updateStore: (payload: Record<string, unknown>) =>
    api.put<StoreProfile>(endpoints.sellerStoreUpdate, payload),

  /**
   * The figures arrive beside the envelope (`totalOrders`, `totalProducts`,
   * `orderTotal`, `orders`), not in `data`, which is an empty array.
   */
  dashboard: async (storeId: string | number): Promise<SellerDashboard> => {
    const env = (await api.getEnvelope<unknown>(`${endpoints.sellerDashboard}${storeId}`)) as unknown as {
      totalOrders?: number;
      totalProducts?: number;
      orderTotal?: number;
      orders?: Array<{ orderDate: string; orderCount: string }>;
    };
    return {
      totalOrders: env.totalOrders,
      totalProducts: env.totalProducts,
      totalRevenue: env.orderTotal,
      ordersByDay: env.orders ?? [],
    };
  },

  /**
   * The store's catalogue, hidden products included. `products/bystore` only
   * 302s here with a relative Location the browser would resolve against this
   * site, so call the store-scoped search directly.
   */
  products: (
    storeId: string | number,
    params: { page?: number; take?: number; search?: string } = {},
  ) =>
    api.getPaged<ProductSummary>(endpoints.searchSingle, {
      params: {
        storeId,
        page: params.page ?? 1,
        take: params.take ?? 20,
        query: params.search,
        order: "DESC",
      },
    }),

  product: (id: string | number) => api.get<ProductSummary>(`${endpoints.productBySeller}${id}`),

  createProduct: (draft: ProductDraft) => api.post<ProductSummary>(endpoints.productCreate, draft),

  updateProduct: (id: string | number, draft: Partial<ProductDraft>) =>
    api.put<ProductSummary>(`${endpoints.productUpdate}${id}`, draft),

  setProductStatus: (id: string | number, status: boolean) =>
    api.put<unknown>(`${endpoints.productStatus}${id}`, { status }),

  deleteProduct: (id: string | number) => api.delete<unknown>(`${endpoints.productDelete}${id}`),

  /**
   * The seller's orders. `storeId` is accepted for cache keying only: the
   * endpoint derives the store from the bearer token and 404s if an id is
   * appended to the path.
   */
  orders: (_storeId: string | number, params: { page?: number; take?: number; status?: string } = {}) =>
    api.getPaged<Order>(endpoints.ordersByStore, {
      params: {
        page: params.page ?? 1,
        take: params.take ?? 20,
        status: params.status,
        order: "DESC",
      },
    }),

  order: (id: string | number) => api.get<Order>(`${endpoints.orderDetailSeller}${id}`),

  updateOrderStatus: (id: string | number, status: string) =>
    api.put<unknown>(`${endpoints.updateOrderStatus}${id}`, { status }),

  /**
   * The seller's own settlement figures. `storeId` is for cache keying only:
   * the backend reads the store from the token and answers 403 to a seller
   * who puts their own store id in the path.
   */
  settlementSummary: (_storeId?: string | number) =>
    api.get<SettlementSummary>(endpoints.settlementSummary),

  settlementHistory: (_storeId?: string | number, params: { page?: number; take?: number } = {}) =>
    api.getPaged<Record<string, unknown>>(endpoints.settlementHistory, {
      params: { page: params.page ?? 1, take: params.take ?? 20, order: "DESC" },
    }),

  paymentSplits: (params: { page?: number; take?: number } = {}) =>
    api.getPaged<Record<string, unknown>>(endpoints.paymentSplitsStore, {
      params: { page: params.page ?? 1, take: params.take ?? 20 },
    }),

  /** The store's payout account; the backend resolves the store from the token. */
  payoutAccount: () =>
    api.get<{ account_name_or_code?: string | null; account_number?: string | null; store_name?: string; status?: string } | null>(
      endpoints.sellerAccountDetails,
    ),

  updatePayoutAccount: (payload: { account_name_or_code: string; account_number: string }) =>
    api.put<unknown>(endpoints.sellerAccountDetails, payload),

  banks: () => api.get<Array<{ name: string; code: string }>>(endpoints.paystackBanks),

  resolveAccount: (account_number: string, bank_code: string) =>
    api.get<{ account_name: string }>(endpoints.paystackResolveAccount, {
      params: { account_number, bank_code },
    }),
};
