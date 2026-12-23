import 'zone.js';
import { NgModuleRef, enableProdMode } from '@angular/core';
import { platformBrowser } from '@angular/platform-browser';

import { AppModule, HOST_ELEMENT, UNMOUNT_SIGNAL } from './app/app.module';
import { AUTH_TOKEN_PROVIDER, AuthTokenProvider } from './app/auth-token-provider';

enableProdMode();

interface AuthDetails {
  getAuthToken: AuthTokenProvider;
};

// Returns an unmount function so the container can tear the app down on sign-out
const mount = (hostElement: HTMLElement, authDetails: AuthDetails): (() => void) => {
  let moduleRef: NgModuleRef<AppModule> | undefined;
  const unmount = new AbortController();

  platformBrowser()
    .bootstrapModule(AppModule, {
      applicationProviders: [
        { provide: HOST_ELEMENT, useValue: hostElement },
        { provide: UNMOUNT_SIGNAL, useValue: unmount.signal },
        { provide: AUTH_TOKEN_PROVIDER, useValue: authDetails.getAuthToken }
      ]
    })
    .then((ref) => {
      // Unmount can arrive before bootstrap finishes (React StrictMode mounts twice in dev)
      if (unmount.signal.aborted) {
        ref.destroy();
      } else {
        moduleRef = ref;
      }
    })
    .catch(err => console.error(err));

  return () => {
    unmount.abort();
    moduleRef?.destroy();
  };
};

export { mount };
