import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { FastSpinnerComponent } from '@primecoderin/fast-ui-angular';
import { AppRoutes } from '@core/constants/app-routes';
import { StorageKeys } from '@core/constants/storage-keys';
import { AuthService } from '@core/services/auth.service';
import { UserService } from '@core/services/user.service';
import { resolveDefaultWorkspaceRoute } from '@core/utils/workspace-navigation.utils';
import { BrandMarkComponent } from '@shared/components/brand-mark/brand-mark.component';

/**
 * OIDC callback handoff view shown while completing the Duende BFF sign-in redirect.
 * Actively resolves authentication and navigates if visited after app bootstrap.
 */
@Component({
  selector: 'app-auth-callback',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BrandMarkComponent, FastSpinnerComponent],
  template: `
    <main class="min-h-screen flex flex-col items-center justify-center gap-4 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 px-4">
      <app-brand-mark sizeClass="size-12" [decorative]="false" />
      <fast-spinner size="medium" label="Completing sign-in" />
      <p class="text-sm font-medium text-slate-500 dark:text-slate-400 m-0">Completing sign-in…</p>
    </main>
  `,
})
export class AuthCallback implements OnInit {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly authService = inject(AuthService);
  private readonly userService = inject(UserService);
  private readonly router = inject(Router);

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    this.authService
      .checkAuth()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(isAuthenticated => {
        if (!isAuthenticated) {
          void this.router.navigate([AppRoutes.Login]);
          return;
        }

        const pendingToken = localStorage.getItem(StorageKeys.PendingInvitation);
        if (pendingToken) {
          void this.router.navigate([AppRoutes.AcceptInvite], { queryParams: { token: pendingToken } });
          return;
        }

        this.userService
          .getMe()
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe(res => {
            if (!res.success || !res.data) {
              void this.router.navigate([AppRoutes.Login]);
              return;
            }
            const target = resolveDefaultWorkspaceRoute(res.data, this.userService.activeTenant());
            void this.router.navigateByUrl(target);
          });
      });
  }
}
