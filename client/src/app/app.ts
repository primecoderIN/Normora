import { Component, DestroyRef, OnInit, OnDestroy, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterOutlet, Router } from '@angular/router';
import { FastDesignSystemProviderComponent, FastUiToastService } from '@primecoderin/fast-ui-angular';
import { AuthService } from './core/services/auth.service';
import { UserService } from './core/services/user.service';
import { TenantBrandingService } from './core/services/tenant-branding.service';
import { ThemeService } from './core/services/theme.service';
import { FaviconService } from './core/services/favicon.service';
import { NotificationRealtimeService } from './core/services/notification-realtime.service';
import { AppRoutes } from '@core/constants/app-routes';
import { ApiMessages } from '@core/constants/api-messages';
import { StorageKeys, isPublicRoutePath, normalizePathname } from '@core/constants/storage-keys';
import { isAdminRole } from '@core/utils/format.utils';
import { BrandMarkComponent } from '@shared/components/brand-mark/brand-mark.component';

@Component({
  imports: [RouterOutlet, FastDesignSystemProviderComponent, BrandMarkComponent],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App implements OnInit, OnDestroy {
  protected readonly title = signal('client');
  protected readonly securingLabel = ApiMessages.SecuringWorkspace;

  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly userService = inject(UserService);
  protected readonly brandingService = inject(TenantBrandingService);
  protected readonly themeService = inject(ThemeService);
  private readonly faviconService = inject(FaviconService);
  private readonly toastService = inject(FastUiToastService);
  private readonly notificationService = inject(NotificationRealtimeService);

  protected readonly authInitializing = signal(this.shouldBlockInitialRender());
  protected readonly authStatus = signal<string>(ApiMessages.CheckingSignIn);

  private shouldBlockInitialRender(): boolean {
    if (!isPlatformBrowser(this.platformId)) {
      return false;
    }
    return !isPublicRoutePath(window.location.pathname);
  }

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    // Ensure favicon bootstrap reference is retained across tree-shaking
    void this.faviconService.activeFavicon();

    this.authService
      .checkAuth()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (isAuthenticated) => {
          const currentPath = normalizePathname(window.location.pathname);
          const isAuthRoute =
            currentPath === AppRoutes.Login ||
            currentPath.startsWith(AppRoutes.AuthCallback) ||
            currentPath.startsWith('/signin-oidc');

          if (isAuthenticated) {
            if (isAuthRoute || !this.userService.currentUser()) {
              this.authStatus.set(ApiMessages.LoadingWorkspace);

              this.userService
                .getMe()
                .pipe(takeUntilDestroyed(this.destroyRef))
                .subscribe({
                  next: (response) => {
                    if (!response.success || !response.data) {
                      this.authStatus.set(ApiMessages.ProfileLoadFailed);
                      this.authInitializing.set(false);
                      if (!isPublicRoutePath(currentPath)) {
                        this.toastService.error(
                          `${ApiMessages.ServerError.summary}: ${ApiMessages.ProfileLoadFailed}`
                        );
                      }
                      return;
                    }

                    const memberships = response.data.memberships;

                    if (!isAuthRoute) {
                      void this.notificationService.connect();
                      this.authInitializing.set(false);
                      return;
                    }

                    const pendingToken = localStorage.getItem(StorageKeys.PendingInvitation);
                    if (pendingToken) {
                      void this.notificationService.connect();
                      this.authInitializing.set(false);
                      void this.router.navigate([AppRoutes.AcceptInvite], {
                        queryParams: { token: pendingToken }
                      });
                      return;
                    }

                    if (memberships.length === 0) {
                      void this.notificationService.connect();
                      this.authInitializing.set(false);
                      void this.router.navigate([AppRoutes.Onboarding]);
                      return;
                    }

                    const defaultMembership = memberships.find(m => !m.isPersonal) || memberships[0];
                    const tenantSlug = defaultMembership.tenantSlug;
                    const isAdmin = isAdminRole(defaultMembership.role);

                    void this.notificationService.connect();
                    this.authInitializing.set(false);

                    if (tenantSlug) {
                      this.brandingService.loadBrandingForSlug(tenantSlug);
                      const fullPath = isAdmin
                        ? AppRoutes.WorkspaceEmployerDashboard(tenantSlug)
                        : AppRoutes.WorkspaceEmployeeConversations(tenantSlug);
                      void this.router.navigateByUrl(fullPath);
                    } else {
                      void this.router.navigate([AppRoutes.Onboarding]);
                    }
                  },
                  error: () => {
                    this.authStatus.set(ApiMessages.ProfileLoadFailed);
                    this.authInitializing.set(false);
                  }
                });
            } else {
              void this.notificationService.connect();
              this.authInitializing.set(false);
            }
          } else if (currentPath.startsWith(AppRoutes.AuthCallback) || currentPath.startsWith('/signin-oidc')) {
            this.authStatus.set(ApiMessages.SignInIncomplete);
            this.authInitializing.set(false);
            void this.router.navigate([AppRoutes.Login]);
          } else {
            this.authInitializing.set(false);
          }
        },
        error: () => {
          this.authStatus.set(ApiMessages.SignInIncomplete);
          this.authInitializing.set(false);
          if (!isPublicRoutePath(window.location.pathname)) {
            void this.router.navigate([AppRoutes.Login]);
          }
        }
      });

    this.notificationService.invitationReceived$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(event => {
        this.toastService.info(
          `${ApiMessages.InvitationReceived.summary}: ${ApiMessages.InvitationReceived.detail(event.tenantName)}`,
          { timeoutMs: 10000 }
        );
      });
  }

  ngOnDestroy(): void {
    if (isPlatformBrowser(this.platformId)) {
      void this.notificationService.disconnect();
    }
  }
}
