import { before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';

const ALLOWED_ORIGIN = 'https://app.example.com';

let handler: (event: APIGatewayProxyEvent) => Promise<APIGatewayProxyResult>;

before(async () => {
  // Read at module load, so set before the handler is imported
  process.env.ALLOWED_ORIGINS = ALLOWED_ORIGIN;
  ({ handler } = await import('./handler'));
});

function get(resource: string, productId?: string, origin = ALLOWED_ORIGIN) {
  return handler({
    httpMethod: 'GET',
    resource,
    headers: { Origin: origin },
    pathParameters: productId ? { productId } : null,
    requestContext: { authorizer: { claims: { sub: 'user-a' } } }
  } as unknown as APIGatewayProxyEvent);
}

describe('catalog', () => {
  it('lists every product with an integer price and an icon name', async () => {
    const res = await get('/products');
    const { products } = JSON.parse(res.body);

    assert.equal(res.statusCode, 200);
    assert.ok(products.length > 0);
    assert.ok(products.every((p: { price: number; icon: string }) => Number.isSafeInteger(p.price) && /^[a-z-]+$/.test(p.icon)));
  });

  it('returns one product by id, and 404 for an unknown id', async () => {
    const found = await get('/products/{productId}', 'p-101');
    const missing = await get('/products/{productId}', 'p-999');

    assert.equal(found.statusCode, 200);
    assert.equal(JSON.parse(found.body).productId, 'p-101');
    assert.equal(missing.statusCode, 404);
  });

  it('echoes an allowed origin and omits the header for any other', async () => {
    assert.equal((await get('/products')).headers?.['Access-Control-Allow-Origin'], ALLOWED_ORIGIN);
    assert.equal((await get('/products', undefined, 'https://attacker.example')).headers?.['Access-Control-Allow-Origin'], undefined);
  });
});
