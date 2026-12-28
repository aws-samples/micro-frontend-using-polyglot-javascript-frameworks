# Catalog Service

The Catalog Service is the Catalog team's API: what the store sells. It runs on AWS Lambda behind Amazon API Gateway, and the product list ships with the function in `products.ts`, so the service has no table.

## API

Every method requires an `Authorization: Bearer <Cognito id token>` header.

| API | HTTP Verb | Purpose |
|---|---|---|
| /products | GET | Lists the products |
| /products/{productId} | GET | Returns one product, or 404 when it does not exist |

Prices are integer cents.

## Code layout

| Path | What it holds |
|---|---|
| `handler.ts` | The Lambda handler for both routes |
| `products.ts` | The product list |
| `http.ts` | Header lookup and JSON responses with CORS for the allowed origins |
| `handler.test.ts` | Unit tests |

## Build and deploy

`npm ci && npm test` runs the unit tests. The `Catalog-Service` stack in [`infra`](../../infra/README.md) bundles `handler.ts` with esbuild from this folder's lockfile and deploys it. To deploy it on its own, see [CI/CD](../../docs/ci-cd.md#backend).

[Back to the main README](../../README.md)
