import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { AUTH_TOKEN_PROVIDER } from './auth-token-provider';
import { Order } from './models';

// Set by webpack DefinePlugin
declare const ORDERS_API_URL: string;

@Injectable({ providedIn: 'root' })
export class OrdersApi {
  private readonly http = inject(HttpClient);
  private readonly getAuthToken = inject(AUTH_TOKEN_PROVIDER);

  async listOrders(): Promise<Order[]> {
    return (await firstValueFrom(this.http.get<{ orders: Order[] }>(`${ORDERS_API_URL}/orders`, { headers: await this.authHeaders() }))).orders;
  }

  async placeOrder(productId: string, quantity: number): Promise<Order> {
    return firstValueFrom(this.http.post<Order>(`${ORDERS_API_URL}/orders`, { productId, quantity }, { headers: await this.authHeaders() }));
  }

  private async authHeaders(): Promise<HttpHeaders> {
    return new HttpHeaders({ Authorization: `Bearer ${await this.getAuthToken()}` });
  }
}
