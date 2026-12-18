import { enableProdMode } from '@angular/core';
import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';

import { AppModule } from './app/app.module';
import { AUTH_TOKEN_PROVIDER } from './app/auth-token-provider';

enableProdMode();

// Standalone run has no Cognito session; the container app supplies the real token getter.
const noAuthToken = () => Promise.reject(new Error('No Cognito id token: angular-charts-app was started standalone, run it through react-container-app'));

platformBrowserDynamic([{ provide: AUTH_TOKEN_PROVIDER, useValue: noAuthToken }])
  .bootstrapModule(AppModule)
  .catch(err => console.error(err));
