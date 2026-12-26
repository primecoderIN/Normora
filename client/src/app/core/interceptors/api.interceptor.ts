import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { FastUiToastService } from '@primecoderin/fast-ui-angular';
import { catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';
import { environment } from '@env/environment';
import { AppRoutes } from '@core/constants/app-routes';
import { ApiMessages } from '@core/constants/api-messages';
import { isPublicRoutePath } from '@core/constants/storage-keys';
import { AuthService } from '@core/services/auth.service';
import { UserService } from '@core/services/user.service';

/**
 * HTTP interceptor that prefixes API/BFF requests with the configured backend URL
 * and centralizes HTTP error handling (session expiry cleanup, quota alerts, BFLA/BOLA toasts).
 */
export const apiInterceptor: HttpInterceptorFn = (req, next) => {
  const toastService = inject(FastUiToastService, { optional: true });
  const router = inject(Router);
  const authService = inject(AuthService);
  const userService = inject(UserService);

  let apiReq = req;
  if (req.url.startsWith('/api/') || req.url.startsWith('/bff/')) {
    apiReq = req.clone({
      url: `${environment.apiUrl}${req.url}`
    });
  }

  return next(apiReq).pipe(
    catchError(error => {
      const isAnonymousSessionCheck = req.url.includes('/bff/user');

      switch (error.status) {
        case 401:
          // Never kick anonymous visitors off public routes or `/accept-invite` on `/bff/user` probe.
          if (!isAnonymousSessionCheck) {
            authService.resetAuthState();
            userService.clear();
            if (!isPublicRoutePath(router.url)) {
              void router.navigate([AppRoutes.Login]);
            }
          }
          break;

        case 402:
          toastService?.warning(
            `${ApiMessages.PlanLimitExceeded.summary}: ${error.error?.message || ApiMessages.PlanLimitExceeded.detail}`,
            { timeoutMs: 6000 }
          );
          break;

        case 403:
          toastService?.warning(
            `${ApiMessages.Forbidden.summary}: ${error.error?.message || ApiMessages.Forbidden.detail}`,
            { timeoutMs: 5000 }
          );
          break;

        case 429:
          toastService?.warning(
            `${ApiMessages.RateLimit.summary}: ${ApiMessages.RateLimit.detail}`,
            { timeoutMs: 6000 }
          );
          break;

        case 404:
          if (req.method !== 'GET' && toastService) {
            toastService.warning(
              `${ApiMessages.NotFound.summary}: ${error.error?.message || ApiMessages.NotFound.detail}`,
              { timeoutMs: 4000 }
            );
          }
          break;

        default:
          if (error.status >= 500 && toastService) {
            toastService.error(
              `${ApiMessages.ServerError.summary}: ${ApiMessages.ServerError.detail}`,
              { timeoutMs: 6000 }
            );
          }
          break;
      }

      return throwError(() => error);
    })
  );
};
