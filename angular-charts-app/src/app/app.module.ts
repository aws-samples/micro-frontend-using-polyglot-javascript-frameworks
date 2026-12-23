import { provideHttpClient } from '@angular/common/http';
import { ApplicationRef, DoBootstrap, InjectionToken, NgModule, inject, provideZoneChangeDetection } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { NgxEchartsModule } from 'ngx-echarts';
import { AppComponent } from './components/app.component';

// Element the container app mounts the charts into; standalone runs use <app-root>
export const HOST_ELEMENT = new InjectionToken<HTMLElement>('HOST_ELEMENT');

// Aborted when the container unmounts before bootstrap finishes
export const UNMOUNT_SIGNAL = new InjectionToken<AbortSignal>('UNMOUNT_SIGNAL');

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
  ]
})

export class AppModule implements DoBootstrap {
  private readonly hostElement = inject(HOST_ELEMENT, { optional: true });
  private readonly unmountSignal = inject(UNMOUNT_SIGNAL, { optional: true });

  ngDoBootstrap(appRef: ApplicationRef) {
    // Rendering after unmount would clobber the next mount in the same element
    if (this.unmountSignal?.aborted) {
      return;
    }
    appRef.bootstrap(AppComponent, this.hostElement ?? 'app-root');
  }
}
