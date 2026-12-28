# Micro-Frontend Store: React and Angular micro-frontends on AWS

This sample is a small online store built as micro-frontends. Two teams each own one business area, from the page down to the database: the Catalog team builds in React and the Orders team in Angular. A React container app signs the customer in and loads each team's app at runtime with Webpack Module Federation. Every app and every API is built and deployed on its own, on AWS Amplify Hosting, Amazon API Gateway, AWS Lambda and Amazon DynamoDB.

![Micro-Frontend Store with Team boundaries on: the container in grey, the Catalog app in blue and the Orders widgets in red](docs/images/store-team-boundaries.png)

The **Team boundaries** button in the left column draws these outlines; the legend in the bottom-right corner shows the colours.

## Contents

- [How the store is split](#how-the-store-is-split)
- [Core micro-frontend concepts in this sample](#core-micro-frontend-concepts-in-this-sample)
- [Architecture on AWS](#architecture-on-aws)
- [Deploy](#deploy)
- [Go deeper](#go-deeper)

## How the store is split

Each team owns one business area end to end. The container owns only what every page shares.

| Part | Owner | What it does | Code |
|---|---|---|---|
| React Container App | Container | Signs the customer in with Amazon Cognito, draws the navigation and loads the other two apps under their routes | [`frontend/react-container-app`](frontend/react-container-app/README.md) |
| React Catalog App | Catalog team | Product list and product pages, under `/catalog` | [`frontend/react-catalog-app`](frontend/react-catalog-app/README.md) |
| Angular Orders App | Orders team | Order history under `/orders`, and the order control on each product card | [`frontend/angular-orders-app`](frontend/angular-orders-app/README.md) |
| Catalog API | Catalog team | `GET /products` and `GET /products/{productId}`. The product list ships with the Lambda function | [`backend/catalog-service`](backend/catalog-service/README.md) |
| Orders API | Orders team | `GET /orders` and `POST /orders`. Orders are stored in a DynamoDB table, one partition per user | [`backend/orders-service`](backend/orders-service/README.md) |

Both APIs accept only requests that carry a valid Cognito id token.

![Components of the Micro-Frontend Store](docs/images/microfrontend-components.svg)

## Core micro-frontend concepts in this sample

| Concept | What it means | In this sample |
|---|---|---|
| Vertical slices | Each team owns one business area, from the page to the database | Catalog team: React app and Catalog API. Orders team: Angular app, Orders API and Orders table |
| App shell | A thin container owns only what every page shares | The container handles sign-in, navigation, routes, and an error boundary per app. See [How the apps fit together](docs/how-it-works.md) |
| Runtime composition | Apps are combined in the browser, not at build time | Module Federation loads each app's `remoteEntry.js` the first time a page needs it. See [Module Federation](docs/how-it-works.md#module-federation) |
| Independent deployment | Each part ships on its own, without redeploying the others | One Amplify pipeline per app, and one CDK stack per API. See [CI/CD](docs/ci-cd.md) |
| Technology freedom | Each team picks its own framework | React for Catalog and Angular for Orders, joined by a `mount(host)` function. See [Running Angular inside React](docs/how-it-works.md#running-angular-inside-react) |
| Contracts, not shared code | Apps talk only through a few small, explicit interfaces | `getAuthToken()`, the `renderOrder(productId)` slot, and the URL. See [Contracts between the apps](docs/how-it-works.md#contracts-between-the-apps) |
| Shared dependencies | Libraries that must exist once on the page are loaded once | The container and the Catalog share one React, React DOM and React Router. See [Module Federation](docs/how-it-works.md#module-federation) |
| Fault isolation | One failing app doesn't take the page down | Each remote sits in its own error boundary, which shows a message in its place. See [Module Federation](docs/how-it-works.md#module-federation) |

Not covered: server-side or edge composition, a shared design system, and events between apps.

## Architecture on AWS

AWS Amplify Hosting serves each app from Amazon CloudFront and Amazon S3, and builds it from its own AWS CodeCommit repository on every push. Each team's API is its own CDK stack, `Catalog-Service` and `Orders-Service`, and the same CDK app creates the user pool, the repositories and the Amplify apps; the [infra README](infra/README.md) lists the stacks. The numbers follow one order from page load to the stored order.

![Architecture on AWS](docs/images/microfrontend-architecture.svg)

Both APIs check the caller's Cognito id token with a user pool authorizer and throttle requests. The container sets a Content-Security-Policy, and each app sends security response headers from its `customHttp.yml`.

## Deploy

One CDK app in [`infra`](infra/README.md) deploys everything: the Cognito user pool, the two APIs, a CodeCommit repository per app, and an Amplify Hosting app per micro-frontend with its build variables filled in.

### Prerequisites

| Name | Version |
|---|---|
| [Node.js](https://nodejs.org/en/download) | 26 |
| [CDK CLI](https://www.npmjs.com/package/aws-cdk) | 2.1151 |
| [AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html) | 2.27 or later |

The Node version is pinned in `.nvmrc`, and every package declares it as an `engines` floor, so `npm ci` warns when run on an older version.

### Steps

1. Clone the repository and install the dependencies of both services and of `infra`. The CDK app in `infra` bundles each service's Lambda code from its own folder, so all three need them:

   ```console
   git clone https://github.com/aws-samples/micro-frontend-using-polyglot-javascript-frameworks.git
   cd micro-frontend-using-polyglot-javascript-frameworks
   npm ci --prefix backend/catalog-service
   npm ci --prefix backend/orders-service
   npm ci --prefix infra
   cd infra
   ```

2. If you have not used the CDK in this account and region before, bootstrap it:

   ```console
   npx cdk bootstrap
   ```

3. Deploy all the stacks:

   ```console
   npx cdk deploy --all --outputs-file ./cdk-outputs.json
   ```

4. Start the first build of each app. Creating an Amplify branch does not build it, so `cdk-outputs.json` lists one ready-made command per app under `Store-Hosting-Branches` (`containerFirstBuild`, `catalogFirstBuild`, `ordersFirstBuild`). Run all three. Later pushes to each app's repository build on their own.

5. When the three builds finish, open `StoreUrl` from the same file and choose **Create account**. Cognito emails a code to confirm the address.

![Sign-in page](docs/images/store-sign-in.png)

### Clean up

In the `infra` directory, run `npx cdk destroy --all`. It deletes the APIs, the Orders table, the user pool, the Amplify apps and the CodeCommit repositories.

## Go deeper

| Guide | What it covers |
|---|---|
| [How the apps fit together](docs/how-it-works.md) | Module Federation, running Angular inside React, and the contracts between the apps |
| [CI/CD](docs/ci-cd.md) | How a change to each app and each API reaches production |
| [Run locally](docs/run-locally.md) | Running the three apps on your machine against the deployed APIs |

## References

- [Micro-frontends.org](https://micro-frontends.org/)
- [Buildingmicrofrontends.com](https://www.buildingmicrofrontends.com/)

## Security

See [CONTRIBUTING](CONTRIBUTING.md#security-issue-notifications) for more information.

## License

This sample code is made available under the MIT-0 license. See the LICENSE file.
