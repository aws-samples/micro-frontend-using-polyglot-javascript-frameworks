# Client-Side Rendering of Micro-Frontend on AWS using Polyglot JavaScript Frameworks
<dl><dd>

In modern application development, the demand of creating a feature-rich modern web application needs the frontend application to be divided into small reusable components and developed parallelly to reduce time to market.

Micro-Frontend enables us to use reusable components created using polyglot frameworks. This enabled us to create reusable components, managed by different teams in parallel, reducing time to market with a comparatively smaller codebase.  

Micro-Frontend helped us to achieve the following: 

- Reduce the time to market cost.
- Easier maintenance.
- Better fault tolerance.
- Increased Agility and Scalability.
- Independently Deployment. 

![Deployment](additional-assets/microfrontend-deployment.svg)

</dd></dl>

## Table of Contents

<dl><dd>

#### 1. [Why Micro-Frontend](#why-micro-frontend)
#### 2. [Objective of the sample application](#objective-of-the-sample-application)
#### 3. [Micro-Frontend Key Concepts](#micro-frontend-key-concepts)
#### 4. [Sample Overview](#sample-overview)
#### 5. [Architecture Diagram](#architecture-diagram)
#### 6. [Requirements](#requirements)
#### 7. [Deployment of the Sample Application on AWS](#deployment-of-the-sample-application-on-aws)
#### 8. [Cleanup](#cleanup)
#### 9. [References](#references)
#### 10. [Security](#security)
#### 11. [License](#license)

</dd></dl>

## 1: Why Micro-Frontend <a name="why-micro-frontend"></a>
<dl><dd>

### a) Single Responsibility
Each Module/component could be built by an individual team. The individual would be responsible for all the development, testing, release and observability of the Module/component.

### b) Technology Agnostic
Modules/Components could be created in any preferred technology giving a chance to the development team to experiment and build the module optimally.

### c) Reduce Time to Market
Since the Modules/Components could be built by individual teams, multiple teams could focus and develop their isolated new features/changes and release them quickly.

### d) Maintainability
Micro-Frontend helps you to follow the divide and conquer approach. This ensures easily deployable, testable smaller features and the overall time for testing is reduced.

### e) Scalable development
Micro-Frontend teams are smaller and can work individually without disrupting other teams. We can have a new/additional team setup that could deliver additional/new components quickly without even knowing the complexity of the complete application.

</dd></dl>

## 2: Objective of the sample application <a name="objective-of-the-sample-application"></a>

<dl><dd>

Micro-Frontend Charts Application provides a sample way to implement Micro-Frontend using polyglot JavaScript Framework (React and Angular). The sample covers the deployment of the Micro-Frontend on AWS, including the sample backend Application. 

### Key Highlights of the sample Micro-Frontend App

- Micro-Frontend sample implementation with React and Angular frameworks
- Webpack 5 and Module Federation for the Micro-Frontend
- AWS Amplify for Frontend application deployment along with CI/CD
- Serverless backend API on Amazon API Gateway, AWS Lambda and Amazon DynamoDB
- Amazon Cognito for user authentication, and a user pool authorizer on the API
- Content-Security-Policy, security response headers and API throttling by default
- Infrastructure automation using Cloud Development Kit (CDK)

</dd></dl>

## 3: Micro-Frontend Key Concepts <a name="micro-frontend-key-concepts"></a>

<dl><dd>

### a) <ins>Module Federation</ins>

We have leveraged Webpack 5 and the Module Federation plugin to implement our Micro-Frontend Sample.

Module Federation is a native plug-in for Webpack 5, that allows sharing chunks of JavaScript code between frontend applications at Run-Time. This helped the development to work in isolation on separate builds or application components. Multiple separate builds are loaded at runtime to form a single application. These separate builds act like containers and can expose and consume code between builds, creating a single, unified application.

![ModuleFederation](additional-assets/webpack-modulefederation.png)

### b) <ins>Steps for importing React App in React Container</ins>
<dl><dd>

#### i: <ins> Expose the React APP Component</ins>

Expose the component from the <i>/react-charts-data-app/webpack.config.js</i> file

![react-charts-data-app-exposing-component](additional-assets/react-charts-data-app-exposing-component.png)

