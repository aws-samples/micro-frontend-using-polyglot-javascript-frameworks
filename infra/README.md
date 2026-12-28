# Infrastructure for the Micro-Frontend Store

This folder holds the AWS CDK app that deploys the whole sample: the user pool, the two APIs, a code repository per app and the Amplify Hosting apps. The Lambda code it bundles lives in [`backend/catalog-service`](../backend/catalog-service/README.md) and [`backend/orders-service`](../backend/orders-service/README.md).

## Code layout

| Path | What it holds |
|---|---|
| `app.ts` | The CDK app: creates the stacks in order and passes each one the values it needs |
| `stacks/` | One file per stack |
| `constructs/service-api.ts` | The API Gateway settings both APIs share |

## Stacks

`cdk deploy --all` creates them in this order:

| Stack | Resources |
|---|---|
| microfrontend-react-container-app, microfrontend-react-catalog-app, microfrontend-angular-orders-app | An AWS CodeCommit repository per app, with the app's folder from `frontend/` as its first commit |
| Store-Hosting-Apps | An AWS Amplify Hosting app per micro-frontend, connected to its repository, with its build spec, and a role that can only pull those three repositories |
| Store-Auth | The Amazon Cognito user pool, with email sign-in and self sign-up, and the app client the container signs in with |
| Catalog-Service | API Gateway REST API and the Catalog Lambda function |
| Orders-Service | API Gateway REST API, the Orders Lambda function and the Orders DynamoDB table |
| Store-Hosting-Branches | The `main` branch of each Amplify app, with its build variables filled in from the stacks above |

The branches are a separate stack because their build variables need the API URLs, while the APIs need the container's domain from `Store-Hosting-Apps`.

Both APIs use the same settings from `constructs/service-api.ts`: an Amazon Cognito user pool authorizer, throttling at 10 requests per second with bursts of 20, and CORS for the allowed origins only. CDK bundles each function from its folder in `backend/` with esbuild at synth time, using that service's lockfile. The stacks are the Catalog-Service and Orders-Service boxes in the [architecture diagram](../README.md#architecture-on-aws).

## Allowed origins

The APIs always allow the container's Amplify domain. To call them from another origin, such as `http://localhost:8080` when you [run the apps locally](../docs/run-locally.md), pass it as context; separate several with commas. `*` is rejected.

```console
npx cdk deploy --all -c allowedOrigins=http://localhost:8080
```

## Deploy

Follow the [deploy steps in the main README](../README.md#deploy). There is no separate build step: `cdk synth` and `cdk deploy` bundle the Lambda code with esbuild. To deploy one team's stack on its own, see [CI/CD](../docs/ci-cd.md#backend).

`cdk-outputs.json` holds:

| Stack | Output | Use |
|---|---|---|
| Store-Hosting-Branches | `StoreUrl` | The store's address |
| Store-Hosting-Branches | `containerFirstBuild`, `catalogFirstBuild`, `ordersFirstBuild` | The command that starts each app's first build |
| Store-Auth | `UserPoolId`, `UserPoolClientId` | The user pool and app client, also needed to [run the apps locally](../docs/run-locally.md) |
| Catalog-Service, Orders-Service | `CatalogApiUrl`, `OrdersApiUrl` | The two API URLs |

[Back to the main README](../README.md)
