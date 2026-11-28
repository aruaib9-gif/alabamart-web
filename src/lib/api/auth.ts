import { api } from "./client";
import { endpoints } from "./endpoints";
import type { AuthSession, AuthUser } from "@/types/domain";
import { normaliseUser } from "@/store/auth-store";

/**
 * The login endpoints answer with the session *beside* the envelope's `data`:
 *
 *   { statusCode, status, message, data: {...user}, token, refreshToken }
 *
 * So `data` is the user and the tokens are siblings of it. Unwrapping to
 * `data` — which every other endpoint wants — would drop the session on the
 * floor, which is why these calls use `postEnvelope` and normalise here.
 */
interface RawLoginBody {
  data?: AuthUser;
  user?: AuthUser;
  token?: string;
  accessToken?: string;
  refreshToken?: string | null;
  [key: string]: unknown;
}

function toSession(body: RawLoginBody): AuthSession {
  const token = body.token ?? body.accessToken ?? "";
  const user = (body.data ?? body.user) as AuthUser | undefined;

  if (!token) {
    throw new Error("Sign in succeeded but no session token was returned.");
  }
  if (!user) {
    throw new Error("Sign in succeeded but no account details were returned.");
  }

  return { token, refreshToken: body.refreshToken ?? null, user: normaliseUser(user) };
}

async function signInRequest(path: string, payload: unknown): Promise<AuthSession> {
  const body = (await api.postEnvelope<AuthUser>(path, payload, {
    anonymous: true,
  })) as unknown as RawLoginBody;
  return toSession(body);
}

export interface SignupPayload {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  code: string;
  password: string;
}

export const auth = {
  login: (email: string, password: string) =>
    signInRequest(endpoints.login, { email, password }),

  loginWithPhone: (phone: string, code: string, password: string) =>
    signInRequest(endpoints.loginPhone, { phone, code, password }),

  loginWithGoogle: (idToken: string) =>
    signInRequest(endpoints.loginGoogle, { idToken }),

  signup: (payload: SignupPayload) =>
    api.post<{ message?: string; user?: AuthUser }>(endpoints.signup, payload, { anonymous: true }),

  logout: () => api.get<unknown>(endpoints.logout),

  forgotPassword: (email: string) =>
    api.post<unknown>(endpoints.forgotPassword, { email }, { anonymous: true }),

  resetPassword: (token: string, password: string) =>
    api.post<unknown>(endpoints.resetPassword, { token, password }, { anonymous: true }),

  acceptAdminInvite: (
    token: string,
    payload: { password: string; first_name?: string; last_name?: string },
  ) =>
    api.post<unknown>(
      endpoints.adminInviteAccept,
      { token, ...payload },
      { anonymous: true, headers: { Authorization: `Bearer ${token}` } },
    ),

  emailAvailable: async (email: string) => {
    try {
      await api.get<unknown>(`${endpoints.checkEmail}${encodeURIComponent(email)}`, {
        anonymous: true,
      });
      return true;
    } catch {
      return false;
    }
  },

  me: (userId: string | number, token?: string) =>
    api.get<AuthUser>(`${endpoints.me}${userId}`, { token }),

  switchRole: (role: string) => api.patch<AuthUser>(endpoints.activeRole, { role }),
};
