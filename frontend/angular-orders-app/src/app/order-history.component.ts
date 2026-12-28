import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';

import { Order } from './models';
import { OrdersApi } from './orders-api.service';

// The Orders API returns at most this many, newest first
const HISTORY_LIMIT = 50;

@Component({
  selector: 'orders-order-history',
  imports: [CurrencyPipe, DatePipe],
  template: `
    @if (error()) {
      <p class="text-danger" role="alert">{{ error() }}</p>
    } @else if (orders(); as orders) {
      @if (orders.length === 0) {
        <div class="orders-panel">
          <p class="orders-muted mb-0">No orders yet. Pick a quantity on any Catalog product and press Place order.</p>
        </div>
      } @else {
        @if (orders.length === historyLimit) {
          <p class="orders-muted">Showing your latest {{ historyLimit }} orders.</p>
        }
        <div class="history-stats">
          <div class="orders-panel"><div class="history-caption">Orders placed</div><div class="history-number">{{ orders.length }}</div></div>
          <div class="orders-panel"><div class="history-caption">Items bought</div><div class="history-number">{{ itemCount() }}</div></div>
          <div class="orders-panel"><div class="history-caption">Total spent</div><div class="history-number">{{ totalSpent() / 100 | currency }}</div></div>
        </div>

        <section class="orders-panel">
          <h2>Spend by product</h2>
          <div class="history-bars">
            @for (row of spendByProduct(); track row.name) {
              <span>{{ row.name }}</span>
              <div class="history-bar" [style.width.%]="row.share"></div>
              <span class="history-num">{{ row.cents / 100 | currency }}</span>
            }
          </div>
        </section>

        <section class="orders-panel">
          <h2>Order history</h2>
          <table class="history-table">
            <thead>
              <tr><th>Date</th><th>Product</th><th class="history-num">Qty</th><th class="history-num">Price</th><th class="history-num">Total</th></tr>
            </thead>
            <tbody>
              @for (order of orders; track order.orderId) {
                <tr>
                  <td>{{ order.createdAt | date: 'd MMM, HH:mm' }}</td>
                  <td>{{ order.name }}</td>
                  <td class="history-num">{{ order.quantity }}</td>
                  <td class="history-num">{{ order.price / 100 | currency }}</td>
                  <td class="history-num">{{ order.total / 100 | currency }}</td>
                </tr>
              }
            </tbody>
          </table>
        </section>
      }
    } @else {
      <p class="orders-muted">Loading orders...</p>
    }
  `,
  styles: `
    .history-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.25rem; margin-bottom: 1.25rem; }
    .history-caption { font-size: .75rem; letter-spacing: .06em; text-transform: uppercase; color: #757575; }
    .history-number { font-size: 1.6rem; font-weight: 500; margin-top: .2rem; }
    .history-bars { display: grid; grid-template-columns: minmax(110px, max-content) 1fr 100px; gap: .55rem 1rem; align-items: center; font-size: .875rem; }
    .history-bar { height: 12px; min-width: 4px; background: #dc4c64; border-radius: 6px; }
    .history-num { text-align: right; font-variant-numeric: tabular-nums; }
    .history-table { width: 100%; font-size: .9rem; }
    .history-table th { font-size: .75rem; text-transform: uppercase; letter-spacing: .06em; color: #757575; font-weight: 500; border-bottom: 1px solid #e0e0e0; padding: .5rem; }
    .history-table td { padding: .7rem .5rem; border-bottom: 1px solid #f0f0f0; }
  `
})
export class OrderHistoryComponent {
  readonly historyLimit = HISTORY_LIMIT;
  readonly orders = signal<Order[] | undefined>(undefined);
  readonly error = signal('');
  readonly itemCount = computed(() => (this.orders() ?? []).reduce((sum, order) => sum + order.quantity, 0));
  readonly totalSpent = computed(() => (this.orders() ?? []).reduce((sum, order) => sum + order.total, 0));
  readonly spendByProduct = computed(() => spendByProduct(this.orders() ?? []));

  private readonly api = inject(OrdersApi);

  constructor() {
    void this.loadOrders();
  }

  private async loadOrders() {
    try {
      this.orders.set(await this.api.listOrders());
    } catch (err) {
      console.error('Failed to load orders', err);
      this.error.set('Could not load your orders. Reload the page to try again.');
    }
  }
}

// Largest spend first; each bar's width is its share of the largest
function spendByProduct(orders: Order[]): { name: string; cents: number; share: number }[] {
  const totals = new Map<string, number>();
  for (const order of orders) {
    totals.set(order.name, (totals.get(order.name) ?? 0) + order.total);
  }
  const rows = [...totals].map(([name, cents]) => ({ name, cents })).sort((a, b) => b.cents - a.cents);
  const largest = rows[0]?.cents || 1;
  return rows.map((row) => ({ ...row, share: (row.cents / largest) * 100 }));
}
