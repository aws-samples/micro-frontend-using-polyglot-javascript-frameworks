import { mount } from './mountApp';

// Standalone run has no Cognito session; the container app supplies the real token getter.
// Open /orders/history on this dev server: the app only routes under /orders.
const noAuthToken = () => Promise.reject(new Error('No Cognito id token: angular-orders-app was started standalone, run it through react-container-app'));

mount(document.getElementById('orders-app') as HTMLElement, { getAuthToken: noAuthToken });
