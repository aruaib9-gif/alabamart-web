import type { ApiEnvelope, ApiErrorBody, Paged, PageMeta } from "@/types/api";
import { toPaged } from "@/types/api";

/**
 * The single HTTP boundary between this app and the upstream REST API.
 *
 * Two things every caller gets for free:
 *   1. The `{ statusCode, status, message, data }` envelope is unwrapped, so
 *      callers work with `data` directly.
 *   2. A failed request throws `ApiError` rather than returning a falsy
 *      envelope, so `try/catch` and React Query error states both work.
 *
 * On the browser, requests go through `/bff/*` (a Next rewrite) to keep the
 * upstream host out of the client bundle and to sidestep CORS. On the server
 * they go straight to the upstream origin.
 */

const UPSTREAM =
  process.env.API_BASE_URL ??
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  "https://dev-backend.alabamarketplace.ng";

const isServer = typeof window === "undefined";

function resolveUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const clean = path.replace(/^\//, "");
  if (isServer) return `${UPSTREAM.replace(/\/$/, "")}/${clean}`;
  return `/bff/${clean}`;
}

export class ApiError extends Error {
  readonly status: number;
  readonly path?: string;
  readonly requestId?: string;
  readonly body?: unknown;

  constructor(message: string, status: number, opts: Partial<ApiErrorBody> = {}, body?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.path = opts.path;
    this.requestId = opts.requestId;
    this.body = body;
  }

  get isUnauthorized() {
    return this.status === 401;
  }
  get isForbidden() {
    return this.status === 403;
  }
  get isNotFound() {
    return this.status === 404;
  }
}

/** Pulls a human-readable string out of the several error shapes the API uses. */
export function readApiMessage(body: unknown, fallback: string): string {
  if (!body || typeof body !== "object") return fallback;
  const b = body as ApiErrorBody & { error?: string };
  const m = b.message;
  if (typeof m === "string" && m.trim()) return m;
  if (m && typeof m === "object") {
    // NestJS validation pipes send `message` as an array of field errors.
    const inner = (m as { message?: unknown }).message;
    if (Array.isArray(inner)) return inner.join(", ");
    if (typeof inner === "string" && inner.trim()) return inner;
    if (typeof m.error === "string" && m.error.trim()) return m.error;
  }
  if (typeof b.error === "string" && b.error.trim()) return b.error;
  return fallback;
}

// ───────────────────────── token plumbing ──────────────────────────────────
//
// The auth store registers itself here at module init, so the client can read
// the current token and persist a refreshed one without importing the store
// (which would be a cycle: store → client → store).

interface TokenBridge {
  getToken: () => string | null;
  getRefreshToken: () => string | null;
  onRefreshed: (token: string, refreshToken: string | null) => void;
  onRefreshFailed: () => void;
}

let bridge: TokenBridge | null = null;
export function registerTokenBridge(b: TokenBridge) {
  bridge = b;
}

let inFlightRefresh: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = bridge?.getRefreshToken();

  // With no refresh token we cannot tell an expired session from an endpoint
  // this account simply may not call. Signing out on the latter would throw
  // the user back to /login because one dashboard panel was forbidden, so
  // leave the session alone and let the individual request fail.
  if (!refreshToken) return null;
  try {
    const res = await fetch(resolveUrl("auth/refresh-token"), {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) throw new Error("refresh rejected");
    const json = await res.json();
    const token: string =
      json?.data?.token ?? json?.token ?? json?.data?.accessToken ?? json?.accessToken ?? "";
    if (!token) throw new Error("no token in refresh response");
    const nextRefresh: string = json?.data?.refreshToken ?? json?.refreshToken ?? refreshToken;
    bridge?.onRefreshed(token, nextRefresh);
    return token;
  } catch {
    bridge?.onRefreshFailed();
    return null;
  }
}

function getRefresh(): Promise<string | null> {
  inFlightRefresh ??= refreshAccessToken().finally(() => {
    inFlightRefresh = null;
  });
  return inFlightRefresh;
}

// ────────────────────────────── request ─────────────────────────────────────

export interface RequestOptions {
  /** Query string values. `undefined` and `null` entries are dropped. */
  params?: Record<string, string | number | boolean | undefined | null>;
  /** Explicit bearer token — used on the server, where there is no store. */
  token?: string | null;
  /** Skip the Authorization header entirely (guest endpoints). */
  anonymous?: boolean;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  /** Next.js fetch cache controls, server-side only. */
  cache?: RequestCache;
  revalidate?: number | false;
  tags?: string[];
}