#### ii: <ins> Add React App Microservice as a remote app in the React Container </ins>

React App Microservice remote in the <i>/react-container-app/webpack.config.js</i> file

![react-container-app-importing-react-component](additional-assets/react-container-app-importing-react-component.png)

#### iii: <ins> Use the imported component in the React Container </ins>

Use the imported component within the container application in the <i>react-container-app/src/components/container/index.tsx</i> file

![react-charts-in-react-container](additional-assets/react-charts-in-react-container.png)

</dd></dl>

### c) <ins>Steps for importing Angular App in React Container </ins>
<dl><dd>

#### i: <ins> Bootstrap the Angular App  </ins>

![bootstraping-angular-app](additional-assets/bootstraping-angular-app.png)

#### ii: <ins> Expose the Angular APP Component </ins>

Expose the component from the <i>/angular-charts-app/webpack.config.js</i> file

![angular-app-exposing-component.png](additional-assets/angular-app-exposing-component.png)

#### iii: <ins> Add Angular App Microservice as a remote app in the React Container </ins>

Angular App Microservice remote in the <i>/react-container-app/webpack.config.js</i> file

![react-container-app-importing-angular-component.png](additional-assets/react-container-app-importing-angular-component.png)

#### iv: <ins> Mount Angular App Microservice in the React Container </ins>

Mount Angular App on <i>/react-container-app/src/utils/external-angular-app.jsx</i> file

![mount-angular-app-on-react-container-app.png](additional-assets/mount-angular-app-on-react-container-app.png)

#### v: <ins> Use the mounted component in the React Container </ins>

Use the mounted component within the container application in the <i>/react-container-app/src/components/container/index.tsx</i> file

![angular-charts-app-in-react-container](additional-assets/angular-charts-app-in-react-container.png)

</dd></dl>

### d) <ins>Communication between the Micro-Frontends</ins>

The two apps share no code. After a successful save, the React Charts Data App dispatches a browser event on `window`, and the Angular Charts App redraws its charts from it:

| Field | Value |
|----------|-------------------------|
| Event name | `CHARTS_UPDATE_EVENT` |
| Dispatched by | `react-charts-data-app/src/components/ChartData.tsx` |
| Listened for by | `angular-charts-app/src/app/components/app.component.ts` |
| `detail` | The nine saved values as numbers: `mobilePhones`, `cameras`, `laptops`, `chairs`, `tables`, `wardrobes`, `jeans`, `shirts`, `shoes` |

The Angular app reloads the values from the API when `detail` is missing a field or holds anything other than a non-negative whole number. The field list is defined separately in `react-charts-data-app/src/components/ChartData.tsx`, `angular-charts-app/src/app/components/interface/inventoryStats.ts` and `backend/lambda/helper.ts`, and the Angular chart in `app.component.ts` and `echarts-config/options.ts` names each field, so a new field means changing all of them.

</dd></dl>

## 4: Sample Overview <a name="sample-overview"></a>

<dl><dd>

For the Micro-Frontend sample implementation on AWS, we have chosen Angular and React frameworks to build our frontend application. The backend application is created using the NodeJS framework. 

<dl><dd>

### a) <ins>Micro-Frontend Application</ins>

