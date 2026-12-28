# React Catalog App

The React Catalog App is the Catalog team's app. It shows the product list and each product page under `/catalog`, reads the products from the Catalog API, and exposes `./CatalogApp` for the container to load. Each product card leaves a slot that the container fills with the Orders team's order widget.

## Build and hosting

The CDK app in [`infra`](../../infra/README.md) creates this app's CodeCommit repository, `microfrontend-react-catalog-app`, and an AWS Amplify Hosting app connected to its `main` branch. Every push to `main` builds and deploys the app. The container loads the new version on its next page load, without a container build. See [CI/CD](../../docs/ci-cd.md).

The CDK sets one build variable on the branch, `CATALOG_API`, the Catalog API URL. A production build fails without it.

To run the app on your machine, see [Run locally](../../docs/run-locally.md).

[Back to the main README](../../README.md)
