import { Component, computed, inject, input, signal } from '@angular/core';

import { MAX_QUANTITY } from './models';
import { OrdersApi } from './orders-api.service';

// The Orders team's order control, embedded by the container in each Catalog product card.
// It sends only the product id and quantity; the Orders API looks the price up itself.
@Component({
  selector: 'orders-order-widget',
  template: `
    <div class="widget-row">
      <div class="widget-stepper" role="group" aria-label="Quantity">
        <button type="button" aria-label="Decrease quantity" [disabled]="placing() || quantity() <= 1" (click)="step(-1)">&minus;</button>
        <input type="number" class="widget-quantity" aria-label="Quantity" min="1" [max]="maxQuantity" step="1"
               [value]="quantity()" [disabled]="placing()" (input)="setQuantity($event)" />
        <button type="button" aria-label="Increase quantity" [disabled]="placing() || quantity() >= maxQuantity" (click)="step(1)">+</button>
      </div>
      <button type="button" class="btn btn-sm widget-order" [disabled]="placing() || !validQuantity()" (click)="placeOrder()">
        {{ placing() ? 'Ordering...' : 'Place order' }}
      </button>
    </div>
    @if (error()) {
      <p class="text-danger widget-message" role="alert">{{ error() }}</p>
    } @else if (placed()) {
      <p class="widget-message widget-done" role="status">
        <i class="fas fa-check" aria-hidden="true"></i> Ordered {{ placed() }} ·
        <button type="button" class="widget-link" (click)="viewOrders()()">View orders</button>
      </p>
    } @else if (!validQuantity()) {
      <p class="text-danger widget-message">Enter 1 to {{ maxQuantity }}.</p>
    }
  `,
  styles: `
    :host { display: block; }
    .widget-row { display: flex; gap: .4rem; justify-content: flex-end; align-items: center; }
    .widget-stepper { display: flex; align-items: center; height: 32px; border: 1px solid #d6d9de; border-radius: 6px; background: #fff; }
    .widget-stepper button { width: 26px; height: 100%; border: 0; background: none; color: #555; font-size: 1rem; line-height: 1; }
    .widget-stepper button:disabled { color: #c4c7cc; }
    .widget-quantity { width: 28px; border: 0; padding: 0; text-align: center; font-size: .875rem; background: none; -moz-appearance: textfield; }
    .widget-quantity::-webkit-inner-spin-button, .widget-quantity::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
    .widget-order { white-space: nowrap; background: #fff; color: #c23a52; border: 1px solid #f1b8c2; box-shadow: none; }
    .widget-order:hover:not(:disabled) { background: #fbe7eb; color: #b23a4f; box-shadow: none; }
    .widget-message { margin: .4rem 0 0; font-size: .8rem; text-align: right; }
    .widget-done { color: #14824a; }
    .widget-link { border: 0; padding: 0; background: none; color: #b23a4f; text-decoration: underline; }
  `
})
export class OrderWidgetComponent {
  readonly productId = input.required<string>();
  readonly viewOrders = input.required<() => void>();

  readonly maxQuantity = MAX_QUANTITY;
  readonly quantity = signal(1);
  readonly placing = signal(false);
  readonly placed = signal(0);
  readonly error = signal('');
  readonly validQuantity = computed(() => Number.isSafeInteger(this.quantity()) && this.quantity() >= 1 && this.quantity() <= MAX_QUANTITY);

  private readonly api = inject(OrdersApi);

  setQuantity(event: Event) {
    this.changeQuantity(Number((event.target as HTMLInputElement).value));
  }

  step(delta: number) {
    // An empty or half-typed box steps from 1
    const current = Number.isFinite(this.quantity()) ? Math.trunc(this.quantity()) : 1;
    this.changeQuantity(Math.min(MAX_QUANTITY, Math.max(1, current + delta)));
  }

  private changeQuantity(quantity: number) {
    this.quantity.set(quantity);
    this.placed.set(0);
    this.error.set('');
  }

  async placeOrder() {
    if (!this.validQuantity() || this.placing()) {
      return;
    }
    this.placing.set(true);
    this.error.set('');
    try {
      const order = await this.api.placeOrder(this.productId(), this.quantity());
      this.placed.set(order.quantity);
      this.quantity.set(1);
    } catch (err) {
      console.error('Failed to place the order', err);
      this.error.set('Could not place the order. Try again.');
    } finally {
      this.placing.set(false);
    }
  }
}
