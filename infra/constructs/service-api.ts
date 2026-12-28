import { Duration, Stack } from 'aws-cdk-lib';
import { AuthorizationType, CognitoUserPoolsAuthorizer, LambdaIntegration, ResponseType, RestApi } from 'aws-cdk-lib/aws-apigateway';
import { IUserPool } from 'aws-cdk-lib/aws-cognito';
import { IFunction } from 'aws-cdk-lib/aws-lambda';
import { Construct } from 'constructs';

export interface ServiceApiProps {
  userPool: IUserPool;
  allowedOrigins: string[];
}

// REST API for one team's service: every method needs a Cognito id token, and browsers get CORS on every answer
export class ServiceApi extends Construct {
  public readonly url: string;
  private readonly api: RestApi;
  private readonly authorizer: CognitoUserPoolsAuthorizer;

  constructor(scope: Construct, id: string, props: ServiceApiProps) {
    super(scope, id);

    this.api = new RestApi(this, 'Api', {
      restApiName: `${Stack.of(this).stackName}-api`,
      // One limit shared by every caller, CORS preflights included: it caps Lambda and DynamoDB cost,
      // but a single busy client can use it up for everyone. Raise it for real traffic.
      deployOptions: {
        throttlingRateLimit: 10,
        throttlingBurstLimit: 20
      },
      defaultCorsPreflightOptions: {
        allowMethods: ['OPTIONS', 'GET', 'POST'],
        allowOrigins: props.allowedOrigins,
        // Without this, browsers cache a preflight for 5 seconds; Chrome caps the value at 2 hours
        maxAge: Duration.hours(2)
      }
    });

    this.authorizer = new CognitoUserPoolsAuthorizer(this, 'Authorizer', {
      cognitoUserPools: [props.userPool],
      identitySource: 'method.request.header.Authorization'
    });

    // Authorizer rejections, throttling and Lambda crashes or timeouts are answered by API Gateway itself,
    // so they need the CORS headers or the browser reports a CORS failure instead of the 401/403/429/5XX.
    // DEFAULT_5XX covers every 5XX type without its own response, including the 502/504 a failed Lambda gives.
    // Gateway responses cannot check an allowlist: one origin is sent as-is, several are echoed back.
    const errorCorsHeaders: Record<string, string> = props.allowedOrigins.length === 1
      ? { 'Access-Control-Allow-Origin': `'${props.allowedOrigins[0]}'` }
      : { 'Access-Control-Allow-Origin': 'method.request.header.Origin', 'Vary': "'Origin'" };
    const gatewayResponses = [
      ['Unauthorized', ResponseType.UNAUTHORIZED],
      ['AccessDenied', ResponseType.ACCESS_DENIED],
      ['Throttled', ResponseType.THROTTLED],
      ['ServerError', ResponseType.DEFAULT_5XX]
    ] as const;
    for (const [name, type] of gatewayResponses) {
      this.api.addGatewayResponse(name, { type, responseHeaders: errorCorsHeaders });
    }

    this.url = `https://${this.api.restApiId}.execute-api.${Stack.of(this).region}.amazonaws.com/${this.api.deploymentStage.stageName}`;
  }

  // The authorizer sits on each method, not on the preflight, so CORS preflights stay anonymous
  addRoute(path: string, methods: string[], handler: IFunction) {
    const resource = this.api.root.resourceForPath(path);
    for (const method of methods) {
      resource.addMethod(method, new LambdaIntegration(handler), {
        authorizer: this.authorizer,
        authorizationType: AuthorizationType.COGNITO
      });
    }
  }
}
