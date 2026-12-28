import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';

import { json } from './http';
import { PRODUCTS } from './products';

// Catalog service, owned by the Catalog team. Read-only: GET /products and GET /products/{productId}.
export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  if (event.resource === '/products') {
    return json(event, 200, { products: PRODUCTS });
  }
  const product = PRODUCTS.find((candidate) => candidate.productId === event.pathParameters?.productId);
  return product ? json(event, 200, product) : json(event, 404, { message: 'Product not found' });
}
