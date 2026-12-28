import { randomUUID } from 'node:crypto';
import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';

import { header, json, userId } from './http';

// Orders service, owned by the Orders team. Prices are integer cents.
const dynamo = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const tableName = process.env.TABLE_NAME;
const catalogApi = process.env.CATALOG_API_URL;

const MAX_QUANTITY = 100;
const PRODUCT_ID = /^[a-z0-9-]{1,40}$/;

type OrderRequest = { productId: string; quantity: number };
type CatalogProduct = { name: string; price: number };

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  const user = userId(event);
  if (!user) {
    return json(event, 401, { message: 'Unauthorized' });
  }
  try {
    return event.httpMethod === 'POST' ? await placeOrder(event, user) : await listOrders(event, user);
  } catch (err) {
    console.error('Orders request failed', err);
    return json(event, 500, { message: 'Something went wrong!' });
  }
}

async function listOrders(event: APIGatewayProxyEvent, user: string): Promise<APIGatewayProxyResult> {
  const result = await dynamo.send(new QueryCommand({
    TableName: tableName,
    KeyConditionExpression: 'userId = :user',
    ExpressionAttributeValues: { ':user': user },
    ProjectionExpression: 'orderId, productId, #name, price, quantity, #total, createdAt',
    ExpressionAttributeNames: { '#name': 'name', '#total': 'total' },
    // Newest first; the sort key starts with the creation time
    ScanIndexForward: false,
    Limit: 50
  }));
  return json(event, 200, { orders: result.Items ?? [] });
}

async function placeOrder(event: APIGatewayProxyEvent, user: string): Promise<APIGatewayProxyResult> {
  const request = parseOrderRequest(event.body);
  if (!request) {
    return json(event, 400, { message: `Send a productId and a whole-number quantity from 1 to ${MAX_QUANTITY}` });
  }

  const product = await fetchProduct(request.productId, header(event, 'authorization'));
  if (product === 'not-found') {
    return json(event, 400, { message: 'Unknown product' });
  }
  if (!product) {
    return json(event, 502, { message: 'The catalog is unavailable, try again later' });
  }

  const createdAt = new Date().toISOString();
  const order = {
    orderId: `${createdAt}#${randomUUID()}`,
    productId: request.productId,
    // A copy at order time, so later catalog price changes do not rewrite past orders
    name: product.name,
    price: product.price,
    quantity: request.quantity,
    total: product.price * request.quantity,
    createdAt
  };
  await dynamo.send(new PutCommand({ TableName: tableName, Item: { ...order, userId: user } }));
  return json(event, 201, order);
}

// Only productId and quantity are read from the request; price and user never are
function parseOrderRequest(body: string | null): OrderRequest | undefined {
  let input: unknown;
  try {
    input = JSON.parse(body ?? '');
  } catch {
    return undefined;
  }
  if (input === null || typeof input !== 'object') {
    return undefined;
  }
  const { productId, quantity } = input as Record<string, unknown>;
  if (typeof productId !== 'string' || !PRODUCT_ID.test(productId)) {
    return undefined;
  }
  if (!Number.isSafeInteger(quantity) || (quantity as number) < 1 || (quantity as number) > MAX_QUANTITY) {
    return undefined;
  }
  return { productId, quantity: quantity as number };
}

// The Catalog team owns prices, so they are read from its API with the caller's own token
async function fetchProduct(productId: string, authorization: string | undefined): Promise<CatalogProduct | 'not-found' | undefined> {
  try {
    const response = await fetch(`${catalogApi}/products/${encodeURIComponent(productId)}`, {
      headers: { Authorization: authorization ?? '' },
      signal: AbortSignal.timeout(3000)
    });
    if (response.status === 404) {
      return 'not-found';
    }
    if (!response.ok) {
      console.error('Catalog API answered', response.status);
      return undefined;
    }
    const product = await response.json() as Record<string, unknown>;
    if (typeof product.name !== 'string' || !Number.isSafeInteger(product.price) || (product.price as number) < 0) {
      console.error('Catalog API returned an unexpected product shape');
      return undefined;
    }
    return { name: product.name, price: product.price as number };
  } catch (err) {
    console.error('Catalog API call failed', err);
    return undefined;
  }
}
