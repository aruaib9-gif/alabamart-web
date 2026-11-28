# AlabaMart

A rebuild of the Alaba Marketplace storefront, seller centre and admin console as a single
Next.js application — modelled on how Jumia and Temu structure a multi-vendor marketplace.

It talks to the **existing** Alaba Marketplace REST API
(`dev-backend.alabamarketplace.ng`); no database or backend of its own.

## Stack

| Concern | Choice | Why |
| --- | --- | --- |
| Framework | Next.js 15 (App Router) | Server components for catalogue pages, client islands for cart and consoles |
| Language | TypeScript, `strict` | Response shapes are modelled from the real API, not guessed |
| Styling | Tailwind CSS v4 | Token-driven theme in `src/app/globals.css`, no component library to fight |
| UI primitives | Own components over Radix | Accessible behaviour without inheriting someone else's visual language |
| Server state | TanStack Query | Caching, pagination and mutation states in the consoles |
| Client state | Zustand (persisted) | Cart, session and recently-viewed survive reloads |
| Charts | Recharts | Seller and admin dashboards |
| Icons | lucide-react | |

## Getting started

```bash
npm install
cp .env.example .env.local   # already present; edit if you point at another API
npm run dev
```

Open <http://localhost:3000>.

```bash
npm run build      # production build
npm run typecheck  # tsc --noEmit
npm run lint       # eslint
```

### Environment

| Variable | Purpose |
| --- | --- |
| `API_BASE_URL` | Upstream REST API, used server-side and by the `/bff` rewrite |
| `NEXT_PUBLIC_API_BASE_URL` | Fallback for the browser |
| `NEXT_PUBLIC_SITE_URL` | Canonical origin for metadata, sitemap and robots |
| `NEXT_PUBLIC_SITE_NAME` | Display name |
| `NEXT_PUBLIC_CURRENCY` | ISO code for price formatting (default `NGN`) |
| `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` | Optional; the backend also exposes it |

## Layout

```
src/
├── app/
│   ├── (storefront)/        Shop: home, search, category, product, store,
│   │                        cart, checkout, order confirmation, account, legal
│   ├── (auth)/              Sign in, register, password reset
│   ├── (console)/
│   │   ├── seller/          Seller centre
│   │   └── admin/           Admin console
│   ├── layout.tsx           Fonts, metadata, providers
│   ├── globals.css          Design tokens and base styles
│   ├── sitemap.ts, robots.ts, error.tsx, not-found.tsx
├── components/
│   ├── ui/                  Primitives (Button, Card, Price, Rating, DataTable…)
│   ├── layout/              Header, footer, nav, search bar, mobile tab bar
│   ├── product/             Cards, grid, rail, gallery, buy box
│   ├── cart/                Cart and checkout
│   ├── account/             Buyer account surfaces
│   ├── console/             Shared console shell + seller/ and admin/ screens
│   ├── auth/                Forms and the client route guard
│   └── providers/           Query client, toasts
├── lib/
│   ├── api/                 client.ts, endpoints.ts, and one module per domain
│   └── utils/               Formatting, product helpers, cn()
├── store/                   Zustand: auth, cart, UI
├── hooks/                   useAuth, useCart, useDebounce, useMediaQuery
└── types/                   api.ts (envelope), domain.ts (models)
```

## How the API layer works

Everything goes through `src/lib/api/client.ts`.

- **One envelope, unwrapped once.** The API answers
  `{ statusCode, status, message, data, meta? }`. Callers get `data`; `getPaged`
  normalises `meta` into a `Paged<T>` so nothing branches on `totalPages` vs `pageCount`.
- **Failures throw.** A non-2xx response, or a 200 carrying `status: false`, raises
  `ApiError` with the server's message extracted from the several shapes it uses. React
  Query error states and `try/catch` then both work.
- **Browser requests go through `/bff/*`**, a Next rewrite to the upstream origin. That
  keeps the API host out of the client bundle and avoids CORS. Server components call the
  origin directly and can use Next's fetch cache (`revalidate`, `tags`).
- **Token refresh is automatic and de-duplicated.** A 401 on a request that carried a token
  triggers one shared refresh and one replay. A 401 *without* a token is just an
  unauthenticated endpoint and never bounces the visitor to `/login`.
