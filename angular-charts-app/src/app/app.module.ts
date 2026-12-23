import { provideHttpClient } from '@angular/common/http';
import { NgModule, provideZoneChangeDetection } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { NgxEchartsModule } from 'ngx-echarts';
import { AppComponent } from './components/app.component';

@NgModule({
  declarations: [
    AppComponent
  ],
  imports: [
    NgxEchartsModule.forRoot({
      echarts: () => import('echarts')
    }),
    BrowserModule
  ],
  providers: [
    // Angular 21+ defaults to zoneless; chart updates rely on zone.js change detection
    provideZoneChangeDetection(),
    provideHttpClient()
  ],
  bootstrap: [AppComponent]
})

export class AppModule {}
