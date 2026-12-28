import * as cdk from 'aws-cdk-lib';
import { AuthStack } from './stacks/auth-stack';
import { CatalogServiceStack } from './stacks/catalog-service-stack';
import { CodeRepositoryStack } from './stacks/code-repository-stack';
import { AppKey, HostingAppsStack, HostingBranchesStack } from './stacks/hosting-stack';
import { OrdersServiceStack } from './stacks/orders-service-stack';

const app = new cdk.App();

// Extra browser origins allowed to call the APIs, such as http://localhost:8080 for running the apps locally.
// The container's own Amplify domain is always allowed.
const extraOrigins: string[] = String(app.node.tryGetContext('allowedOrigins') || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

if (extraOrigins.includes('*')) {
    throw new Error('Context "allowedOrigins" must list the frontend origins, not "*"');
}

// Code repositories Amplify Hosting builds each micro-frontend from
const repositories = {} as Record<AppKey, CodeRepositoryStack['repository']>;
for (const [key, repo] of Object.entries({
    container: { id: 'Microfrontend-Container-App-CodeRepository', name: 'microfrontend-react-container-app', path: '../frontend/react-container-app/' },
    catalog: { id: 'Microfrontend-React-Catalog-App-CodeRepository', name: 'microfrontend-react-catalog-app', path: '../frontend/react-catalog-app/' },
    orders: { id: 'Microfrontend-Angular-Orders-App-CodeRepository', name: 'microfrontend-angular-orders-app', path: '../frontend/angular-orders-app/' }
}) as [AppKey, { id: string; name: string; path: string }][]) {
    repositories[key] = new CodeRepositoryStack(app, repo.id, { stackName: repo.name, repositoryName: repo.name, sourceCodePath: repo.path }).repository;
}

// Created first, so the APIs can allow the container's domain before any app is built
const hosting = new HostingAppsStack(app, 'Store-Hosting-Apps', { repositories });
const auth = new AuthStack(app, 'Store-Auth');
const allowedOrigins = [hosting.origin('container'), ...extraOrigins];

// One stack per team, so each service can be deployed on its own
const catalog = new CatalogServiceStack(app, 'Catalog-Service', { userPool: auth.userPool, allowedOrigins });
const orders = new OrdersServiceStack(app, 'Orders-Service', { userPool: auth.userPool, allowedOrigins, catalogApiUrl: catalog.apiUrl });

// The build variables of each app, filled from the stacks above
new HostingBranchesStack(app, 'Store-Hosting-Branches', {
    hosting,
    environment: {
        container: {
            REACT_CATALOG_APP: hosting.origin('catalog'),
            ANGULAR_ORDERS_APP: hosting.origin('orders'),
            CATALOG_API: catalog.apiUrl,
            ORDERS_API: orders.apiUrl,
            COGNITO_REGION: auth.region,
            COGNITO_USER_POOL_ID: auth.userPool.userPoolId,
            COGNITO_CLIENT_ID: auth.userPoolClient.userPoolClientId
        },
        catalog: { CATALOG_API: catalog.apiUrl },
        orders: { ORDERS_API: orders.apiUrl }
    }
});

app.synth();
