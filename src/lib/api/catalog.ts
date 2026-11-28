import { api, tryGet } from "./client";
import { endpoints } from "./endpoints";
import type { Paged } from "@/types/api";
import { toPaged } from "@/types/api";
import { slugify } from "@/lib/utils/format";
import type {
  Banner,
  Category,
  SubCategory,
  Offer,
  ProductDetail,
  ProductSummary,
  SiteSettings,
  StoreProfile,
  StoreSummary,
} from "@/types/domain";

export type SortKey = "relevance" | "newest" | "price_asc" | "price_desc" | "rating";

export interface ProductQuery {
  query?: string;
  category?: string | number;
  subCategory?: string | number;
  store?: string | number;
  minPrice?: number;
  maxPrice?: number;
  sort?: SortKey;
  page?: number;
  take?: number;
}

/** Translates our sort key into the API's `order` + `price` pair. */
function sortParams(sort: SortKey = "relevance") {
  switch (sort) {
    case "price_asc":
      return { price: "ASC", order: "ASC" };
    case "price_desc":
      return { price: "DESC", order: "DESC" };
    case "newest":
      return { price: "RAND", order: "DESC" };
    case "rating":
      return { price: "RAND", order: "DESC" };
    default:
      return { price: "RAND", order: "ASC" };
  }
}


/**
 * `product_search/multi` groups its results by store: each entry is a store
 * carrying a `productList`. `product_search/single` returns a flat product
 * array. Callers want products either way, so both are normalised here.
 */
interface StoreGroupResult extends Partial<StoreSummary> {
  id: string;
  store_name: string;
  productList?: ProductSummary[];
}

function isStoreGroup(value: unknown): value is StoreGroupResult {
  return Boolean(value) && Array.isArray((value as StoreGroupResult).productList);
}

export interface ProductSearchResult extends Paged<ProductSummary> {
  /**
   * True when the upstream grouped by store. The paging metadata then counts
   * stores, not products, so `totalItems` is a store count and `storeCount`
   * echoes it for display.
   */
  groupedByStore: boolean;
  storeCount: number | null;
}


// ── Categories ──────────────────────────────────────────────────────────────
//
// `GET category/` is the real, public category tree: 13 top-level "Lines"
// with their sub-categories nested. Top-level entries arrive as `id` with no
// slug, so one is derived from the name and the shape is normalised here.
//
// `category/featured` is NOT this list — it returns a handful of featured
// *sub-categories* left over from an older seed, which is why it must not be
// used to build the storefront navigation.

interface RawCategory {
  id?: string | number;
  _id?: string | number;
  name?: string;
  description?: string | null;
  image?: string | null;
  sub_categories?: SubCategory[];
}

function toCategory(raw: RawCategory): Category {
  const name = raw.name ?? "Unnamed";
  return {
    id: String(raw.id ?? raw._id ?? ""),
    name,
    description: raw.description ?? null,
    image: raw.image ?? null,
    slug: slugify(name),
    sub_categories: Array.isArray(raw.sub_categories) ? raw.sub_categories : [],
  };
}

/** What a `/category/<slug>` URL turned out to point at. */
export type ResolvedCategory =
  | { kind: "category"; category: Category }
  | { kind: "subcategory"; subCategory: SubCategory; parent: Category | null };

/**
 * Resolves a URL slug against the tree. Top-level slugs are derived from the
 * name ("television-line"); sub-category slugs come from the API
 * ("samsung-phones"). Both share the `/category/[slug]` route.
 */
export function resolveCategorySlug(
  tree: Category[],
  slug: string,
): ResolvedCategory | null {
  const wanted = slug.toLowerCase();

  const category = tree.find((c) => c.slug === wanted);
  if (category) return { kind: "category", category };

  for (const parent of tree) {
    const subCategory = parent.sub_categories.find(
      (sub) => (sub.slug ?? "").toLowerCase() === wanted,
    );
    if (subCategory) return { kind: "subcategory", subCategory, parent };
  }
  return null;
}

/** Every sub-category in the tree, flattened. */
export function allSubCategories(tree: Category[]): SubCategory[] {
  return tree.flatMap((c) => c.sub_categories);
}

