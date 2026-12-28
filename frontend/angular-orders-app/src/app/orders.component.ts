import { Component, ViewEncapsulation } from '@angular/core';
import { RouterOutlet, Routes } from '@angular/router';

import { OrderHistoryComponent } from './order-history.component';

// Paths are relative to the /orders base href; the container owns every other URL
export const routes: Routes = [
  { path: 'history', component: OrderHistoryComponent },
  { path: '', pathMatch: 'full', redirectTo: 'history' },
  // A URL outside /orders is shown for a moment before the container unmounts this app
  { path: '**', children: [] }
];

// Unencapsulated so the page's panels share these styles; every rule stays under .orders-app
@Component({
  selector: 'orders-root',
  imports: [RouterOutlet],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="orders-app">
      <div class="orders-head">
        <h1>Orders</h1>
        <span class="orders-owner">Orders team · Angular</span>
      </div>
      <router-outlet />
    </div>
  `,
  styles: `
    .orders-app .orders-head { display: flex; align-items: baseline; gap: 1rem; margin-bottom: 1.5rem; }
    .orders-app .orders-head h1 { font-size: 1.75rem; font-weight: 500; margin: 0; }
    .orders-app .orders-owner { font-size: .75rem; font-weight: 500; padding: .2rem .6rem; border-radius: 1rem; background: #fbe9ec; color: #b23a4f; }
    .orders-app .orders-panel { background: #fff; border: 1px solid #e6e8ec; border-radius: 10px; padding: 1rem 1.25rem; box-shadow: 0 1px 2px rgba(16, 24, 40, .04); }
    .orders-app section.orders-panel + section.orders-panel { margin-top: 1.25rem; }
    .orders-app .orders-panel h2 { font-size: 1rem; font-weight: 500; margin: 0 0 1rem; }
    .orders-app .orders-muted { color: #757575; }
  `
})
export class OrdersComponent {}
