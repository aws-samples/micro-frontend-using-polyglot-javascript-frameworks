// Prices are integer cents, as returned by the Orders API
export interface Order {
  orderId: string;
  productId: string;
  name: string;
  price: number;
  quantity: number;
  total: number;
  createdAt: string;
}

// The Orders API enforces the same limit
export const MAX_QUANTITY = 100;
