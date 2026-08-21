import { queryOptions } from "@tanstack/react-query";
import {
  fetchCollection,
  fetchCollectionTiles,
  fetchCollections,
  fetchProductByHandle,
  fetchProducts,
} from "./shopify";

const FRESH = { staleTime: 5 * 60 * 1000, gcTime: 30 * 60 * 1000 };

export const collectionQuery = (handle: string, first = 48) =>
  queryOptions({
    queryKey: ["shopify", "collection", handle, first],
    queryFn: () => fetchCollection(handle, { first }),
    ...FRESH,
  });

export const collectionsQuery = () =>
  queryOptions({
    queryKey: ["shopify", "collections"],
    queryFn: () => fetchCollections(100),
    ...FRESH,
  });

export const collectionTilesQuery = (handles: string[]) =>
  queryOptions({
    queryKey: ["shopify", "collection-tiles", handles.join(",")],
    queryFn: () => fetchCollectionTiles(handles),
    ...FRESH,
  });

export const productQuery = (handle: string) =>
  queryOptions({
    queryKey: ["shopify", "product", handle],
    queryFn: () => fetchProductByHandle(handle),
    ...FRESH,
  });

export const productsQuery = (opts: {
  key: string;
  first?: number;
  query?: string;
  sortKey?: "BEST_SELLING" | "CREATED_AT" | "PRICE" | "TITLE" | "RELEVANCE";
  reverse?: boolean;
}) =>
  queryOptions({
    queryKey: ["shopify", "products", opts.key, opts],
    queryFn: () =>
      fetchProducts({
        ...(opts.first !== undefined ? { first: opts.first } : {}),
        ...(opts.query !== undefined ? { query: opts.query } : {}),
        ...(opts.sortKey !== undefined ? { sortKey: opts.sortKey } : {}),
        ...(opts.reverse !== undefined ? { reverse: opts.reverse } : {}),
      }),
    ...FRESH,
  });

export const searchQuery = (term: string) =>
  queryOptions({
    queryKey: ["shopify", "search", term],
    queryFn: () =>
      term
        ? fetchProducts({ first: 48, query: term, sortKey: "RELEVANCE" })
        : Promise.resolve([]),
    ...FRESH,
  });
