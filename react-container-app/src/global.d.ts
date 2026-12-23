declare module 'angularChartsApp/angularChartsApp' {
  export function mount(hostElement: HTMLElement, options: { getAuthToken: () => Promise<string> }): () => void;
}

declare module 'reactChartsDataApp/ChartData' {
  export { ChartData } from 'reactChartsDataApp/ChartData';
}

declare module "*.png" {
  const value: any;
  export = value;
}

declare module '*.css';