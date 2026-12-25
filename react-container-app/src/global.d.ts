declare module 'angularChartsApp/angularChartsApp' {
  export function mount(hostElement: HTMLElement, options: { getAuthToken: () => Promise<string> }): () => void;
}

declare module 'reactChartsDataApp/ChartData' {
  import type { ComponentType } from 'react';
  export const ChartData: ComponentType<{ getAuthToken: () => Promise<string> }>;
}

declare module "*.png" {
  const value: any;
  export = value;
}

declare module '*.css';