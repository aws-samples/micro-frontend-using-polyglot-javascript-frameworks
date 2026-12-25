import { before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Context, Handler } from 'aws-lambda';
import { DynamoDBDocumentClient, GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb';

const ALLOWED_ORIGIN = 'https://app.example.com';
const CHARTS = { mobilePhones: 1, cameras: 2, laptops: 3, chairs: 4, tables: 5, wardrobes: 6, jeans: 7, shirts: 8, shoes: 9 };

type Result = { statusCode: number; headers: Record<string, string>; body: string };

let handler: Handler;
let sent: object[];
let reply: () => unknown;

before(async () => {
  // Read at module load, so set before the handler is imported
  process.env.ALLOWED_ORIGINS = ALLOWED_ORIGIN;
  process.env.TABLE_NAME = 'charts-test';
  ({ handler } = await import('./index'));

  DynamoDBDocumentClient.prototype.send = (async (command: object) => {
    sent.push(command);
    return reply();
  }) as unknown as typeof DynamoDBDocumentClient.prototype.send;
});

beforeEach(() => {
  sent = [];
  reply = () => ({});
});

// API Gateway REST proxy event; claims are present only when the Cognito authorizer passed
function call(method: 'GET' | 'POST', opts: { sub?: string; body?: string; origin?: string } = {}): Promise<Result> {
  const event = {
    httpMethod: method,
    path: '/charts',
    resource: '/{proxy+}',
    headers: { 'content-type': 'application/json', ...(opts.origin ? { origin: opts.origin } : {}) },
    multiValueHeaders: {},
    queryStringParameters: null,
    multiValueQueryStringParameters: null,
    pathParameters: { proxy: 'charts' },
    requestContext: opts.sub ? { authorizer: { claims: { sub: opts.sub } } } : {},
    body: opts.body ?? null,
    isBase64Encoded: false
  };
  return handler(event, {} as Context, () => undefined) as Promise<Result>;
}

describe('authorization', () => {
  it('rejects a request with no verified identity and never touches DynamoDB', async () => {
    assert.equal((await call('GET')).statusCode, 401);
    assert.equal((await call('POST', { body: JSON.stringify(CHARTS) })).statusCode, 401);
    assert.equal(sent.length, 0);
  });

  it('reads the row keyed by the token subject', async () => {
    reply = () => ({ Item: { userId: 'user-a', ...CHARTS } });
    const res = await call('GET', { sub: 'user-a' });

    assert.equal(res.statusCode, 200);
    assert.deepEqual(JSON.parse(res.body), { userId: 'user-a', ...CHARTS });
    assert.ok(sent[0] instanceof GetCommand);
    assert.deepEqual(sent[0].input.Key, { userId: 'user-a' });
  });

  it('writes the row of the token subject even when the body names another user', async () => {
    const res = await call('POST', { sub: 'user-a', body: JSON.stringify({ ...CHARTS, userId: 'user-b' }) });

    assert.equal(res.statusCode, 200);
    assert.ok(sent[0] instanceof PutCommand);
    assert.deepEqual(sent[0].input.Item, { ...CHARTS, userId: 'user-a' });
  });
});

describe('responses', () => {
  it('answers 204 with no body when the user has no saved data', async () => {
    reply = () => ({});
    const res = await call('GET', { sub: 'user-a' });

    assert.equal(res.statusCode, 204);
    assert.equal(res.body, '');
  });

  it('rejects invalid chart fields with 400 and names them', async () => {
    const res = await call('POST', { sub: 'user-a', body: JSON.stringify({ ...CHARTS, cameras: -1, shoes: '9' }) });

    assert.equal(res.statusCode, 400);
    assert.deepEqual(JSON.parse(res.body).invalidFields, ['cameras', 'shoes']);
    assert.equal(sent.length, 0);
  });

  it('rejects numbers DynamoDB cannot store exactly, and decimals, with 400 rather than 500', async () => {
    const res = await call('POST', { sub: 'user-a', body: JSON.stringify({ ...CHARTS, cameras: 1e16, shoes: 1.5 }) });

    assert.equal(res.statusCode, 400);
    assert.deepEqual(JSON.parse(res.body).invalidFields, ['cameras', 'shoes']);
    assert.equal(sent.length, 0);
  });

  it('accepts the largest number DynamoDB stores exactly', async () => {
    const res = await call('POST', { sub: 'user-a', body: JSON.stringify({ ...CHARTS, cameras: Number.MAX_SAFE_INTEGER }) });

    assert.equal(res.statusCode, 200);
  });

  it('answers malformed JSON with a generic 400', async () => {
    const res = await call('POST', { sub: 'user-a', body: '{"cameras":' });

    assert.equal(res.statusCode, 400);
    assert.deepEqual(JSON.parse(res.body), { message: 'Bad request' });
  });

  it('answers a DynamoDB failure with a generic JSON 500', async (t) => {
    t.mock.method(console, 'error', () => undefined);
    reply = () => { throw new Error('ProvisionedThroughputExceededException'); };

    for (const res of [await call('GET', { sub: 'user-a' }), await call('POST', { sub: 'user-a', body: JSON.stringify(CHARTS) })]) {
      assert.equal(res.statusCode, 500);
      assert.match(res.headers['content-type'], /^application\/json/);
      assert.deepEqual(JSON.parse(res.body), { message: 'Something went wrong!' });
    }
  });
});

describe('CORS', () => {
  it('echoes an allowed origin and omits the header for any other', async () => {
    const allowed = await call('GET', { sub: 'user-a', origin: ALLOWED_ORIGIN });
    const other = await call('GET', { sub: 'user-a', origin: 'https://attacker.example' });

    assert.equal(allowed.headers['access-control-allow-origin'], ALLOWED_ORIGIN);
    assert.equal(other.headers['access-control-allow-origin'], undefined);
  });
});
