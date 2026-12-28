# How the apps fit together

The container holds each team's app under its route, and the Orders team's widget sits inside each Catalog product card.

![Components of the Micro-Frontend Store](images/microfrontend-components.svg)

## Module Federation

Each app is its own webpack build with the Module Federation plugin. The Catalog and Orders builds each write a `remoteEntry.js` that lists the modules they expose. The container names both builds as remotes. The first time a page needs one, the container fetches both `remoteEntry.js` files so the apps agree on the shared libraries. The Orders app brings its own Angular.

![Module Federation in the store](images/microfrontend-module-federation.svg)

The three webpack configs, shortened to the Module Federation settings:

```js
// frontend/react-container-app/webpack.config.js: the remote domains come from build environment variables
remotes: {
  reactCatalogApp: `reactCatalogApp@${reactCatalogAppUrl}/remoteEntry.js`,
  angularOrdersApp: `angularOrdersApp@${angularOrdersAppUrl}/remoteEntry.js`
},
shared: { 'react': { singleton: true }, 'react-dom': { singleton: true }, 'react-router': { singleton: true } }

// frontend/react-catalog-app/webpack.config.js
name: 'reactCatalogApp',
exposes: { './CatalogApp': './src/components/CatalogApp' },
shared: { 'react': { singleton: true }, 'react-dom': { singleton: true }, 'react-router': { singleton: true } }

// frontend/angular-orders-app/webpack.config.js
name: 'angularOrdersApp',
exposes: { './OrdersApp': './src/mountApp.ts', './OrderWidget': './src/mountOrderWidget.ts' }
```

The container renders the Catalog like any lazy React component, under its route. A boundary around each remote shows a message in place of an app that fails to load, so the rest of the store keeps working.

```tsx
// frontend/react-container-app/src/components/app.tsx
const CatalogApp = React.lazy(() => import('reactCatalogApp/CatalogApp').then((remote) => ({ default: remote.CatalogApp })));

<Route path="/catalog/*" element={<Remote team={CATALOG_TEAM}><CatalogApp getAuthToken={getAuthToken} renderOrder={renderOrder} /></Remote>} />
```

## Running Angular inside React

React cannot render an Angular component, so each Angular module exports a `mount(host, options)` function. It starts Angular inside the element it is given and returns the function that stops it. The Angular app is zoneless, so loading it does not patch `Promise` or timers for the rest of the page.

The container calls `mount` from a small React component. React Router changes the URL with `pushState`, which Angular's router does not see, so the component also sends a `popstate` event on each change.

```tsx
// frontend/react-container-app/src/components/orders-app.tsx
export default function OrdersApp({ getAuthToken }: { getAuthToken: () => Promise<string> }) {
  const host = useRef<HTMLDivElement>(null);
  const { pathname, search } = useLocation();

  useEffect(() => mount(host.current as HTMLDivElement, { getAuthToken }), [getAuthToken]);

  useEffect(() => {
    window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }));
  }, [pathname, search]);

  return <div ref={host} />;
}
```

`frontend/react-container-app/src/components/order-widget.tsx` mounts `./OrderWidget` the same way, once per product card.

The Orders page is the Angular app, mounted this way inside the React container:

![Orders page](images/store-orders.png)

## Contracts between the apps

The two team apps share no code and do not call each other.

| What | How |
|---|---|
| Sign-in | The container passes each app a `getAuthToken` function, which returns the Cognito id token for the API calls. |
| Ordering a product | Each Catalog product card leaves a slot that the container fills with the Orders team's `./OrderWidget`. The Catalog passes it the product id only. |
| Price of an order | The Orders API looks the price up from the Catalog API with the caller's token. It ignores any price or user id sent by the browser. |
| Moving between pages | The URL. "View orders" in the order widget navigates to `/orders/history` through the container's router. |

```tsx
// frontend/react-container-app/src/components/app.tsx
const renderOrder = (productId: string) => (
  <RemoteBoundary name="Ordering">
    <Suspense fallback={null}><OrderWidget productId={productId} getAuthToken={getAuthToken} /></Suspense>
  </RemoteBoundary>
);
```

[Back to the main README](../README.md)
