/* ProChimps — Shopify Storefront API client (2025-07) */

export const SHOPIFY_API_VERSION = "2025-07";
export const SHOPIFY_STORE_PERMANENT_DOMAIN = "prochimpsltd.myshopify.com";
export const SHOPIFY_STOREFRONT_URL = `https://${SHOPIFY_STORE_PERMANENT_DOMAIN}/api/${SHOPIFY_API_VERSION}/graphql.json`;
export const SHOPIFY_STOREFRONT_TOKEN = "191bdd2ce61c9cc061944567e4597632";

export type Money = { amount: string; currencyCode: string };

export type Variant = {
  id: string;
  title: string;
  sku?: string;
  price: number;
  compareAt?: number;
  currency: string;
  available: boolean;
  options: Array<{ name: string; value: string }>;
};

export type Product = {
  id: string;
  handle: string;
  title: string;
  description: string;
  image?: string;
  images: string[];
  price: number;
  compareAt?: number;
  currency: string;
  available: boolean;
  vendor: string;
  productType: string;
  options: Array<{ name: string; values: string[] }>;
  variants: Variant[];
  /** SKU of the first variant — shown under the product title. */
  sku?: string;
};

export type CollectionInfo = {
  handle: string;
  title: string;
  description: string;
  image?: string;
};

