import { provideHttpClient } from '@angular/common/http';
import { ApplicationRef, createComponent, provideZonelessChangeDetection } from '@angular/core';
import { createApplication } from '@angular/platform-browser';

import { AUTH_TOKEN_PROVIDER, AuthTokenProvider } from './app/auth-token-provider';
import { OrderWidgetComponent } from './app/order-widget.component';

export interface OrderWidgetOptions {
  productId: string;
  getAuthToken: AuthTokenProvider;
  // The container's navigation, so "View orders" does not reload the page
  viewOrders: () => void;
}

// One Angular application serves every widget on the page; each card only adds a component to it
let widgetApp: Promise<ApplicationRef> | undefined;

export function mount(host: HTMLElement, options: OrderWidgetOptions): () => void {
  widgetApp ??= createApplication({
    providers: [
      provideZonelessChangeDetection(),
      provideHttpClient(),
      { provide: AUTH_TOKEN_PROVIDER, useValue: options.getAuthToken }
    ]
  });

  // Angular owns this element; host stays React's
  const root = host.appendChild(document.createElement('orders-order-widget'));
  let unmounted = false;
  let destroy: (() => void) | undefined;

  widgetApp.then((app) => {
    if (unmounted) {
      return;
    }
    const widget = createComponent(OrderWidgetComponent, { environmentInjector: app.injector, hostElement: root });
    widget.setInput('productId', options.productId);
    widget.setInput('viewOrders', options.viewOrders);
    app.attachView(widget.hostView);
    destroy = () => {
      app.detachView(widget.hostView);
      widget.destroy();
    };
  }).catch((err) => console.error('Failed to start the order widget', err));

  return () => {
    unmounted = true;
    destroy?.();
    root.remove();
  };
}