- **`tryGet` for optional data.** Home-page rails and other non-essential sections degrade
  to empty instead of taking the page down.

### Three API quirks worth knowing

1. **Search returns two different shapes.** `settings.type` decides which endpoint is used.
   `product_search/single` returns a flat product array; `product_search/multi` returns
   *stores*, each wrapping a `productList`. `catalog.search` normalises both and reports
   `groupedByStore`, because in grouped mode the paging metadata counts stores, not
   products — the results header says so rather than mislabelling the number.
2. **Several catalogue endpoints need auth.** `category/all`, `subCategory/all` and
   `banner/all` reject anonymous callers, so public pages use the category tree and
   `landing`, and the admin screens fall back to the public lists when a token is not
   available yet.
3. **The category tree is `GET category/`, not `category/featured`.** `category/` is
   public and returns the 13 top-level "Lines" with their sub-categories nested.
   `category/featured` returns a handful of *sub*-categories left over from an older
   seed (Tea & Coffee, Toners/Cartridges…) and must never drive navigation. Top-level
   entries arrive as `id` with **no slug**, so one is derived from the name; children
   carry real API slugs. Both levels share `/category/[slug]`, resolved against the
   tree by `resolveCategorySlug`. A department filters products by `category`, a
   sub-category by `subCategory`.

## Brand

Assets and values are taken from the previous build, not invented:

| Thing | Source | Value |
| --- | --- | --- |
| Mark | `src/assets/images/new-logo.jpeg` | `public/brand/alaba-logo.jpg` |
| Favicon | `src/app/icon.jpeg` | `src/app/icon.jpeg` |
| Name | `config/configuration.ts` → `NAME` | Alaba Marketplace |
| Primary colour | `config/configuration.ts` → `COLOR` | `#FF5F15` (`--color-brand-500`) |
| Tagline | header markup | "Shop smarter. Sell faster." |
| Contact | `config/configuration.ts` | info@alabamarketplace.ng · +234 911 735 6897 |

The mark is a JPEG with a baked-in orange gradient, so it is drawn as a rounded tile
(as the old header did) rather than floated on the page background — that is why it needs
no dark-mode variant. On brand-coloured surfaces the `inverse` tone adds a hairline ring
and drops the orange accent in the wordmark, which would otherwise vanish.

The multi-colour `logoBox*.png` wordmarks in the old repo are **legacy**: the `LOGO`
constant that points at them is never rendered. Don't reach for them.

The display name comes from `NEXT_PUBLIC_SITE_NAME`, so it is one env var to change.

## Checkout and payment

Payment is **Paystack only** — the previous build's other provider is commented out, and
there is no cash-on-delivery or offline bank-transfer path.

**Guests do not create an order.** There is no guest equivalent of `POST order/`. The whole
order travels to `paystack/initialize-guest` inside `order_payload`, and the backend
persists it only once payment verifies. A guest order therefore exists only after
`paystack/verify-guest` reports a paid transaction.

The flow, for both guests and signed-in buyers:

1. **Quote delivery** — `calculate_delivery/public` (guest) or `calculate_delivery/new`.
   Returns `token` *beside* the envelope, with the charge as `data.amount` (public) or
   `details.totalCharge` (authenticated). The endpoint validates hard: the cart line needs
   `name`, and the address needs `id`, `full_name`, `phone_no` and `is_guest` or it 400s.
   It also prices by weight, so only the first line at quantity 1 is sent — as the previous
   build did, to stop the charge scaling with basket size.
2. **Start payment** — `paystack/initialize-guest` (guest) or `POST order/` (authenticated,
   which creates the order *and* starts payment). `amount` is in **kobo**. The
   `delivery_token` from step 1 is required; an empty one is rejected.
3. **Redirect** the buyer to `data.authorization_url`.
4. **Return** to `/checkout/callback?reference=…` and verify, polling four times at five
   second intervals because the webhook and the redirect race each other.

### Two traps in verification

`paystack/verify-guest` answers **`status: true` for an abandoned payment** — the envelope
flag means "we reached Paystack", not "the buyer paid". The real state is `data.status`
(`success`, `abandoned`, `failed`, …). The previous build keys off the envelope flag, so it
shows a receipt and empties the cart for payments that never completed; this build keys off
the gateway state instead.