export const catalog = {
  settings: () =>
    api.get<SiteSettings>(endpoints.settings, { anonymous: true, revalidate: 300 }),

  /** Home banners. */
  banners: () => api.get<Banner[]>(endpoints.landing, { anonymous: true, revalidate: 300 }),

  /**
   * The category tree that drives all storefront navigation. Public, so it
   * works for signed-out visitors.
   */
  categoryTree: async (): Promise<Category[]> => {
    const raw = await api.get<RawCategory[]>(endpoints.categoryTree, {
      anonymous: true,
      revalidate: 600,
    });
    return (Array.isArray(raw) ? raw : [])
      .map(toCategory)
      .filter((c) => c.id && c.name);
  },

  /**
   * Featured sub-categories for merchandising rails. Separate from the tree,
   * and currently carries stale data on the dev backend — never use it for
   * navigation.
   */
  featuredSubCategories: () =>
    api.get<SubCategory[]>(endpoints.featuredCategories, {
      anonymous: true,
      revalidate: 600,
    }),

  offers: () => api.getPaged<Offer>(endpoints.offers, { anonymous: true, revalidate: 300 }),

  /**
   * The main product feed: store-balanced and randomised, which is what the
   * home grid and the endless "Just for you" rail are built on.
   */
  feed: (params: { page?: number; take?: number; category?: string | number } = {}) =>
    api.getPaged<ProductSummary>(endpoints.marketplaceFeed, {
      anonymous: true,
      params: { page: params.page ?? 1, take: params.take ?? 24, category: params.category },
      revalidate: 60,
    }),

  featuredByPosition: (position: 1 | 2 | 3 | 4, take = 12) =>
    api.getPaged<ProductSummary>(endpoints.featuredByPosition(position), {
      anonymous: true,
      params: { take },
      revalidate: 120,
    }),

  /**
   * Search. `settings.type` decides the endpoint: a "multi" marketplace
   * searches across stores, a "single" one searches one catalog.
   */
  search: async (
    q: ProductQuery,
    mode: "multi" | "single" = "single",
  ): Promise<ProductSearchResult> => {
    const { price, order } = sortParams(q.sort);
    const env = await api.getEnvelope<unknown[]>(
      mode === "multi" ? endpoints.searchMulti : endpoints.searchSingle,
      {
        anonymous: true,
        params: {
          query: q.query,
          category: q.category,
          subCategory: q.subCategory,
          store_id: q.store,
          min_price: q.minPrice,
          max_price: q.maxPrice,
          price,
          order,
          page: q.page ?? 1,
          take: q.take ?? 24,
        },
      },
    );

    const raw = Array.isArray(env.data) ? env.data : [];
    const grouped = raw.length > 0 && isStoreGroup(raw[0]);

    const products: ProductSummary[] = grouped
      ? (raw as StoreGroupResult[]).flatMap((group) =>
          (group.productList ?? []).map((product) => ({
            ...product,
            // The grouped shape omits per-product store details; graft the
            // group's store on so cards can credit the seller.
            storeDetails: {
              id: group.id,
              store_name: group.store_name,
              slug: group.slug,
              logo_upload: group.logo_upload ?? null,
              cover_image: group.cover_image ?? null,
              averageRating: group.averageRating ?? 0,
              ratings: group.ratings ?? 0,
            },
          })),
        )
      : (raw as ProductSummary[]);

    const page = toPaged(products, env.meta);
    return {
      ...page,
      // In grouped mode the metadata counts stores; keep its paging but say so.
      totalItems: env.meta?.itemCount ?? products.length,
      groupedByStore: grouped,
      storeCount: grouped ? (env.meta?.itemCount ?? raw.length) : null,
    };
  },

  product: (pid: string) =>
    api.get<ProductDetail>(`${endpoints.productDetail}${encodeURIComponent(pid)}`, {
      anonymous: true,
      revalidate: 60,
    }),

  related: (categoryId: number | string, take = 10) =>
    api.getPaged<ProductSummary>(endpoints.searchSingle, {
      anonymous: true,
      params: { category: categoryId, take, page: 1 },
      revalidate: 120,
    }),

  autocomplete: (search: string) =>
    tryGet(
      () =>
        api.get<Array<{ name?: string; title?: string; slug?: string; pid?: string }>>(
          endpoints.autocomplete,
          { anonymous: true, params: { search } },
        ),
      "autocomplete",
    ),

  storeProfile: (slug: string) =>
    // `category` here is the store's sub-categories, not departments.
    api.get<{ store: StoreProfile; category: SubCategory[]; banners: Banner[] }>(
      `${endpoints.storeInfo}${encodeURIComponent(slug)}`,
      { anonymous: true, revalidate: 120 },
    ),

  storeProducts: (storeId: string | number, params: { page?: number; take?: number } = {}) =>
    api.getPaged<ProductSummary>(`${endpoints.marketplaceFeedStore}/${storeId}/products`, {
      anonymous: true,
      params: { page: params.page ?? 1, take: params.take ?? 24 },
      revalidate: 60,
    }),

  /**
   * Public store directory.
   *
   * `coorporate_store/topstore` 404s on the current backend, so the
   * marketplace feed's store list — same shape, public, and the one the feed
   * itself is balanced across — is tried first and the legacy path kept as a
   * fallback for deployments that still serve it.
   */
  topStores: async (): Promise<Paged<StoreSummary>> => {
    const feed = await tryGet(
      () =>
        api.getPaged<StoreSummary>(endpoints.marketplaceFeedStore, {
          anonymous: true,
          params: { page: 1, take: 24 },
          revalidate: 600,
        }),
      "marketplace stores",
    );
    if (feed && feed.items.length > 0) return feed;
    return api.getPaged<StoreSummary>(endpoints.topStores, {
      anonymous: true,
      revalidate: 600,
    });
  },


};

/** Non-throwing variants for page sections that should degrade, not explode. */
export const catalogSafe = {
  banners: () => tryGet(catalog.banners, "banners"),
  categoryTree: async () => (await tryGet(catalog.categoryTree, "categoryTree")) ?? [],
  offers: () => tryGet(catalog.offers, "offers"),
  feed: (params?: Parameters<typeof catalog.feed>[0]) =>
    tryGet(() => catalog.feed(params), "feed"),
  featuredByPosition: (position: 1 | 2 | 3 | 4, take?: number) =>
    tryGet(() => catalog.featuredByPosition(position, take), `featured-${position}`),
  topStores: () => tryGet(catalog.topStores, "topStores"),
  settings: () => tryGet(catalog.settings, "settings"),
};

export type { Paged };
