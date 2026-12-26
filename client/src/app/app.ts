import { Component, OnInit, OnDestroy, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { RouterOutlet, Router } from '@angular/router';
import { AuthService } from './core/services/auth.service';
import { UserService } from './core/services/user.service';
import { TenantBrandingService } from './core/services/tenant-branding.service';
import { ThemeService } from './core/services/theme.service';
import { FaviconService } from './core/services/favicon.service';
import { FastDesignSystemProviderComponent, FastUiToastService } from '@primecoderin/fast-ui-angular';
import { NotificationRealtimeService } from './core/services/notification-realtime.service';
import { TenantRoles } from './core/constants/tenant-roles';
import { AppRoutes } from '@core/constants/app-routes';
import { ApiMessages } from '@core/constants/api-messages';
import { BrandMarkComponent } from '@shared/components/brand-mark/brand-mark.component';

// This is the Root Component of our Angular application. 
// Think of it as the main container that holds everything else.
@Component({
  // The 'imports' array allows us to use other standalone components/directives in this component.
  // We need RouterOutlet so Angular knows where to render the page content based on the URL.
  imports: [RouterOutlet, FastDesignSystemProviderComponent, BrandMarkComponent],
  selector: 'app-root',

  templateUrl: './app.html',
})
export class App implements OnInit, OnDestroy {
  // A 'signal' is a new Angular feature for managing state reactively.
  protected readonly title = signal('client');
  
  // 'inject' is the modern way to request a service from Angular's Dependency Injection system.
  private platformId = inject(PLATFORM_ID);
  private authService = inject(AuthService);
  private router = inject(Router);
  private userService = inject(UserService);
  protected brandingService = inject(TenantBrandingService);
  protected themeService = inject(ThemeService);
  // Bootstraps theme- and tenant-reactive favicon synchronization across all routes
  private readonly faviconService = inject(FaviconService);
  private toastService = inject(FastUiToastService);
  private notificationService = inject(NotificationRealtimeService);

  private readonly publicPaths = new Set<string>([
    AppRoutes.Login,
    AppRoutes.HowItWorks,
    AppRoutes.Features,
    AppRoutes.Faq,
    AppRoutes.Contact,
    AppRoutes.PrivacyPolicy,
    AppRoutes.TermsOfService,
  ]);

  protected readonly authInitializing = signal(this.shouldBlockInitialRender());
  protected readonly authStatus = signal('Checking your sign-in...');

  private shouldBlockInitialRender(): boolean {
    if (!isPlatformBrowser(this.platformId)) {
      return false;
    }
    return !this.publicPaths.has(window.location.pathname);
  }

  // ngOnInit is a lifecycle hook. It runs exactly once when this component is first created.
  ngOnInit() {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    // Step 1: Subdomain routing has been removed in favor of path-based workspace routing.
    // Branding is now applied after authentication in the workspace routing logic.

    // Step 2: Check authentication state via BFF.
    this.authService.checkAuth().subscribe({
      next: (isAuthenticated) => {
      if (isAuthenticated) {


        const currentPath = window.location.pathname;
        const isAuthRoute =
          currentPath === AppRoutes.Login ||
          currentPath.startsWith(AppRoutes.AuthCallback) ||
          currentPath.startsWith('/signin-oidc');

        if (isAuthRoute || !this.userService.currentUser()) {
          this.authStatus.set('Loading your workspace...');

          this.userService.getMe().subscribe({
            next: (response) => {
              if (!response.success || !response.data) {
                this.authStatus.set('We could not load your profile. Returning to sign in...');
                this.authService.logout();
                this.authInitializing.set(false);
                return;
              }

              const memberships = response.data.memberships;

              if (!isAuthRoute) {
                this.notificationService.connect();
                this.authInitializing.set(false);
                return;
              }

              const pendingToken = localStorage.getItem('pending_invitation');
              if (pendingToken) {
                this.notificationService.connect();
                this.authInitializing.set(false);
                this.router.navigate([AppRoutes.AcceptInvite], { queryParams: { token: pendingToken } });
                return;
              }

              if (memberships.length === 0) {
                this.notificationService.connect();
                this.authInitializing.set(false);
                this.router.navigate([AppRoutes.Onboarding]);
                return;
              }

              // Determine the default workspace (prefer non-personal)
              const defaultMembership = memberships.find(m => !m.isPersonal) || memberships[0];
              const tenantSlug = defaultMembership.tenantSlug;
              const isAdmin = defaultMembership.role === TenantRoles.Admin;
              const targetPath = isAdmin ? AppRoutes.EmployerDashboard : AppRoutes.EmployeeConversations;

              // Route user to their workspace
              if (tenantSlug) {
                // Apply branding directly
                this.brandingService.applyBrandingForSlug(tenantSlug).subscribe();
                
                // Navigate to the workspace path
                const fullPath = isAdmin ? AppRoutes.WorkspaceEmployerDashboard(tenantSlug) : AppRoutes.WorkspaceEmployeeConversations(tenantSlug);
                this.notificationService.connect();
                this.authInitializing.set(false);
                this.router.navigateByUrl(fullPath);
              } else {
                // Fallback if no memberships (should rarely happen if backend creates personal workspace)
                this.notificationService.connect();
                this.authInitializing.set(false);
                this.router.navigate([targetPath]);
              }
            },
            error: () => {
              this.authStatus.set('We could not verify your account. Returning to sign in...');
              this.authService.logout();
              this.authInitializing.set(false);
            }
          });
        } else {
          this.notificationService.connect();
          this.authInitializing.set(false);
        }
      } else if (window.location.pathname.startsWith(AppRoutes.AuthCallback) || window.location.pathname.startsWith('/signin-oidc')) {
        this.authStatus.set(ApiMessages.SignInIncomplete);
        this.authInitializing.set(false);
        this.router.navigate([AppRoutes.Login]);
      } else {
        this.authInitializing.set(false);
      }
      },
      error: () => {
        this.authStatus.set(ApiMessages.SignInIncomplete);
        this.authInitializing.set(false);
        if (!this.publicPaths.has(window.location.pathname)) {
          this.router.navigate([AppRoutes.Login]);
        }
      }
    });

    // Step 3: Listen for real-time notifications
    this.notificationService.invitationReceived$.subscribe(event => {
      this.toastService.info(
        `${ApiMessages.InvitationReceived.summary}: ${ApiMessages.InvitationReceived.detail(event.tenantName)}`,
        { timeoutMs: 10000 }
      );
    });
  }

  ngOnDestroy() {
    if (isPlatformBrowser(this.platformId)) {
      this.notificationService.disconnect();
    }
  }
}