The cart is cleared **only** on a confirmed `success`, so an abandoned or failed payment
leaves the basket intact for a retry.

### Delivery geography

Charges key on the backend's `state_id`, so checkout uses `GET states` rather than a
hardcoded list. Lagos is nine delivery zones whose `description` holds the areas each one
covers; buyers pick an area and `lagosAreas()` maps it back to the zone id.

## Design system

Tokens live in `@theme` in `src/app/globals.css`: the brand orange `#FF5F15` for action,
the Alaba plum (`#a10244`) for secondary identity, a deep-rose `--color-deal` for
markdowns, and a single neutral ramp. Semantic variables (`--surface`, `--border-subtle`, `--text-primary`) are
redefined once for dark mode and exposed to Tailwind as `bg-surface`, `border-line`,
`text-fg` and friends, so components name intent rather than a specific grey.

Dark mode follows `prefers-color-scheme` and can be forced with `data-theme` on `<html>`.

## Auth and roles

The session lives in `localStorage` (Zustand, persisted), so the server cannot know who is
signed in. `RequireAuth` guards `/account`, `/seller` and `/admin` on the client, waiting for
hydration before redirecting. **This is for the experience, not for security** — the API
independently rejects unauthorised calls, which is what actually protects the data.

Sign-in routes by role: admins to `/admin`, sellers to `/seller`, buyers to `/account`.

## Admin console

Every screen from the previous admin panel is rebuilt under `/admin`:

| Area | Routes |
| --- | --- |
| Orders | `/orders`, `/orders/[orderId]`, `/guest-orders`, `/guest-orders/[id]` |
| Catalogue | `/products`, `/categories`, `/sub-categories`, `/banners` |
| People | `/sellers`, `/sellers/[id]`, `/seller-requests`, `/seller-requests/individual/[id]`, `/users`, `/users/[id]` |
| Approvals | `/boosts`, `/subaccounts` |
| Finance | `/settlements`, `/settlement-audit`, `/invoices` (+ new, view, edit) |
| Content | `/news`, `/enquiries` |
| System | `/settings` — general, contacts, business types, states, countries, delivery slabs, weight charges, subscription plans, password |

API behaviour the admin screens work around (confirmed against the dev backend):

- **`order/getall` ignores every query parameter** — no paging, status, search or date
  filter — and returns all orders with no `meta`. The orders table filters and pages on
  the client.
- **Admin order detail is keyed on the 12-digit `order_id`**, not the numeric `id`; the
  status endpoints take the numeric `id`. Some older orders 404 on detail, so the page
  falls back to the list row and the `orderStatus/all/{id}` history.
- **`order/guest/all` honours `status` and paging only.** Search loads every match for the
  status and narrows on the client.
- **`user` ignores `status`**, so there is no active/inactive filter; `name` search works.
  User rows carry `_id`, not `id`, and verification is `mail_verify`.
- **`dashboard/count`** answers `orderCount`, `guestOrderCount`, `productsCount`,
  `sellerCount`, `userCount`; `coorporate_store/dashboard/admin` returns an empty array.
- **Boost requests and subscription plans** page with `limit` and nest
  `{ data, pagination }` inside the envelope.
- **`products/bystore/{id}`** is a 302 to `product_search/single?storeId=`, which is
  called directly.
- **`payment-splits/admin/summary`** returns `{ splits, summary }`, not a list.

## What is deliberately not here

- **Image uploads** in the admin console go through `img_compress/compress`, with a URL
  field beside every picker. On the dev backend that endpoint currently fails with an
  invalid AWS key, so the URL field is what keeps catalogue edits unblocked until the
  bucket credentials are fixed server-side.
- **Admin product editing** is read-only. The upstream product write endpoints are scoped
  to the owning store, so there is no safe marketplace-wide write; admins act through the
  seller's own console.
- **Delivery partners** (delivery companies and drivers) are out of scope: there is no
  sign-up, admin approval or dashboard for them. Accounts that already carry the
  `driver` or `delivery_company` role still display correctly in the admin Users list,
  and the old `/seller/driver`-style links redirect to `/sell`.
- **Seller revenue charts** plot the orders actually loaded. The API has no time-series
  endpoint, and inventing a trend line would be worse than charting what is real.
