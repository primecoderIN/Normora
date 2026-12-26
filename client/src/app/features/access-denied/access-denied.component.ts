import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { FastButtonComponent, FastResultComponent } from '@primecoderin/fast-ui-angular';
import { LogOut } from 'lucide';
import { AuthService } from '@core/services/auth.service';
import { UserService } from '@core/services/user.service';
import { TenantRoles } from '@core/constants/tenant-roles';
import { AppRoutes } from '@core/constants/app-routes';

/**
 * Access Denied error view displayed when an authenticated user attempts to access
 * an endpoint or workspace route where their role lacks necessary permissions (BFLA/RBAC).
 */
@Component({
  selector: 'app-access-denied',
  standalone: true,
  imports: [FastButtonComponent, FastResultComponent],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 px-4 py-8">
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
            Go to Dashboard
          </fast-button>
          <fast-button variant="outline" size="small" [icon]="logoutIcon" (clicked)="logout()">
            Sign Out
          </fast-button>
        </fast-result>
      </div>
    </div>
  `,
})
export class AccessDeniedComponent {
  private router = inject(Router);
  private authService = inject(AuthService);
  private userService = inject(UserService);

  protected readonly logoutIcon = LogOut;

  goHome() {
    const user = this.userService.currentUser();
    const activeTenant = this.userService.activeTenant();

    if (activeTenant) {
      const membership = user?.memberships?.find(m => m.tenantId === activeTenant.tenantId);
      const isAdmin = membership?.role === TenantRoles.Admin;
      const target = isAdmin
        ? AppRoutes.WorkspaceEmployerDashboard(activeTenant.tenantSlug)
        : AppRoutes.WorkspaceEmployeeConversations(activeTenant.tenantSlug);
      this.router.navigateByUrl(target);
      return;
    }

    if (user?.memberships && user.memberships.length > 0) {
      const defaultMembership = user.memberships.find(m => !m.isPersonal) || user.memberships[0];
      const isAdmin = defaultMembership.role === TenantRoles.Admin;
      const slug = defaultMembership.tenantSlug;
      if (slug) {
        const target = isAdmin
          ? AppRoutes.WorkspaceEmployerDashboard(slug)
          : AppRoutes.WorkspaceEmployeeConversations(slug);
        this.router.navigateByUrl(target);
        return;
      }
    }

    this.router.navigate([AppRoutes.Login]);
  }

  logout() {
    this.authService.logout();
  }
}