export async function storefrontApiRequest<T = unknown>(
  query: string,
  variables: Record<string, unknown> = {},
): Promise<T | undefined> {
  const response = await fetch(SHOPIFY_STOREFRONT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Storefront-Access-Token": SHOPIFY_STOREFRONT_TOKEN,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (response.status === 402) {
    console.error("Shopify Storefront API: payment required (billing plan inactive).");
    return undefined;
  }

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Shopify request failed [${response.status}]: ${body}`);
  }

  const data = (await response.json()) as {
    data?: T;
    errors?: Array<{ message: string }>;
  };

  if (data.errors?.length) {
    throw new Error(`Error calling Shopify: ${data.errors.map((e) => e.message).join(", ")}`);
  }

  return data.data;
}

/* ── Fragments & queries ──────────────────────────────────────────── */

const PRODUCT_FRAGMENT = `
  fragment ProductCore on Product {
    id
    title
    description
    handle
    vendor
    productType
    availableForSale
    priceRange { minVariantPrice { amount currencyCode } }
    compareAtPriceRange { minVariantPrice { amount currencyCode } }
    images(first: 6) { edges { node { url altText } } }
    options { name values }
    variants(first: 20) {
      edges {
        node {
          id
          title
          sku
          availableForSale
          price { amount currencyCode }
          compareAtPrice { amount currencyCode }
          selectedOptions { name value }
        }
      }
    }
  }
`;

const PRODUCTS_QUERY = `
  ${PRODUCT_FRAGMENT}
  query GetProducts($first: Int!, $query: String, $sortKey: ProductSortKeys, $reverse: Boolean) {
    products(first: $first, query: $query, sortKey: $sortKey, reverse: $reverse) {
      edges { node { ...ProductCore } }
    }
  }
`;

const PRODUCT_BY_HANDLE_QUERY = `
  ${PRODUCT_FRAGMENT}
  query GetProduct($handle: String!) {
    product(handle: $handle) { ...ProductCore }
  }
`;

const COLLECTION_QUERY = `
  ${PRODUCT_FRAGMENT}
  query GetCollection($handle: String!, $first: Int!, $sortKey: ProductCollectionSortKeys, $reverse: Boolean) {
    collection(handle: $handle) {
      handle
      title
      description
      image { url }
      products(first: $first, sortKey: $sortKey, reverse: $reverse) {
        edges { node { ...ProductCore } }
      }
    }
  }
`;

const COLLECTIONS_QUERY = `
  query GetCollections($first: Int!) {
    collections(first: $first, sortKey: TITLE) {
      edges { node { handle title description image { url } } }
    }
  }
`;

/* ── Mapping ──────────────────────────────────────────────────────── */

type RawMoney = Money | null;
type RawNode = {
  id: string;
  title: string;
  description: string;
  handle: string;
  vendor: string;
  productType: string;
  availableForSale: boolean;
  priceRange: { minVariantPrice: Money };
  compareAtPriceRange?: { minVariantPrice: RawMoney };
  images: { edges: Array<{ node: { url: string; altText: string | null } }> };
  options: Array<{ name: string; values: string[] }>;
  variants: {
    edges: Array<{
      node: {
        id: string;
        title: string;
        sku: string | null;
        availableForSale: boolean;
        price: Money;
        compareAtPrice: RawMoney;
        selectedOptions: Array<{ name: string; value: string }>;
      };
    }>;
  };
};

const num = (m?: RawMoney) => (m ? Number.parseFloat(m.amount) : 0);

function mapProduct(node: RawNode): Product {
  const images = node.images.edges.map((e) => e.node.url);
  const variants: Variant[] = node.variants.edges.map((e) => ({
    id: e.node.id,
    title: e.node.title,
    ...(e.node.sku ? { sku: e.node.sku } : {}),
    price: num(e.node.price),
    ...(num(e.node.compareAtPrice) > num(e.node.price)
      ? { compareAt: num(e.node.compareAtPrice) }
      : {}),
    currency: e.node.price.currencyCode,
    available: e.node.availableForSale,
    options: e.node.selectedOptions ?? [],
  }));
  const price = num(node.priceRange.minVariantPrice);
  const compareAt = num(node.compareAtPriceRange?.minVariantPrice);

  return {
    id: node.id,
    handle: node.handle,
    title: node.title,
    description: node.description ?? "",
    ...(images[0] ? { image: images[0] } : {}),
    images,
    price,
    ...(compareAt > price ? { compareAt } : {}),
    currency: node.priceRange.minVariantPrice.currencyCode,
    available: node.availableForSale,
    vendor: node.vendor ?? "",
    productType: node.productType ?? "",
    options: node.options ?? [],
    variants,
    ...(variants[0]?.sku ? { sku: variants[0].sku } : {}),
  };
}

export function formatMoney(amount: number, currency = "EUR") {
  try {
    return new Intl.NumberFormat("en-MT", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export function firstAvailableVariant(p: Product): Variant | undefined {
  return p.variants.find((v) => v.available) ?? p.variants[0];
}

export function discountPercent(p: Pick<Product, "price" | "compareAt">) {
  if (!p.compareAt || p.compareAt <= p.price) return 0;
  return Math.round(((p.compareAt - p.price) / p.compareAt) * 100);
}

/* ── Fetchers ─────────────────────────────────────────────────────── */

export async function fetchProducts(opts: {
  first?: number;
  query?: string;
  sortKey?: "BEST_SELLING" | "CREATED_AT" | "PRICE" | "TITLE" | "RELEVANCE";
  reverse?: boolean;
}): Promise<Product[]> {
  const data = await storefrontApiRequest<{
    products: { edges: Array<{ node: RawNode }> };
  }>(PRODUCTS_QUERY, {
    first: opts.first ?? 20,
    query: opts.query ?? null,
    sortKey: opts.sortKey ?? "BEST_SELLING",
    reverse: opts.reverse ?? false,
  });
  return (data?.products.edges ?? []).map((e) => mapProduct(e.node));
}

export async function fetchProductByHandle(handle: string): Promise<Product | null> {
  const data = await storefrontApiRequest<{ product: RawNode | null }>(
    PRODUCT_BY_HANDLE_QUERY,
    { handle },
  );
  return data?.product ? mapProduct(data.product) : null;
}

export async function fetchCollection(
  handle: string,
  opts: {
    first?: number;
    sortKey?: "BEST_SELLING" | "CREATED" | "PRICE" | "TITLE" | "MANUAL";
    reverse?: boolean;
  } = {},
): Promise<{ collection: CollectionInfo; products: Product[] } | null> {
  const data = await storefrontApiRequest<{
    collection:
      | (CollectionInfo & {
          image: { url: string } | null;
          products: { edges: Array<{ node: RawNode }> };
        })
      | null;
  }>(COLLECTION_QUERY, {
    handle,
    first: opts.first ?? 48,
    sortKey: opts.sortKey ?? "BEST_SELLING",
    reverse: opts.reverse ?? false,
  });

  const c = data?.collection;
  if (!c) return null;
  return {
    collection: {
      handle: c.handle,
      title: c.title,
      description: c.description ?? "",
      ...(c.image?.url ? { image: c.image.url } : {}),
    },
    products: c.products.edges.map((e) => mapProduct(e.node)),
  };
}

export async function fetchCollections(first = 100): Promise<CollectionInfo[]> {
  const data = await storefrontApiRequest<{
    collections: {
      edges: Array<{
        node: { handle: string; title: string; description: string; image: { url: string } | null };
      }>;
    };
  }>(COLLECTIONS_QUERY, { first });
  return (data?.collections.edges ?? []).map((e) => ({
    handle: e.node.handle,
    title: e.node.title,
    description: e.node.description ?? "",
    ...(e.node.image?.url ? { image: e.node.image.url } : {}),
  }));
}

/* Resolve a set of collection handles to live titles + images.
   Falls back to the collection's first product image when the
   collection itself has no image set in Shopify. */
export async function fetchCollectionTiles(
  handles: string[],
): Promise<Record<string, CollectionInfo & { productCount: number }>> {
  if (handles.length === 0) return {};
  const alias = (h: string, i: number) => `c${i}`;
  const query = `query CollectionTiles {
    ${handles
      .map(
        (h, i) => `${alias(h, i)}: collection(handle: ${JSON.stringify(h)}) {
          handle
          title
          description
          image { url }
          products(first: 1) { edges { node { images(first: 1) { edges { node { url } } } } } }
        }`,
      )
      .join("\n")}
  }`;

  type Raw = {
    handle: string;
    title: string;
    description: string | null;
    image: { url: string } | null;
    products: { edges: Array<{ node: { images: { edges: Array<{ node: { url: string } }> } } }> };
  } | null;

  const data = await storefrontApiRequest<Record<string, Raw>>(query);
  const out: Record<string, CollectionInfo & { productCount: number }> = {};
  handles.forEach((h, i) => {
    const c = data?.[alias(h, i)];
    if (!c) return;
    const productImage = c.products.edges[0]?.node.images.edges[0]?.node.url;
    const image = c.image?.url ?? productImage;
    out[c.handle] = {
      handle: c.handle,
      title: c.title,
      description: c.description ?? "",
      ...(image ? { image } : {}),
      productCount: c.products.edges.length,
    };
  });
  return out;
}
