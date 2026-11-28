/**
 * Envelope types for the Alaba Marketplace REST API.
 *
 * Every successful response is shaped:
 *   { statusCode, status: true, message, data, meta? }
 *
 * Every failure is shaped:
 *   { statusCode, message: string | { message, error, statusCode }, path, requestId, timestamp }
 */

export interface PageMeta {
  page: number;
  take: number;
  itemCount: number;
  /** The API is inconsistent: some endpoints send `totalPages`, others `pageCount`. */
  totalPages?: number;
  pageCount?: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface ApiEnvelope<T> {
  statusCode: number;
  status: boolean;
  message: string;
  data: T;
  meta?: PageMeta;
}

export interface ApiErrorBody {
  statusCode: number;
  message: string | { message: string; error: string; statusCode: number };
  path?: string;
  requestId?: string;
  timestamp?: string;
}

/** A page of results, normalised so callers never branch on meta naming. */
export interface Paged<T> {
  items: T[];
  page: number;
  take: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export const EMPTY_PAGE: Paged<never> = {
  items: [],
  page: 1,
  take: 0,
  totalItems: 0,
  totalPages: 0,
  hasNextPage: false,
  hasPreviousPage: false,
};

export function toPaged<T>(items: T[], meta?: PageMeta): Paged<T> {
  const take = meta?.take ?? items.length;
  const totalItems = meta?.itemCount ?? items.length;
  return {
    items,
    page: meta?.page ?? 1,
    take,
    totalItems,
    totalPages: meta?.totalPages ?? meta?.pageCount ?? (take > 0 ? Math.ceil(totalItems / take) : 0),
    hasNextPage: meta?.hasNextPage ?? false,
    hasPreviousPage: meta?.hasPreviousPage ?? false,
  };
}