[AWS Amplify](https://aws.amazon.com/amplify/) is leveraged to automate the process of deployment on AWS. Using AWS Amplify, we were able to deploy and add authentication to the application just by using a few user-friendly commands.

Each Micro-Frontend Application is deployed using AWS Amplify which uses  [Amazon S3 bucket](https://aws.amazon.com/s3/) and [Amazon CloudFront Distribution](https://aws.amazon.com/cloudfront/) internally; and for authentication [Amazon Cognito](https://aws.amazon.com/cognito/) is being leveraged.

The sample consists of three applications:

Micro-Frontend Apps | Purpose |
|----------|-------------------------|
| Angular Charts App | Contains code for generation charts  |
| React Charts Data App | Contains charts fitters leveraged by Angular Charts App to create charts |
| React Container App | Container App containing React Charts Data App and Angular Charts App  |

### b) <ins>Backend Application</ins>

For the backend, we have leveraged NodeJS code deployed on [AWS Lambda functions](https://aws.amazon.com/lambda/) to persist and read data from the [AWS DynamoDB](https://aws.amazon.com/dynamodb/) leveraged as a NoSQL Database.

Backend infrastructure code is automated using AWS Cloud Development Kit (AWS CDK).

</dd></dl>
</dd></dl>

## 5: Architecture Diagram <a name="architecture-diagram"></a> 

<dl><dd>

[AWS Amplify](https://aws.amazon.com/amplify/) is leveraged to host our "Client Side Rendering" Frontend Application. AWS Amplify uses internally uses AWS Serverless Services like [CloudFront](https://aws.amazon.com/cloudfront/) and [S3 Bucket](https://aws.amazon.com/s3/) to deploy the frontend application. 

![Deployment Architecture](additional-assets/microfrontend-architecture.svg)

</dd></dl>

## 6: Requirements <a name="requirements"></a>

<dl><dd>

Name | Version |
|-----------------------|----------------------------------|
| [NodeJS](https://nodejs.org/en/download) | see [`.nvmrc`](.nvmrc) |
| [Typescript](https://www.typescriptlang.org/download) | 6.0 |
| [ReactJS](https://react.dev/) | 19.3 |
| [Angular](https://angular.dev/tools/cli/setup-local) | 22.3 |
| [CDK CLI](https://www.npmjs.com/package/aws-cdk) | 2.1151 |
| [AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html) | 2.27 or later |
| [AMPLIFY CLI](https://docs.amplify.aws/cli/start/install/) | 14.7 or later |

The Node version is pinned in `.nvmrc`, and every package declares it as an `engines` floor, so `npm ci` warns when run on an older version.

### <ins>Prerequisite verification</ins>

Check if you have all the required prerequisites by executing the following commands, and they would return the versions. 

1: NodeJS

```console 
node -v
```

2: CDK CLI
```console 
cdk --version
```

3: Amplify CLI
```console 
amplify -v
```

4: AWS CLI
```console 
aws --version
```

</dd></dl>

## 7: Deployment of the Sample Application on AWS  <a name="deployment-of-the-sample-application-on-aws"></a>

<dl><dd>

To deploy the Micro-frontend application, deploy the apps one by one in this order:

`Note: For all the apps open new terminal and clone the repository as mentioned in the deployment of each of the below apps`

1. **[React Container App](react-container-app/README.md), Steps 1 to 5**: creates the Amazon Cognito user pool. The Backend App deploy needs its user pool id.
2. **[Backend App](backend/README.md)**: deploys the API (API Gateway, Lambda and DynamoDB) and the CodeCommit repositories the three frontends are built from.
3. **[Angular Charts App](angular-charts-app/README.md)**: deploys the Angular app that draws the charts.
4. **[React Charts Data App](react-charts-data-app/README.md)**: deploys the React app with the data entry form.
5. **[React Container App](react-container-app/README.md), Steps 6 to 8**: deploys the Container App and allows its domain on the Backend API.

Once the above steps are performed, open React Container App's Domain URL and we will get the Micro-Frontend app.

![chart-app](additional-assets/chart-app.png)

</dd></dl>

## 8: Cleanup <a name="cleanup"></a>

<dl><dd>

Cleanup requires few commands to be executed for each of the applications deployed.

 a) Go to `backend` directory and use `cdk destroy --all -c userPoolId=<cognito-user-pool-id> -c allowedOrigins=<origin>` command, with the values used for the deploy.

 b) Go to `angular-charts-app` directory and use `amplify delete` command.

 c) Go to `react-charts-data-app` directory and use `amplify delete` command.

 d) Go to `react-container-app` directory and use `amplify delete` command.

 </dd></dl>

## 9: References <a name="references"></a>

<dl><dd>

- [Micro-frontends.org](https://micro-frontends.org/)
- [Buildingmicrofrontends.com](https://www.buildingmicrofrontends.com/)
 </dd></dl>

## 10: Security <a name="security"></a>

See [CONTRIBUTING](CONTRIBUTING.md#security-issue-notifications) for more information.

## 11: License <a name="license"></a>

<dl><dd>
This sample code is made available under the MIT-0 license. See the LICENSE file.
</dd></dl>