# React Container App

The React Container App puts the store together. It signs the customer in with Amazon Cognito, draws the header, the left column and the legend, and loads the React Catalog App and the Angular Orders App as remotes under their routes.

## Code

| Path | What it does |
|---|---|
| `src/components/app.tsx` | Cognito config, the routes, and an error boundary around each remote |
| `src/components/sign-in/` | The sign-in and create-account page |
| `src/components/header/`, `side-nav/`, `team-legend/` | The header, the left column with the Team boundaries button, and the legend |
| `src/components/orders-app.tsx`, `order-widget.tsx` | Mount the Angular Orders App and its order widget |
| `webpack.config.js` | The two remotes, the shared libraries, and the Content-Security-Policy |

## Build and hosting

The CDK app in [`infra`](../../infra/README.md) creates this app's CodeCommit repository, `microfrontend-react-container-app`, and an AWS Amplify Hosting app connected to its `main` branch. Every push to `main` builds and deploys the app. [CI/CD](../../docs/ci-cd.md) describes the pipeline, and the [main README](../../README.md#deploy) the deploy.

The CDK sets these build variables on the branch. A production build fails if any is missing.

| Variable | Value |
|---|---|
| `REACT_CATALOG_APP` | React Catalog App domain |
| `ANGULAR_ORDERS_APP` | Angular Orders App domain |
| `CATALOG_API`, `ORDERS_API` | The two API URLs. The container does not call them, but its Content-Security-Policy lets the page reach only these, the two app domains and Cognito |
| `COGNITO_REGION`, `COGNITO_USER_POOL_ID`, `COGNITO_CLIENT_ID` | The user pool and app client from the `Store-Auth` stack |

`customHttp.yml` adds security headers (HSTS, `nosniff`, no framing) on Amplify Hosting.

To run the app on your machine, see [Run locally](../../docs/run-locally.md).

[Back to the main README](../../README.md)
