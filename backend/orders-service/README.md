# Orders Service

The Orders Service is the Orders team's API: the orders each customer places. It runs on AWS Lambda behind Amazon API Gateway and stores orders in a DynamoDB table.

## API

Every method requires an `Authorization: Bearer <Cognito id token>` header. The user is taken from the token, so a caller can only read and place its own orders.

| API | HTTP Verb | Purpose |
|---|---|---|
| /orders | GET | Lists the signed-in user's latest 50 orders, newest first |
| /orders | POST | Places an order. The body is `{ "productId": "p-102", "quantity": 2 }`, with a quantity from 1 to 100 |

The service reads the product's name and price from the [Catalog Service](../catalog-service/README.md) with the caller's token, so the price of an order always comes from the Catalog.

## Orders table

One partition per user, taken from the `sub` claim of the id token. Prices are stored in integer cents.

| Key | Data Type |
|---|---|
| userId | String (partition key) |
| orderId | String (sort key): creation time and a random id, so a query returns newest first |
| productId | String |
| name | String |
| price | Number |
| quantity | Number |
| total | Number |
| createdAt | String (ISO 8601) |

## Code layout

| Path | What it holds |
|---|---|
| `handler.ts` | The Lambda handler for both routes |
| `http.ts` | Header lookup, JSON responses with CORS for the allowed origins, and the caller's user id |
| `handler.test.ts` | Unit tests |

## Build and deploy

`npm ci && npm test` runs the unit tests. The `Orders-Service` stack in [`infra`](../../infra/README.md) bundles `handler.ts` with esbuild from this folder's lockfile and deploys it with the table. To deploy it on its own, see [CI/CD](../../docs/ci-cd.md#backend).

[Back to the main README](../../README.md)
