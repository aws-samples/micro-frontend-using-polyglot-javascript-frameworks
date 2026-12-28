# Run locally

The three apps can run on your machine against the deployed APIs and user pool.

1. Deploy the sample with the [steps in the main README](../README.md#deploy), adding the local origin so the APIs answer the local container:

   ```console
   npx cdk deploy --all --outputs-file ./cdk-outputs.json -c allowedOrigins=http://localhost:8080
   ```

2. Run `npm ci` in each app folder, then start each app in its own terminal, from the repository root. The values come from `infra/cdk-outputs.json`:

   ```console
   cd frontend/react-catalog-app && CATALOG_API=<CatalogApiUrl> npm start
   ```

   ```console
   cd frontend/angular-orders-app && ORDERS_API=<OrdersApiUrl> npm start
   ```

   ```console
   cd frontend/react-container-app && COGNITO_USER_POOL_ID=<UserPoolId> COGNITO_CLIENT_ID=<UserPoolClientId> npm start
   ```

3. The container opens `http://localhost:8080` and loads the Catalog and Orders apps from ports 8081 and 8082. Edits to any app reload in the browser.

[Back to the main README](../README.md)