interface InternalOptions extends RequestOptions {
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  /** Guards the single automatic retry after a token refresh. */
  _retried?: boolean;
}

function buildQuery(params: RequestOptions["params"]): string {
  if (!params) return "";
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    sp.append(key, String(value));
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

async function request<T>(path: string, opts: InternalOptions): Promise<ApiEnvelope<T>> {
  const token = opts.anonymous ? null : (opts.token ?? bridge?.getToken() ?? null);

  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...opts.headers,
  };

  let body: BodyInit | undefined;
  if (opts.body instanceof FormData) {
    body = opts.body; // let the browser set the multipart boundary
  } else if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(opts.body);
  }

  const next =
    isServer && (opts.revalidate !== undefined || opts.tags)
      ? { revalidate: opts.revalidate, tags: opts.tags }
      : undefined;

  const res = await fetch(resolveUrl(path) + buildQuery(opts.params), {
    method: opts.method,
    headers,
    body,
    signal: opts.signal,
    ...(opts.cache ? { cache: opts.cache } : {}),
    ...(next ? { next } : {}),
  });

  // A 401 on a request that carried a token means the token expired. Refresh
  // once and replay. A 401 without a token is just an unauthenticated endpoint
  // and must not kick the user to /login.
  if (res.status === 401 && token && !opts._retried && !isServer) {
    const fresh = await getRefresh();
    if (fresh) {
      return request<T>(path, { ...opts, token: fresh, _retried: true });
    }
  }

  const text = await res.text();
  let json: unknown = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      /* non-JSON body — handled below */
    }
  }

  if (!res.ok) {
    throw new ApiError(
      readApiMessage(json, res.statusText || "Request failed"),
      res.status,
      (json ?? {}) as ApiErrorBody,
      json,
    );
  }

  const envelope = (json ?? {}) as ApiEnvelope<T>;

  // Some endpoints return HTTP 200 with `status: false` for soft failures.
  if (envelope.status === false) {
    throw new ApiError(
      readApiMessage(json, "Request failed"),
      envelope.statusCode ?? res.status,
      (json ?? {}) as ApiErrorBody,
      json,
    );
  }

  return envelope;
}

/** Issues the request and returns `data`, discarding the envelope. */
async function unwrap<T>(path: string, opts: InternalOptions): Promise<T> {
  const env = await request<T>(path, opts);
  return env.data;
}

export const api = {
  get: <T>(path: string, opts: RequestOptions = {}) =>
    unwrap<T>(path, { ...opts, method: "GET" }),
  post: <T>(path: string, body?: unknown, opts: RequestOptions = {}) =>
    unwrap<T>(path, { ...opts, method: "POST", body }),
  put: <T>(path: string, body?: unknown, opts: RequestOptions = {}) =>
    unwrap<T>(path, { ...opts, method: "PUT", body }),
  patch: <T>(path: string, body?: unknown, opts: RequestOptions = {}) =>
    unwrap<T>(path, { ...opts, method: "PATCH", body }),
  delete: <T>(path: string, opts: RequestOptions = {}) =>
    unwrap<T>(path, { ...opts, method: "DELETE" }),

  /** Like `get`, but keeps the envelope so pagination metadata survives. */
  getEnvelope: <T>(path: string, opts: RequestOptions = {}) =>
    request<T>(path, { ...opts, method: "GET" }),

  /**
   * POST that returns the whole response body rather than just `data`.
   *
   * The auth endpoints put `token` and `refreshToken` *beside* `data` rather
   * than inside it, so unwrapping to `data` would silently drop the session.
   */
  postEnvelope: <T>(path: string, body?: unknown, opts: RequestOptions = {}) =>
    request<T>(path, { ...opts, method: "POST", body }) as Promise<
      ApiEnvelope<T> & Record<string, unknown>
    >,

  /** `get` for list endpoints: returns a normalised page. */
  getPaged: async <T>(path: string, opts: RequestOptions = {}): Promise<Paged<T>> => {
    const env = await request<T[]>(path, { ...opts, method: "GET" });
    const items = Array.isArray(env.data) ? env.data : [];
    return toPaged(items, env.meta as PageMeta | undefined);
  },
};

/**
 * Resolves to `null` instead of throwing. For optional data where a failure
 * should degrade a section rather than take down the page — a recommendations
 * rail, say.
 */
export async function tryGet<T>(
  fn: () => Promise<T>,
  label?: string,
): Promise<T | null> {
  try {
    return await fn();
  } catch (err) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(`[api] optional request failed${label ? ` (${label})` : ""}:`, err);
    }
    return null;
  }
}
