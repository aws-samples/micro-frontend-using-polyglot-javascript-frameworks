import type { ReactNode } from 'react';

// Prices are integer cents; icon is a Font Awesome solid icon name
export interface Product {
  productId: string;
  name: string;
  description: string;
  price: number;
  icon: string;
}

export type GetAuthToken = () => Promise<string>;

// Filled by the container with the Orders team's widget; the product id is all the Catalog hands over
export type RenderOrder = (productId: string) => ReactNode;

export class NotFoundError extends Error {}

const catalogApi = process.env.CATALOG_API_URL;

async function getJson<T>(path: string, getAuthToken: GetAuthToken): Promise<T> {
  const response = await fetch(`${catalogApi}${path}`, { headers: { Authorization: `Bearer ${await getAuthToken()}` } });
  if (response.status === 404) {
    throw new NotFoundError(path);
  }
  if (!response.ok) {
    throw new Error(`Catalog API ${path} answered ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export async function getProducts(getAuthToken: GetAuthToken): Promise<Product[]> {
  return (await getJson<{ products: Product[] }>('/products', getAuthToken)).products;
}

export function getProduct(productId: string, getAuthToken: GetAuthToken): Promise<Product> {
  return getJson<Product>(`/products/${encodeURIComponent(productId)}`, getAuthToken);
}

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export function formatPrice(cents: number): string {
  return currency.format(cents / 100);
}
