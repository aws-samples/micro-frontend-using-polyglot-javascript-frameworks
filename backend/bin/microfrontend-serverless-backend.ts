import * as cdk from 'aws-cdk-lib';
import { LambdaDynamoDBApiStack } from '../src/lambda-dynamdb-api-stack';
import { CodeRepositoryStack } from '../src/code-commit-repository';
import { LambdaCICDStack } from '../src/lambda-ci-cd';

const app = new cdk.App();

// Cognito user pool created by `amplify add auth` in react-container-app, and the browser
// origins allowed to call the API. Both are deployment specific, so they come in as context.
const userPoolId = app.node.tryGetContext('userPoolId');
if (!userPoolId) {
    throw new Error('Missing required context "userPoolId". Deploy with: cdk deploy --all -c userPoolId=<pool-id> -c allowedOrigins=<origin>[,<origin>]');
}

const allowedOrigins: string[] = String(app.node.tryGetContext('allowedOrigins') || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

if (allowedOrigins.length === 0) {
    throw new Error('Missing required context "allowedOrigins". Deploy with: cdk deploy --all -c userPoolId=<pool-id> -c allowedOrigins=<origin>[,<origin>]');
}

if (allowedOrigins.includes('*')) {
    throw new Error('Context "allowedOrigins" must list the frontend origins, not "*"');
}

// Backend Services for the Microfrontend App
// Services - AWS Lambda, Amazon API Gateway and Amazon Dynamodb
const lambdaFunction = new LambdaDynamoDBApiStack(app, 'Microfrontend-Backend', {
    stackName: 'Microfrontend-Backend',
    dynamoDBTable: 'microfrontend-charts',
    userPoolId,
    allowedOrigins
});

// // Code Repository for the Microfrontend - React Container App
new CodeRepositoryStack(app, 'Microfrontend-Container-App-CodeRepository', {
    stackName: 'microfrontend-react-container-app',
    repositoryName: 'microfrontend-react-container-app',
    sourceCodePath: '../react-container-app/'
})

// Code Repository for the Microfrontend - React Charts Data App
new CodeRepositoryStack(app, 'Microfrontend-React-Charts-Data-App-CodeRepository', {
    stackName: 'microfrontend-react-charts-data-app',
    repositoryName: 'microfrontend-react-charts-data-app',
    sourceCodePath: '../react-charts-data-app/'
})

// Code Repository for the Microfrontend - Microfrontend Angular Charts App
new CodeRepositoryStack(app, 'Microfrontend-Angular-Charts-App-CodeRepository', {
    stackName: 'microfrontend-angular-charts-app',
    repositoryName: 'microfrontend-angular-charts-app',
    sourceCodePath: '../angular-charts-app/'
})

// Code Repository for the Backend Lambda function
const lambdaFunctionRepository = new CodeRepositoryStack(app, 'Microfrontend-Backend-Lambda-Function-CodeRepository', {
    stackName: 'microfrontend-backend-lambda-function',
    repositoryName: 'microfrontend-backend-lambda-function',
    sourceCodePath: './lambda/'
})

// Setting up the CI/CD for the Backend Lambda function using AWS Code Suite
new LambdaCICDStack(app, 'Microfrontend-Backend-Lambda-CICD', {
    stackName: 'microfrontend-backend-lambda-cicd',
    repository: lambdaFunctionRepository.repository,
    lambdaFunction: lambdaFunction.lambdaFunction,
})

app.synth();