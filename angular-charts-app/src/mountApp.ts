import 'zone.js';
import { enableProdMode } from '@angular/core';
import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';

import { AppModule } from './app/app.module';
import { AUTH_TOKEN_PROVIDER, AuthTokenProvider } from './app/auth-token-provider';

enableProdMode();

interface AuthDetails {
  getAuthToken: AuthTokenProvider;
};

const mount = (authDetails: AuthDetails) => {
  platformBrowserDynamic([{ provide: AUTH_TOKEN_PROVIDER, useValue: authDetails.getAuthToken }])
    .bootstrapModule(AppModule)
    .catch(err => console.error(err));
};

export { mount };
