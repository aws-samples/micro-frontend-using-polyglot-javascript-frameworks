# CI/CD

Each of the three apps has its own pipeline in AWS Amplify Hosting, so each team ships without waiting for the others. The backend has no pipeline: you deploy each team's stack with the AWS CDK.

![How a change ships](images/microfrontend-ci-cd.svg)

## Frontend apps

Each app is an Amplify Hosting app connected to the `main` branch of its own AWS CodeCommit repository. The CDK app creates both: the `Store-Hosting-Apps` stack creates the apps with their build spec, and `Store-Hosting-Branches` creates the branches with their build variables.

On every push to `main`, Amplify:

1. Installs Node 26 on the Amazon Linux 2023 build image, then the dependencies with `npm ci`.
2. Runs `npm run build`, which lints the app and then builds it for production. A lint error or a missing build variable fails the build, and the app's domain keeps serving the previous version.
3. Publishes the build output to the app's domain, with the security headers from the app's `customHttp.yml`.

| App | Repository | Build output | Build environment variables |
|---|---|---|---|
| React Container App | `microfrontend-react-container-app` | `build/` | `REACT_CATALOG_APP`, `ANGULAR_ORDERS_APP`, `CATALOG_API`, `ORDERS_API`, `COGNITO_REGION`, `COGNITO_USER_POOL_ID`, `COGNITO_CLIENT_ID` |
| React Catalog App | `microfrontend-react-catalog-app` | `build/` | `CATALOG_API` |
| Angular Orders App | `microfrontend-angular-orders-app` | `dist/` | `ORDERS_API` |

The CDK creates each repository with the app's folder from this repository as its first commit, and the deploy steps start the first build of each app. After that, push changes to the app's CodeCommit repository with git, and Amplify builds them. To change a build variable, change it in `infra/app.ts` and deploy `Store-Hosting-Branches`.

## Releasing one team's app on its own

The container loads each remote's `remoteEntry.js` from that app's domain at runtime, so a new Catalog or Orders release reaches customers on their next page load without a container build. Amplify serves `remoteEntry.js` with `Cache-Control: public, max-age=0, s-maxage=31536000`, so browsers check for a new version on every load.

When a change touches a contract between the apps, such as the `mount` options or the `renderOrder` slot, release the app that provides the new version first and keep the old one working until the app that uses it has been released.

## Backend

Deploy from your clone of this repository, in the `infra` directory. Each team's API is its own stack:

```console
npx cdk deploy Catalog-Service
npx cdk deploy Orders-Service
```

`cdk deploy` also deploys the stacks a stack depends on, such as `Store-Auth` and, for the Orders stack, `Catalog-Service`. Unchanged stacks are skipped. Add `--exclusively` to deploy only the stack you name.

[Back to the main README](../README.md)
