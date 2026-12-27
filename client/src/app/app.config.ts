import { ApplicationConfig, ErrorHandler, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { FAST_ICONS, provideFastUi } from '@primecoderin/fast-ui-angular';
import {
  PreloadAllModules,
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withPreloading,
} from '@angular/router';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideCopilotKit } from '@copilotkit/angular';
import { routes } from './app.routes';
import { StorageKeys } from '@core/constants/storage-keys';
import { tenantInterceptor } from '@core/interceptors/tenant.interceptor';
import { apiInterceptor } from '@core/interceptors/api.interceptor';
import { csrfInterceptor } from '@core/interceptors/csrf.interceptor';
import { provideClientHydration } from '@angular/platform-browser';
import { GlobalErrorHandler } from '@core/services/global-error-handler.service';

// The appConfig is the central configuration file for our standalone Angular application.
// It tells Angular what global services (providers) should be available everywhere in the app.
export const appConfig: ApplicationConfig = {
  providers: [
    provideAnimationsAsync(),
    provideFastUi({
      themeMode: 'light',
      direction: 'ltr',
      density: 'compact',
      icons: FAST_ICONS,
      branding: {
        primary: '#4f46e5',
        onPrimary: '#ffffff',
      },
    }),
    // Catches unhandled errors globally in the browser
    provideBrowserGlobalErrorListeners(),
    { provide: ErrorHandler, useClass: GlobalErrorHandler },

    // Sets up our routing system. withPreloading eagerly downloads lazy chunks in
    // the background after the initial page loads, so navigating between routes is instant.
    // withComponentInputBinding allows route params/data to be bound directly via @Input().
    provideRouter(
      routes,
      withPreloading(PreloadAllModules),
      withComponentInputBinding(),
      withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'enabled' })
    ),

    // Configures the HTTP Client used to make API calls to the backend.
    // We attach our interceptors here to automatically attach the CSRF header and Tenant ID.
    provideHttpClient(withFetch(), withInterceptors([csrfInterceptor, tenantInterceptor, apiInterceptor])),

    provideClientHydration(),

    // Registers the CopilotKit Angular runtime configuration pointing to Normora's AG-UI backend endpoint.
    provideCopilotKit({
      runtimeUrl: '/api/copilotkit',
      credentials: 'same-origin',
      headers: () => {
        const headers: Record<string, string> = {
          'X-CSRF': '1',
        };
        if (typeof sessionStorage !== 'undefined') {
          const tenantId = sessionStorage.getItem(StorageKeys.TenantId);
          if (tenantId) {
            headers['X-Tenant-Id'] = tenantId;
          }
        }
        return headers;
      },
    }),
  ],
};
