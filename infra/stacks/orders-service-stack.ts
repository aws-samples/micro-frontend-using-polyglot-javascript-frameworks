import { CfnOutput, Duration, RemovalPolicy, Stack, StackProps } from 'aws-cdk-lib';
import { IUserPool } from 'aws-cdk-lib/aws-cognito';
import { AttributeType, Table } from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
import { Construct } from 'constructs';
import { join } from 'path';

import { ServiceApi } from '../constructs/service-api';

const SERVICE = join(__dirname, '../../backend/orders-service');

interface OrdersServiceProps extends StackProps {
  userPool: IUserPool;
  allowedOrigins: string[];
  catalogApiUrl: string;
}

// Owned by the Orders team: what customers bought. Prices come from the Catalog API, never from the browser.
export class OrdersServiceStack extends Stack {
  public readonly apiUrl: string;

  constructor(scope: Construct, id: string, props: OrdersServiceProps) {
    super(scope, id, props);

    // One partition per user; the sort key starts with the creation time so a query returns newest first
    const orders = new Table(this, 'Orders', {
      partitionKey: { name: 'userId', type: AttributeType.STRING },
      sortKey: { name: 'orderId', type: AttributeType.STRING },
      removalPolicy: RemovalPolicy.DESTROY // NOT recommended for production code, default removal policy is RETAIN
    });

    const handler = new NodejsFunction(this, 'Handler', {
      runtime: lambda.Runtime.NODEJS_26_X,
      entry: join(SERVICE, 'handler.ts'),
      projectRoot: SERVICE,
      depsLockFilePath: join(SERVICE, 'package-lock.json'),
      handler: 'handler',
      bundling: { minify: true, sourceMap: true, target: 'node26', bundleAwsSDK: true },
      environment: {
        TABLE_NAME: orders.tableName,
        CATALOG_API_URL: props.catalogApiUrl,
        ALLOWED_ORIGINS: props.allowedOrigins.join(',')
      },
      memorySize: 512,
      // API Gateway gives up after 29s, so a longer timeout only burns Lambda time
      timeout: Duration.seconds(10)
    });

    // Only the calls the handler makes; no Scan, Delete or batch access
    orders.grant(handler, 'dynamodb:Query', 'dynamodb:PutItem');

    const api = new ServiceApi(this, 'OrdersApi', props);
    api.addRoute('/orders', ['GET', 'POST'], handler);
    this.apiUrl = api.url;

    new CfnOutput(this, 'OrdersApiUrl', { value: api.url, description: 'Orders API URL' });
  }
}
