import { APP_BASE_HREF } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { ApplicationRef, provideZonelessChangeDetection } from '@angular/core';
import { createApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';

import { AUTH_TOKEN_PROVIDER, AuthTokenProvider } from './app/auth-token-provider';
import { OrdersComponent, routes } from './app/orders.component';

export interface MountOptions {
  getAuthToken: AuthTokenProvider;
}

// Mounts the Orders app inside host and returns the unmount the container calls when the user leaves /orders.
// Zoneless, so loading this remote does not patch Promise or timers for the rest of the page.
export function mount(host: HTMLElement, options: MountOptions): () => void {
  // Angular owns this element; host stays React's
  const root = host.appendChild(document.createElement('orders-root'));
  let appRef: ApplicationRef | undefined;
  let unmounted = false;

  createApplication({
    providers: [
      provideZonelessChangeDetection(),
      provideRouter(routes),
      { provide: APP_BASE_HREF, useValue: '/orders' },
      provideHttpClient(),
      { provide: AUTH_TOKEN_PROVIDER, useValue: options.getAuthToken }
    ]
  }).then((ref) => {
    // Unmount can arrive before bootstrap finishes (React StrictMode mounts twice in dev)
    if (unmounted) {
      ref.destroy();
      return;
    }
    appRef = ref;
    ref.bootstrap(OrdersComponent, root);
  }).catch((err) => console.error('Failed to start the Orders app', err));

  return () => {
    unmounted = true;
    appRef?.destroy();
    root.remove();
  };
}
