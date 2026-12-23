import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, Inject, OnInit } from '@angular/core';
import { EChartsOption } from 'echarts';

// Cognito id token getter provided by the container app
import { AUTH_TOKEN_PROVIDER, AuthTokenProvider } from '../auth-token-provider';

// Importing EChart configuration
import { initOptions } from './echarts-config/initOptions';
import { eChartOption } from './echarts-config/options';

// Importing interfaces
import { EChartsInitOptions } from './interface/echartInitOptions';
import { InventoryStats } from './interface/inventoryStats';

declare const CHARTS_BACKEND_API_URL: string;
const backendAPI = CHARTS_BACKEND_API_URL || 'http://localhost:3000';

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
  mergeOptions = {};

  constructor(private http : HttpClient, @Inject(AUTH_TOKEN_PROVIDER) private getAuthToken: AuthTokenProvider) {}

  // The API derives the user from the token, so no user identifier is sent
  async updateChartsData() {
    const token = await this.getAuthToken();

    this.http.get(`${backendAPI}/charts`, { headers: { Authorization: `Bearer ${token}` } })
      .subscribe(Response => {
        const API_Response: any = Response;

        if (Response && API_Response) {

          // Formating data according to Charts
          const formatedData: Object = this.formatData(API_Response);

          // Updating Charts
          this.mergeOptions = formatedData;
        }
      });
  }

  ngOnInit() {
    this.updateChartsData().catch(err => console.error(err));

    // Added a event listener to update the charts based on the data received on the 'CHARTS_UPDATE_EVENT' event
    window.addEventListener('CHARTS_UPDATE_EVENT', (customEvent: any) => {
      this.updateChartsData().catch(err => console.error(err));
    }, {
      passive: true
    });
  }

  formatData(inventoryStats: InventoryStats): Object {

    // Clubbing shopping categories
    const electronicsStats = Number(inventoryStats.mobilePhones) + Number(inventoryStats.cameras) + Number(inventoryStats.laptops);
    const apparel = Number(inventoryStats.jeans) + Number(inventoryStats.shirts) + Number(inventoryStats.shoes);
    const furniture = Number(inventoryStats.chairs) + Number(inventoryStats.tables) + Number(inventoryStats.wardrobes);

    const formatedData = {
      series: [{
        data: [
          { value: electronicsStats, name: 'Electronics' },
          { value: apparel, name: 'Apparel' },
          { value: furniture, name: 'Furniture' }
        ]
      }, {
        data: [
          { value: inventoryStats.mobilePhones, name: 'Mobile Phones' },
          { value: inventoryStats.cameras, name: 'Cameras' },
          { value: inventoryStats.laptops, name: 'Laptops' },
          { value: inventoryStats.jeans, name: 'Jeans' },
          { value: inventoryStats.shirts, name: 'Shirts' },
          { value: inventoryStats.shoes, name: 'Shoes' },
          { value: inventoryStats.chairs, name: 'Chairs' },
          { value: inventoryStats.tables, name: 'Tables' },
          { value: inventoryStats.wardrobes, name: 'Wardrobes' }
        ]
      }]
    };
    return formatedData;
  }
}
