import { CfnOutput, Duration, Stack, StackProps } from 'aws-cdk-lib';
import { IUserPool } from 'aws-cdk-lib/aws-cognito';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
import { Construct } from 'constructs';
import { join } from 'path';

import { ServiceApi } from '../constructs/service-api';

const SERVICE = join(__dirname, '../../backend/catalog-service');

interface CatalogServiceProps extends StackProps {
  userPool: IUserPool;
  allowedOrigins: string[];
}

// Owned by the Catalog team: what the store sells. The product list ships with the function.
export class CatalogServiceStack extends Stack {
  public readonly apiUrl: string;

  constructor(scope: Construct, id: string, props: CatalogServiceProps) {
    super(scope, id, props);

    const handler = new NodejsFunction(this, 'Handler', {
      runtime: lambda.Runtime.NODEJS_26_X,
      entry: join(SERVICE, 'handler.ts'),
      projectRoot: SERVICE,
      depsLockFilePath: join(SERVICE, 'package-lock.json'),
      handler: 'handler',
      bundling: { minify: true, sourceMap: true, target: 'node26' },
      environment: { ALLOWED_ORIGINS: props.allowedOrigins.join(',') },
      memorySize: 256,
      timeout: Duration.seconds(5)
    });

    const api = new ServiceApi(this, 'CatalogApi', props);
    api.addRoute('/products', ['GET'], handler);
    api.addRoute('/products/{productId}', ['GET'], handler);
    this.apiUrl = api.url;

    new CfnOutput(this, 'CatalogApiUrl', { value: api.url, description: 'Catalog API URL' });
  }
}
