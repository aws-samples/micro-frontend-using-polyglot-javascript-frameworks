# Angular Orders App

The Angular Orders App is the Orders team's app. It shows the customer's order history under `/orders`, provides the order control on each product card, and stores orders through the Orders API. It exposes two modules for the container, `./OrdersApp` and `./OrderWidget`, each a `mount(host, options)` function.

## Build and hosting

The CDK app in [`infra`](../../infra/README.md) creates this app's CodeCommit repository, `microfrontend-angular-orders-app`, and an AWS Amplify Hosting app connected to its `main` branch. Every push to `main` builds and deploys the app. The container loads the new version on its next page load, without a container build. See [CI/CD](../../docs/ci-cd.md).

The CDK sets one build variable on the branch, `ORDERS_API`, the Orders API URL. A production build fails without it.

To run the app on your machine, see [Run locally](../../docs/run-locally.md).

[Back to the main README](../../README.md)
