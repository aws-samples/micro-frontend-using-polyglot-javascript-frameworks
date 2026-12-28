import { InjectionToken } from '@angular/core';

// Returns the Cognito id token of the signed-in user. Supplied by the container app at mount.
export type AuthTokenProvider = () => Promise<string>;

export const AUTH_TOKEN_PROVIDER = new InjectionToken<AuthTokenProvider>('AUTH_TOKEN_PROVIDER');
