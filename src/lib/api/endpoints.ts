/**
 * Every upstream path the app touches, in one place.
 *
 * Paths are relative to the API base. Trailing slashes and the odd mixed
 * casing (`Auth/`, `subCategory/`) are deliberate — they mirror the upstream
 * routes exactly.
 */
export const endpoints = {
  // Auth
  login: "auth/login",
  loginPhone: "auth/phone-login",
  loginGoogle: "auth/google-login",
  signup: "auth/signup",
  refreshToken: "auth/refresh-token",
  logout: "auth/signout/",
  logoutAll: "auth/signoutall/",
  forgotPassword: "auth/forgot-password",
  resetPassword: "auth/reset-password",
  /**
   * Admins reset through `auth/forgot-password` and `auth/reset-password` like
   * everyone else: the old app's `admin/auth/*` pair 404s on the backend.
   */
  adminInviteAccept: "users/admin-invite/accept",
  verifyEmail: "auth/verify-email",
  checkEmail: "auth/checkEmail/",
  checkPhone: "auth/checkphone/",

  // Account
  me: "user/details/",
  refreshUser: "user/refresh-user/",
  updateName: "user/update-name",
  updateEmail: "user/update-email",
  updatePhone: "user/update-Phone",
  updatePhoto: "user/update-photo/",
  changePassword: "user/update-password/",
  activeRole: "users/me/active-role",

  // Storefront catalog
  landing: "landing",
  settings: "settings/",
  /** The public category tree: top-level departments with nested children. */
  categoryTree: "category/",
  /** Featured *sub*-categories for rails — not the navigation tree. */
  featuredCategories: "category/featured",
  /** Flat category list; requires auth. */
  categories: "category/all",
  subCategories: "subCategory/all",
  offers: "offers/",
  marketplaceFeed: "marketplace-feed/products",
  marketplaceFeedStore: "marketplace-feed/stores",
  featuredByPosition: (position: 1 | 2 | 3 | 4) => `featured-products/position/${position}`,
  searchSingle: "product_search/single",
  searchMulti: "product_search/multi",
  productDetail: "product_search/details/",
  autocomplete: "product_search/autocomplete",
  boostedCategory: "product_search/boosted-category",
  recentProducts: "store_search/all/products/recent",
  recommendations: "store_search/all/products/recommend",

  // Stores
  storeInfo: "store_search/info/",
  storeProducts: "store_search/all/",
  storeByCategory: "store_search/store/subcategory",
  storeBanners: "store_search/banner/",
  topStores: "coorporate_store/topstore",

  // Cart & wishlist
  cart: "cart/",
  cartAll: "cart/all",
  cartClear: "cart/clear-all/",
  wishlist: "wishlist/",
  wishlistAll: "wishlist/all",

  // Addresses
  addresses: "address/all/",
  address: "address/",
  addressSetDefault: "address/setdefault/",

  // Delivery & payment
  calculateDelivery: "calculate_delivery/new",
  calculateDeliveryPublic: "calculate_delivery/public",
  paystackPublicKey: "paystack/public-key",
  paystackInitialize: "paystack/initialize",
  paystackInitializeSplit: "paystack/initialize-split",
  paystackInitializeGuest: "paystack/initialize-guest",
  paystackVerify: "paystack/verify",
  paystackVerifyGuest: "paystack/verify-guest",
  paystackBanks: "paystack-subaccounts/banks/supported",
  paystackResolveAccount: "paystack-subaccounts/banks/validate",

  // Orders — buyer
  /** Creates the order AND starts payment for a signed-in buyer. */
  order: "order/",
  /** Guest orders looked up by email. */
  guestOrdersByEmail: "order/guest/orders",
  orderGuest: "order/guest",
  myOrders: "order/all",
  orderDetailUser: "order/get_one/user/",
  cancelOrder: "order/cancel_order/",
  trackOrder: "order/track/",
  productReviews: "productsReviews/",
  storeReview: "storereview/create",

  // Orders — seller / admin
  /** Seller order list. Takes no store id — the backend reads it from the token. */
  ordersByStore: "order/store",
  ordersAll: "order/getall",
  orderDetailSeller: "order/get_one/seller/",
  orderDetailAdmin: "order/get_one/admin/",
  updateOrderStatus: "order/update_status/",
  updateOrderPayment: "order/update_payment/",
  guestOrdersAll: "order/guest/all",
  guestOrdersStore: "order/guest/store",

  // Seller — store & products
  sellerStore: "coorporate_store/details/",
  sellerStoreUpdate: "coorporate_store/update",
  sellerDashboard: "coorporate_store/dashboard/",
  sellerRegister: "coorporate_store/create",
  sellerRegisterExisting: "coorporate_store/createexist",
  individualSellerRegister: "individual_seller/create",
  /** POST `{ email, phone }`; answers `status: false` with `type` when either is taken. */
  checkUserExists: "user/check_user/validate",
  businessTypes: "businesstype/",
  sellerAccountDetails: "coorporate_store/account/details",
  productsByStore: "products/bystore",
  productCreate: "products/create",
  productUpdate: "products/update/",
  productDelete: "products/delete/",
  productStatus: "products/update_status/",
  productBySeller: "products/seller/",
  productUploadExcel: "products/upload/",
  settlementSummary: "settlements/summary/",
  settlementHistory: "settlements/history/",
  paymentSplitsStore: "payment-splits/store",

  // Admin
  adminDashboard: "coorporate_store/dashboard/admin",
  adminCounts: "dashboard/count",
  adminStatistics: "dashboard/statistics",
  adminOrderStatistics: "dashboard/order_statistics",
  adminUsers: "user",
  /** Requires a status segment appended, e.g. `coorporate_store/pgn/approved`. */
  adminStores: "coorporate_store/pgn/",
  adminStoreStatus: "coorporate_store/status/",
  adminStoreDeactivate: "coorporate_store/deactivate/",
  adminIndividualSellers: "individual_seller/pgn",
  adminIndividualSellerStatus: "individual_seller/status/",
  adminCategory: "category/",
  adminSubCategory: "subCategory/",
  adminBanners: "banner/all/",
  adminBanner: "banner/",
  adminEnquiries: "Enquiry/get",
  adminSettlementCreate: "settlements/create",
  adminPaymentSplits: "payment-splits/admin/summary",
  adminBoostRequests: "boost-requests/",
  adminBoostApprove: "boost-requests/approve",
  adminBoostPriority: "boost-requests/priority",
  adminSubscriptionPlans: "subscription-plans",
  adminSubscriptionPlanPosition: "subscription-plans/featured-position",

  /** Full KYC record for any store, pending or approved. */
  adminStoreDetails: "coorporate_store/sellerdetails/",
  adminStoreRequestDocuments: "coorporate_store/send_mail",
  adminIndividualSeller: "individual_seller/",
  adminIndividualSellerRequestDocuments: "individual_seller/send_mail",

  /** `paystack-subaccounts/{id}/approve|reject`. */
  adminSubaccount: "paystack-subaccounts/",
  adminSubaccountsPending: "paystack-subaccounts/pending",

  /** Admin guest-order detail and status, keyed on the numeric `id`. */
  adminGuestOrderDetail: "order/guest/details/",
  adminGuestOrderStatus: "order/guest/update_status/",
  /** An order's status history, keyed on the numeric `id`. */
  orderStatusHistory: "orderStatus/all/",
  ordersByStoreId: "order/store/",
  ordersByUser: "order/user/",
  addressesByUser: "address/all/",

  adminSubCategoryPosition: "subCategory/position/",
  adminEnquiryDelete: "Enquiry/delete/",
  adminSettlementHistory: "settlements/history/",
  adminSettlementSummary: "settlements/summary/",
  adminManualSettlementAudit: "paystack/manual-settlement/audit",

  adminInvoices: "invoice/all",
  adminInvoice: "invoice/",
  adminInvoiceCreate: "invoice/create",

  adminNews: "newsandblogs/",

  adminUserInvite: "users/admin-invite",
  /** `users/{id}/assign-admin` (PATCH) and `users/{id}/upgrade-to-seller` (POST). */
  adminUserBase: "users/",
  adminDowngradeToBuyer: "users/downgrade-to-buyer",
  adminChangePassword: "auth/change-password",

  adminSettings: "settings/",
  adminBusinessTypes: "businesstype/",
  adminStates: "states/",
  adminCountries: "countries/",
  adminDeliveryCharges: "deliverycharge/",
  adminDeliveryChargesUpsert: "deliverycharge/upsert",
  adminDistanceCharges: "distancecharge/",
  adminDistanceChargesUpsert: "distancecharge/upsert",
  adminWeightCharges: "new-distance-charge/",

  // Uploads
  uploadFile: "img_compress/file",
  uploadImage: "img_compress/compress",
  uploadVideo: "img_compress/video",

  // Misc
  enquiry: "Enquiry/post",
  news: "newsandblogs/pgn",
  notifications: "notifications/all",
  notificationRead: "notifications/read/",
  states: "states",
  countries: "countries",
  subscriptionPlansActive: "subscription-plans/public/active",
} as const;
