import { api } from "./client";
import { endpoints } from "./endpoints";
import type { Address, AuthUser, Order, ProductSummary } from "@/types/domain";

export const account = {
  profile: (userId: string | number) => api.get<AuthUser>(`${endpoints.me}${userId}`),

  updateName: (first_name: string, last_name: string) =>
    api.put<AuthUser>(endpoints.updateName, { first_name, last_name }),

  updatePhone: (phone: string, code: string) =>
    api.put<AuthUser>(endpoints.updatePhone, { phone, code }),

  changePassword: (userId: string | number, oldPassword: string, newPassword: string) =>
    api.put<unknown>(`${endpoints.changePassword}${userId}`, { oldPassword, newPassword }),

  addresses: (userId: string | number) => api.get<Address[]>(`${endpoints.addresses}${userId}`),

  createAddress: (payload: Partial<Address>) => api.post<Address>(endpoints.address, payload),

  updateAddress: (id: string | number, payload: Partial<Address>) =>
    api.put<Address>(`${endpoints.address}${id}`, payload),

  deleteAddress: (id: string | number) => api.delete<unknown>(`${endpoints.address}${id}`),

  setDefaultAddress: (id: string | number) =>
    api.put<unknown>(`${endpoints.addressSetDefault}${id}`),

  orders: (params: { page?: number; take?: number } = {}) =>
    api.getPaged<Order>(endpoints.myOrders, {
      params: { page: params.page ?? 1, take: params.take ?? 10 },
    }),

  order: (id: string | number) => api.get<Order>(`${endpoints.orderDetailUser}${id}`),

  cancelOrder: (id: string | number, reason?: string) =>
    api.put<unknown>(`${endpoints.cancelOrder}${id}`, { reason }),

  wishlist: () => api.getPaged<ProductSummary & { wishlistId?: number }>(endpoints.wishlistAll),

  addToWishlist: (productId: string | number) =>
    api.post<unknown>(endpoints.wishlist, { productId }),

  removeFromWishlist: (id: string | number) => api.delete<unknown>(`${endpoints.wishlist}${id}`),

  notifications: () => api.getPaged<Record<string, unknown>>(endpoints.notifications),

  markNotificationRead: (id: string | number) =>
    api.put<unknown>(`${endpoints.notificationRead}${id}`),
};
