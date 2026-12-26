import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FastSpinnerComponent } from '@primecoderin/fast-ui-angular';
import { UserService } from '@core/services/user.service';
import { AppRoutes } from '@core/constants/app-routes';
import { isAdminRole } from '@core/utils/format.utils';

@Component({
  selector: 'app-subscription-redirect',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FastSpinnerComponent],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
      <div class="text-center space-y-4 max-w-sm">
        <div class="w-12 h-12 mx-auto rounded-2xl bg-primary-500/10 text-primary-600 dark:text-primary-400 flex items-center justify-center">
          <fast-spinner size="medium" label="Redirecting to workspace subscription settings" />
        </div>
        <h2 class="text-lg font-bold text-slate-900 dark:text-white">Redirecting to your workspace...</h2>
        <p class="text-xs text-slate-500 dark:text-slate-400">
          Finalizing payment return and routing you to your workspace subscription settings.
        </p>
      </div>
    </div>
  `
})
export class SubscriptionRedirectComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.userService
      .getMe()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          const memberships = res.data?.memberships || [];
          const activeTenant = memberships.find(m => isAdminRole(m.role)) || memberships[0];
          const slug = activeTenant?.tenantSlug;
          const queryParams = this.route.snapshot.queryParams;

          if (slug) {
            this.router.navigateByUrl(
              this.router.createUrlTree([AppRoutes.WorkspaceEmployerSubscription(slug)], { queryParams }),
              { replaceUrl: true }
            );
          } else {
            this.router.navigate([AppRoutes.Onboarding], { replaceUrl: true });
          }
        },
        error: () => {
          this.router.navigate([AppRoutes.Login], { replaceUrl: true });
        },
      });
  }
}
