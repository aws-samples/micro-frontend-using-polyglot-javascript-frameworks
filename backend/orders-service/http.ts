import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';

// Browser origins allowed to read responses, set by the CDK stack
const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter((origin) => origin.length > 0);

// API Gateway passes request headers with the caller's casing
export function header(event: APIGatewayProxyEvent, name: string): string | undefined {
  const wanted = name.toLowerCase();
  const match = Object.entries(event.headers ?? {}).find(([key]) => key.toLowerCase() === wanted);
  return match?.[1] ?? undefined;
}

// Echoes the request origin only when it is allowed, so other sites get no readable response
export function json(event: APIGatewayProxyEvent, statusCode: number, body?: unknown): APIGatewayProxyResult {
  const origin = header(event, 'origin');
  const cors: Record<string, string> = origin && allowedOrigins.includes(origin) ? { 'Access-Control-Allow-Origin': origin, 'Vary': 'Origin' } : {};
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json', ...cors },
    body: body === undefined ? '' : JSON.stringify(body)
  };
}

// Subject of the id token the Cognito authorizer verified; never taken from the request
export function userId(event: APIGatewayProxyEvent): string | undefined {
  return event.requestContext.authorizer?.claims?.sub;
}
