// Set at build time from the Cognito user pool the CDK creates
declare const COGNITO_USER_POOL_ID: string;
declare const COGNITO_CLIENT_ID: string;

// The contract each team's app exposes to this container
declare module 'angularOrdersApp/OrdersApp' {
  export function mount(host: HTMLElement, options: { getAuthToken: () => Promise<string> }): () => void;
}

declare module 'angularOrdersApp/OrderWidget' {
  export function mount(host: HTMLElement, options: { productId: string; getAuthToken: () => Promise<string>; viewOrders: () => void }): () => void;
}

declare module 'reactCatalogApp/CatalogApp' {
  import type { ComponentType, ReactNode } from 'react';
  export const CatalogApp: ComponentType<{ getAuthToken: () => Promise<string>; renderOrder?: (productId: string) => ReactNode }>;
}

declare module "*.png" {
  const value: any;
  export = value;
}

declare module '*.css';