import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { ButtonSize, ButtonVariant, FastButtonComponent } from '@primecoderin/fast-ui-angular';
import { ArrowRight } from 'lucide';
import { AuthService } from '@core/services/auth.service';
import { UserService } from '@core/services/user.service';
import { TenantRoles } from '@core/constants/tenant-roles';
import { AppRoutes } from '@core/constants/app-routes';

/**
 * Session-aware CTA button shared across public marketing pages.
 * Routes signed-in users directly into their active workspace and initiates BFF login when signed out.
 */
@Component({
  selector: 'app-public-session-action',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FastButtonComponent],
  template: `
    <fast-button
      [variant]="variant()"
      [size]="size()"
      [trailingIcon]="showArrow() ? arrowRightIcon : null"
      [className]="className()"
      (clicked)="handleAction()"
    >
      {{ isSignedIn() ? signedInLabel() : signedOutLabel() }}
    </fast-button>
  `,
})
export class PublicSessionActionComponent {
  private readonly authService = inject(AuthService);
  private readonly userService = inject(UserService);
  private readonly router = inject(Router);

  protected readonly arrowRightIcon = ArrowRight;

  signedOutLabel = input<string>('Sign in');
  signedInLabel = input<string>('Open Workspace');
  variant = input<ButtonVariant>('primary');
  size = input<ButtonSize>('small');
  showArrow = input<boolean>(false);
  className = input<string>('');

  readonly isSignedIn = computed(() =>
    this.authService.isAuthenticated || Boolean(this.userService.currentUser())
  );

  handleAction(): void {
    if (!this.isSignedIn()) {
      this.authService.login();
      return;
    }

    const user = this.userService.currentUser();
    const activeTenant = this.userService.activeTenant();

    if (activeTenant) {
      const membership = user?.memberships?.find(m => m.tenantId === activeTenant.tenantId);
      const isAdmin = membership?.role === TenantRoles.Admin;
      const target = isAdmin
        ? AppRoutes.WorkspaceEmployerDashboard(activeTenant.tenantSlug)
        : AppRoutes.WorkspaceEmployeeConversations(activeTenant.tenantSlug);
      void this.router.navigateByUrl(target);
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
        void this.router.navigateByUrl(target);
        return;
      }
    }

    void this.router.navigate([AppRoutes.Onboarding]);
  }
}
