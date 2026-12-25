import { Stack, StackProps, RemovalPolicy, CfnOutput, Duration } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
import { AttributeType, Table } from 'aws-cdk-lib/aws-dynamodb';
import { AuthorizationType, CognitoUserPoolsAuthorizer, LambdaIntegration, ResponseType, RestApi } from 'aws-cdk-lib/aws-apigateway';
import { UserPool } from 'aws-cdk-lib/aws-cognito';
import { join } from 'path'

interface LambdaDynamoDBApiProps extends StackProps {
  stackName: string,
  dynamoDBTable: string,
  userPoolId: string,
  allowedOrigins: string[]
}

// Charts API: Lambda function behind API Gateway with a Cognito authorizer, and its DynamoDB table
export class LambdaDynamoDBApiStack extends Stack {
  public readonly lambdaFunction: lambda.Function;
  public readonly restAPI: RestApi;
  constructor(scope: Construct, id: string, props: LambdaDynamoDBApiProps) {
    super(scope, id, props);

    // AWS DynamoDB Table
    const dynamoTable = new Table(this, props.dynamoDBTable, {
      partitionKey: {
        name: 'userId',
        type: AttributeType.STRING
      },
      tableName: props.dynamoDBTable,
      removalPolicy: RemovalPolicy.DESTROY, // NOT recommended for production code, default removal policy is RETAIN
    });

    // AWS Lambda Function to do operations on Charts Data.
    // CDK bundles the handler with esbuild at synth time, so there is no prebuilt directory to forget.
    this.lambdaFunction = new NodejsFunction(this, `${this.stackName}-lambda`, {
      runtime: lambda.Runtime.NODEJS_26_X,
      entry: join(__dirname, '../lambda/index.ts'),
      handler: 'handler',
      bundling: {
        minify: true,
        sourceMap: true,
        target: 'node26',
        // Bundle the SDK so the deployed versions are the installed ones, not whatever the runtime carries
        bundleAwsSDK: true
      },
      environment: {
        TABLE_NAME: props.dynamoDBTable,
        ALLOWED_ORIGINS: props.allowedOrigins.join(',')
      },
      memorySize: 512,
      // API Gateway gives up after 29s, so a longer timeout only burns Lambda time
      timeout: Duration.seconds(10)
    })

    // Rest API to expose Lambda Function
    this.restAPI = new RestApi(this, `${this.stackName}-Endpoint`, {
      restApiName: `${this.stackName}-api`,
      // One limit shared by every caller, CORS preflights included: it caps Lambda and DynamoDB cost,
      // but a single busy client can use it up for everyone. Raise it for real traffic.
      deployOptions: {
        throttlingRateLimit: 10,
        throttlingBurstLimit: 20
      },
      defaultCorsPreflightOptions: { // 👇 set up CORS
        allowMethods: ['OPTIONS', 'GET', 'POST'],
        allowOrigins: props.allowedOrigins,
        // Without this, browsers cache a preflight for 5 seconds; Chrome caps the value at 2 hours
        maxAge: Duration.hours(2),
      },
    });

    // Authorizer validating the Cognito id token issued to the signed-in user
    const authorizer = new CognitoUserPoolsAuthorizer(this, `${this.stackName}-authorizer`, {
      cognitoUserPools: [UserPool.fromUserPoolId(this, `${this.stackName}-user-pool`, props.userPoolId)],
      identitySource: 'method.request.header.Authorization'
    });

    // REST Proxy resource on API Gateway 
    const charts = this.restAPI.root.addResource('{proxy+}');

    // Method to forward all the request to Lambda function.
    // The authorizer sits on the method, not on defaultMethodOptions, so the CORS preflight stays anonymous.
    charts.addMethod('ANY',  new LambdaIntegration(this.lambdaFunction), {
      authorizer,
      authorizationType: AuthorizationType.COGNITO
    });

    // Authorizer rejections, throttling and Lambda crashes or timeouts are answered by API Gateway itself,
    // so they need the CORS headers or the browser reports a CORS failure instead of the 401/403/429/5XX.
    // DEFAULT_5XX covers every 5XX type without its own response, including the 502/504 a failed Lambda gives.
    // Gateway responses cannot check an allowlist: one origin is sent as-is, several are echoed back.
    const errorCorsHeaders: Record<string, string> = props.allowedOrigins.length === 1
      ? { 'Access-Control-Allow-Origin': `'${props.allowedOrigins[0]}'` }
      : { 'Access-Control-Allow-Origin': 'method.request.header.Origin', 'Vary': "'Origin'" };

    const gatewayResponses = [
      ['unauthorized', ResponseType.UNAUTHORIZED],
      ['access-denied', ResponseType.ACCESS_DENIED],
      ['throttled', ResponseType.THROTTLED],
      ['server-error', ResponseType.DEFAULT_5XX]
    ] as const;
    for (const [name, type] of gatewayResponses) {
      this.restAPI.addGatewayResponse(`${this.stackName}-${name}`, { type, responseHeaders: errorCorsHeaders });
    }

    // Only the item-level calls the handler makes; no Scan, Query, Delete or batch access
    dynamoTable.grant(this.lambdaFunction, 'dynamodb:GetItem', 'dynamodb:PutItem');

    // REST API URL the frontends call
    new CfnOutput(this, 'APIGatewayURL', {
      value: `https://${this.restAPI.restApiId}.execute-api.${this.region}.amazonaws.com/${this.restAPI.deploymentStage.stageName}`,
      description: 'API Gateway URL',
    });
  }
}