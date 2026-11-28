import { api, ApiError } from "./client";
import { endpoints } from "./endpoints";

/**
 * Sign-up for sellers. Every call here works without a
 * session except `createStoreForExistingUser`, which attaches a store to the
 * signed-in account.
 */

export interface StoreApplication {
  first_name: string;
  last_name: string;
  name: string;
  email: string;
  code: string;
  phone: string;
  password?: string;
  store_name: string;
  business_address: string;
  business_location: string;
  business_types: string[];
  trn_number: string;
  trade_lisc_no: string;
  settlement_bank: string;
  account_number: string;
  account_name_or_code: string;
  settlement_account_number: string;
  settlement_account_name: string;
  lat?: number;
  long?: number;
  seller_name: string;
  seller_country: string;
  id_issue_country: string;
  id_type: string;
  id_proof: string;
  trn_upload: string;
  logo_upload: string;
  status: "pending";
  userId?: string | number;
}

export const onboarding = {
  /**
   * Resolves to which field is already registered, or `null` when both are
   * free. The endpoint signals a clash with `status: false` and `type`.
   */
  takenField: async (email: string, phone: string): Promise<"email" | "phone" | "other" | null> => {
    try {
      await api.post<unknown>(endpoints.checkUserExists, { email, phone }, { anonymous: true });
      return null;
    } catch (e) {
      if (e instanceof ApiError && e.status < 500) {
        const type = (e.body as { type?: string } | undefined)?.type;
        return type === "email" || type === "phone" ? type : "other";
      }
      throw e;
    }
  },

  businessTypes: () =>
    api.get<Array<{ id: string; name: string; description?: string }>>(endpoints.businessTypes, {
      anonymous: true,
      params: { order: "DESC" },
    }),

  banks: () =>
    api.get<Array<{ name: string; code: string; active?: boolean }>>(endpoints.paystackBanks, {
      anonymous: true,
    }),

  resolveAccount: (account_number: string, bank_code: string) =>
    api.get<{ account_name: string; account_number: string }>(endpoints.paystackResolveAccount, {
      anonymous: true,
      params: { account_number, bank_code },
    }),

  /**
   * Uploads a KYC document and returns its URL. The endpoint answers with the
   * URL as plain text rather than JSON, so this bypasses the JSON client.
   */
  uploadDocument: async (file: File): Promise<string> => {
    const form = new FormData();
    form.append("file", file);
    const res = await fetch(`/bff/${endpoints.uploadFile}`, { method: "POST", body: form });
    const text = (await res.text()).trim();
    if (!res.ok) {
      let message = "Upload failed";
      try {
        const body = JSON.parse(text) as { message?: string | { message?: string } };
        message = typeof body.message === "string" ? body.message : (body.message?.message ?? message);
      } catch {
        /* plain-text error */
      }
      throw new Error(message);
    }
    const url = text.replace(/^"|"$/g, "");
    if (!/^https?:\/\//.test(url)) throw new Error("The upload finished but no file link came back.");
    return url;
  },

  createStore: (payload: StoreApplication) =>
    api.post<unknown>(endpoints.sellerRegister, payload, { anonymous: true }),

  createStoreForExistingUser: (payload: StoreApplication) =>
    api.post<unknown>(endpoints.sellerRegisterExisting, payload),

  createIndividualSeller: (payload: {
    name: string;
    email: string;
    code: string;
    phone: string;
    gender: string;
    age: number;
    language: string;
    education?: string;
    business_location: string;
    visa_status: string;
    interest: string;
  }) => api.post<unknown>(endpoints.individualSellerRegister, payload, { anonymous: true }),
};
