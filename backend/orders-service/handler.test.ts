import { before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { DynamoDBDocumentClient, PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';

const ALLOWED_ORIGIN = 'https://app.example.com';
const CATALOG = 'https://catalog.example.com/prod';
const LAPTOP = { productId: 'p-102', name: 'Laptop', description: 'A laptop', price: 99900 };

type CatalogCall = { url: string; authorization: string };

let handler: (event: APIGatewayProxyEvent) => Promise<APIGatewayProxyResult>;
let sent: (PutCommand | QueryCommand)[];
let catalogCalls: CatalogCall[];
let catalog: (url: string) => Response;

before(async () => {
  // Read at module load, so set before the handler is imported
  process.env.ALLOWED_ORIGINS = ALLOWED_ORIGIN;
  process.env.TABLE_NAME = 'orders-test';
  process.env.CATALOG_API_URL = CATALOG;
  ({ handler } = await import('./handler'));

  DynamoDBDocumentClient.prototype.send = (async (command: PutCommand | QueryCommand) => {
    sent.push(command);
    return command instanceof QueryCommand ? { Items: [] } : {};
  }) as unknown as typeof DynamoDBDocumentClient.prototype.send;

  globalThis.fetch = (async (url: string, init: RequestInit) => {
    catalogCalls.push({ url, authorization: (init.headers as Record<string, string>).Authorization });
    return catalog(url);
  }) as typeof fetch;
});

beforeEach(() => {
  sent = [];
  catalogCalls = [];
  catalog = (url) => url.endsWith('/products/p-102') ? Response.json(LAPTOP) : new Response('{}', { status: 404 });
});

// API Gateway REST proxy event; claims are present only when the Cognito authorizer passed
function call(method: 'GET' | 'POST', opts: { sub?: string; body?: string } = {}) {
  return handler({
    httpMethod: method,
    resource: '/orders',
    headers: { Origin: ALLOWED_ORIGIN, Authorization: 'Bearer token-of-user-a' },
    pathParameters: null,
    requestContext: opts.sub ? { authorizer: { claims: { sub: opts.sub } } } : {},
    body: opts.body ?? null
  } as unknown as APIGatewayProxyEvent);
}

const order = (body: object) => call('POST', { sub: 'user-a', body: JSON.stringify(body) });

describe('authorization', () => {
  it('rejects a request with no verified identity and touches nothing', async () => {
    assert.equal((await call('GET')).statusCode, 401);
    assert.equal((await call('POST', { body: JSON.stringify({ productId: 'p-102', quantity: 1 }) })).statusCode, 401);
    assert.equal(sent.length + catalogCalls.length, 0);
  });

  it('lists only the caller\'s orders, without the userId', async () => {
    const res = await call('GET', { sub: 'user-a' });
    const query = sent[0] as QueryCommand;

    assert.equal(res.statusCode, 200);
    assert.deepEqual(query.input.ExpressionAttributeValues, { ':user': 'user-a' });
    assert.ok(!query.input.ProjectionExpression?.includes('userId'));
  });
});

describe('placing an order', () => {
  it('stores the order for the token subject at the catalog price, ignoring price and userId in the body', async () => {
    const res = await order({ productId: 'p-102', quantity: 2, price: 1, userId: 'user-b' });
    const item = (sent[0] as PutCommand).input.Item;

    assert.equal(res.statusCode, 201);
    assert.equal(item?.userId, 'user-a');
    assert.equal(item?.price, 99900);
    assert.equal(item?.total, 199800);
    assert.equal(item?.name, 'Laptop');
  });

  it('reads the product from the catalog API with the caller\'s own token', async () => {
    await order({ productId: 'p-102', quantity: 1 });

    assert.deepEqual(catalogCalls, [{ url: `${CATALOG}/products/p-102`, authorization: 'Bearer token-of-user-a' }]);
  });

  for (const [label, body] of [
    ['quantity 0', { productId: 'p-102', quantity: 0 }],
    ['quantity above 100', { productId: 'p-102', quantity: 101 }],
    ['decimal quantity', { productId: 'p-102', quantity: 1.5 }],
    ['quantity DynamoDB cannot store exactly', { productId: 'p-102', quantity: 1e16 }],
    ['productId with a path in it', { productId: '../products', quantity: 1 }],
    ['missing productId', { quantity: 1 }]
  ] as const) {
    it(`rejects ${label} with 400 before calling anything`, async () => {
      assert.equal((await order(body)).statusCode, 400);
      assert.equal(sent.length + catalogCalls.length, 0);
    });
  }

  it('rejects malformed JSON with 400', async () => {
    assert.equal((await call('POST', { sub: 'user-a', body: '{"productId":' })).statusCode, 400);
  });

  it('rejects a product the catalog does not know with 400', async () => {
    const res = await order({ productId: 'p-999', quantity: 1 });

    assert.equal(res.statusCode, 400);
    assert.equal(sent.length, 0);
  });

  it('answers 502 and stores nothing when the catalog is down', async (t) => {
    t.mock.method(console, 'error', () => undefined);
    catalog = () => new Response('{}', { status: 503 });

    assert.equal((await order({ productId: 'p-102', quantity: 1 })).statusCode, 502);
    assert.equal(sent.length, 0);
  });
});
