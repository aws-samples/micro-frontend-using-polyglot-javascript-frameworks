import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, Inject, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EChartsOption } from 'echarts';

// Cognito id token getter provided by the container app
import { AUTH_TOKEN_PROVIDER, AuthTokenProvider } from '../auth-token-provider';

// Importing EChart configuration
import { initOptions } from './echarts-config/initOptions';
import { eChartOption } from './echarts-config/options';

// Importing interfaces
import { EChartsInitOptions } from './interface/echartInitOptions';
import { InventoryStats, isInventoryStats } from './interface/inventoryStats';

// Set by webpack DefinePlugin; defaults to http://localhost:3000 outside production builds
declare const CHARTS_BACKEND_API_URL: string;
const backendAPI = CHARTS_BACKEND_API_URL;

// Dispatched on window by react-charts-data-app after a save, with the saved values as detail
const CHARTS_UPDATE_EVENT = 'CHARTS_UPDATE_EVENT';

@Component({
  selector: 'app-root',
  standalone: false,
  // Angular 22 defaults to OnPush; mergeOptions is set from an HTTP callback
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})

export class AppComponent implements OnInit {
  title = 'angular-charts-app';

  initOpts: EChartsInitOptions = initOptions;
  options: EChartsOption = eChartOption;
  mergeOptions: EChartsOption = {};

  private readonly destroyRef = inject(DestroyRef);

  constructor(private http : HttpClient, @Inject(AUTH_TOKEN_PROVIDER) private getAuthToken: AuthTokenProvider) {}

  // Draws the saved values directly; a malformed payload falls back to reading them from the API
  private readonly onChartsUpdate = (event: Event) => {
    const detail: unknown = (event as CustomEvent<unknown>).detail;
    if (isInventoryStats(detail)) {
      this.mergeOptions = this.formatData(detail);
    } else {
      this.loadChartsData();
    }
  };

  // The API derives the user from the token, so no user identifier is sent
  async updateChartsData() {
    const token = await this.getAuthToken();

    // Sign-out can destroy the app while the token is being fetched
    if (this.destroyRef.destroyed) {
      return;
    }

    // A 204 (no saved data yet) arrives as null
    this.http.get<InventoryStats | null>(`${backendAPI}/charts`, { headers: { Authorization: `Bearer ${token}` } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (stats) => {
          if (stats) {
            this.mergeOptions = this.formatData(stats);
          }
        },
        error: (err) => console.error('Failed to load charts data', err)
      });
  }

  ngOnInit() {
    this.loadChartsData();

    window.addEventListener(CHARTS_UPDATE_EVENT, this.onChartsUpdate, { passive: true });
    this.destroyRef.onDestroy(() => window.removeEventListener(CHARTS_UPDATE_EVENT, this.onChartsUpdate));
  }

  // Number() also reads rows saved as strings before values were stored as numbers
  formatData(inventoryStats: InventoryStats): EChartsOption {
    const value = (field: keyof InventoryStats) => Number(inventoryStats[field]);

    // Clubbing shopping categories
    const electronicsStats = value('mobilePhones') + value('cameras') + value('laptops');
    const apparel = value('jeans') + value('shirts') + value('shoes');
    const furniture = value('chairs') + value('tables') + value('wardrobes');

    return {
      series: [{
        data: [
          { value: electronicsStats, name: 'Electronics' },
          { value: apparel, name: 'Apparel' },
          { value: furniture, name: 'Furniture' }
        ]
      }, {
        data: [
          { value: value('mobilePhones'), name: 'Mobile Phones' },
          { value: value('cameras'), name: 'Cameras' },
          { value: value('laptops'), name: 'Laptops' },
          { value: value('jeans'), name: 'Jeans' },
          { value: value('shirts'), name: 'Shirts' },
          { value: value('shoes'), name: 'Shoes' },
          { value: value('chairs'), name: 'Chairs' },
          { value: value('tables'), name: 'Tables' },
          { value: value('wardrobes'), name: 'Wardrobes' }
        ]
      }]
    };
  }

  private loadChartsData() {
    this.updateChartsData().catch(err => console.error(err));
  }
}
