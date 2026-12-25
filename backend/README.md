# Backend for the Micro-Frontend Application

The Backend Application contains API code for the Micro-Frontend Application along the infrastructure as a code for creating AWS resources. 

API Code is written in NodeJS and deployed on AWS Lambda. APIs are responsible for creating and updating records on the DynamoDB Table. 

Infrastructure automation is performed using AWS CDK written in Typescript. CDK contains the code for AWS resources (AWS CodeCommit repositories for the Micro-Frontend apps, AWS Lambda, Amazon API Gateway, Amazon DynamoDB).

## Essential Components 

### 1: API Definition

Both methods require an `Authorization: Bearer <Cognito id token>` header. The user is taken from the token, so a caller can only read and write its own record.

| API | HTTP Verb | Purpose |
|------------------------|----------------------|--------------------------------------|
| /charts | GET | Leveraged to get chart data for the signed-in user |
| /charts | POST | Leveraged to update/create chart data for the signed-in user |

### 2: DynamoDB Table Definition

The partition key is the `sub` claim of the signed-in user, taken from the id token.

| Key | Data Type | 
|----------|-------------------------|
| userId | String (PK) |
| cameras | Number |
| chairs | Number |
| jeans | Number |
| laptops | Number |
| mobilePhones | Number |
| shirts | Number |
| shoes | Number |
| tables | Number |
| wardrobes | Number |

### 3: CDK code for AWS Resources

| Resources | Purpose | 
|----------|-------------------------|
| AWS CodeCommit | Code Repository for the three Micro-Frontend Apps, connected to Amplify Hosting |
| AWS Lambda Function | Runs the backend code. CDK bundles `lambda/index.ts` with esbuild at synth time | 
| AWS API Gateway | Front door and trigger for Lambda Function |
| Amazon Cognito user pool authorizer | Validates the caller's id token before the request reaches the Lambda function |

### 4: Deployment Context

The stack takes two context values, because both are specific to your deployment:

| Context value | Purpose |
|----------|-------------------------|
| userPoolId | Id of the Amazon Cognito user pool created by `amplify add auth` in the React Container App |
| allowedOrigins | Comma separated list of browser origins allowed to call the API, for example the React Container App domain. `*` is rejected |

All `cdk` commands (`bootstrap`, `synth`, `deploy`, `destroy`) need both values.

Deploy this stack in the same AWS account and region as the user pool.

## Deployment on AWS

![Backend Architecture](../additional-assets/microfrontend-backend.svg)

### Deployment of the above architecture on AWS

`Note: The Amazon Cognito user pool is created by the React Container App. Run Steps 1 to 5 of the` [React Container App deployment](../react-container-app/README.md) `first and keep the user pool id, then come back here.`
 
#### Step 1: Clone Repository

```console
git clone https://github.com/aws-samples/micro-frontend-using-polyglot-javascript-frameworks.git
cd micro-frontend-using-polyglot-javascript-frameworks/backend
```

#### Step 2: Install Dependencies 

```console
npm ci
```

`npm ci` installs the exact versions in `package-lock.json`, which covers `lambda/` as well because it is declared a workspace, and those installed versions are what CDK bundles into the function. `lambda/package-lock.json` is the file CDK reads to find the bundling root, so run `npm run lock:lambda` after changing `lambda/package.json` to keep it current.

There is no separate build step for the Lambda code. `cdk synth` and `cdk deploy` bundle `lambda/index.ts` with esbuild.

#### Step 3: Bootstrap Environment (Optional)

Bootstrap environment is required only for the first time when you are running CDK on the AWS account. Bootstrapping creates resources that may be needed to deploy your stack like an Amazon S3 bucket for storing files and IAM roles that grant permissions needed to perform deployments.

Pass the same context values as the deploy in Step 4.

```console
cdk bootstrap -c userPoolId=<cognito-user-pool-id> -c allowedOrigins=http://localhost:8080
```

#### Step 4: Deploy infrastructure on AWS 

Pass the Cognito user pool id and the browser origins allowed to call the API. The React Container App domain is only known after its hosting step, so use the local container origin for now and run the same command again with the real domain once the Container App is deployed.

```console
npm run lint
npx cdk deploy --all --outputs-file ./cdk-outputs.json -c userPoolId=<cognito-user-pool-id> -c allowedOrigins=http://localhost:8080
```

#### Step 5: Getting the Backend API URI 

Once the CDK deployment is successful, go to the *cdk-outputs.json* file present in the backend app, and copy the value of "APIGatewayURL". We would need API URL for the frontend apps. 

```json
{
  "Microfrontend-Backend": {
    "MicrofrontendBackendEndpoint1C1BC1A6": "https://<api-id>.execute-api.<region>.amazonaws.com/prod/",
    "APIGatewayURL": "https://<api-id>.execute-api.<region>.amazonaws.com/prod"
  }
}
```

The three CodeCommit repository stacks declare no outputs, so only the API stack appears in this file.

After completing the Backend App deployment, we can proceed with the Frontend Applications deployment.

[Let's deploy our first Micro-Frontend app, Angular Charts App.](../angular-charts-app/README.md)

[Go Back.](../README.md)