import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { FastButtonComponent, FastResultComponent } from '@primecoderin/fast-ui-angular';
import { LogOut } from 'lucide';
import { AuthService } from '@core/services/auth.service';
import { UserService } from '@core/services/user.service';
import { AppRoutes } from '@core/constants/app-routes';
import { resolveDefaultWorkspaceRoute, resolveWorkspaceHomeLabel } from '@core/utils/workspace-navigation.utils';

/**
 * Access Denied error view displayed when an authenticated user attempts to access
 * an endpoint or workspace route where their role lacks necessary permissions (BFLA/RBAC).
 */
@Component({
  selector: 'app-access-denied',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FastButtonComponent, FastResultComponent],
  template: `
    <main class="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 px-4 py-8">
      <div class="w-full max-w-md page-enter">
        <fast-result
          status="forbidden"
          headingLevel="h1"
          announce="assertive"
          title="Access Denied"
          description="You don't have permission to view this page. Contact your workspace administrator or switch to a workspace where you have access."
          className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-lg"
        >
          <fast-button variant="primary" size="small" (clicked)="goHome()">
            {{ primaryActionLabel() }}
          </fast-button>
          <fast-button variant="outline" size="small" [icon]="logoutIcon" (clicked)="logout()">
            Sign Out
          </fast-button>
        </fast-result>
      </div>
    </main>
  `,
})
export class AccessDeniedComponent {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly userService = inject(UserService);

  protected readonly logoutIcon = LogOut;
  protected readonly primaryActionLabel = computed(() =>
    resolveWorkspaceHomeLabel(this.userService.currentUser(), this.userService.activeTenant())
  );

  goHome(): void {
    const user = this.userService.currentUser();
    if (!user) {
      void this.router.navigate([AppRoutes.Login]);
      return;
    }
    const target = resolveDefaultWorkspaceRoute(user, this.userService.activeTenant());
    void this.router.navigateByUrl(target);
  }

  logout(): void {
    this.authService.logout();
  }
}
