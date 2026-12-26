import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Params, Router } from '@angular/router';
import { FastUiToastService } from '@primecoderin/fast-ui-angular';
import { ApiMessages } from '@core/constants/api-messages';
import { isAdminRole } from '@core/utils/format.utils';
import { UserService } from './user.service';

/**
 * Universal service for resolving and actuating workspace-scoped routes from AI tool calls and action cards.
 * Automatically injects active workspace slug and normalizes routes according to user privileges (BFLA defense).
 */
@Injectable({
  providedIn: 'root'
})
export class WorkspaceRouteService {
  private readonly router = inject(Router);
  private readonly userService = inject(UserService);
  private readonly toastService = inject(FastUiToastService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  /**
   * Resolves a workspace relative path (e.g. '/employer/documents', '/employee/conversations')
   * into a fully qualified workspace route ('/app/workspaces/:slug/employer/documents') and navigates to it.
   */
  resolveAndNavigate(targetRoute: string, queryParams?: Params): void {
    if (!targetRoute) return;

    if (targetRoute.startsWith('http://') || targetRoute.startsWith('https://')) {
      if (this.isBrowser) {
        window.open(targetRoute, '_blank', 'noopener,noreferrer');
      }
      return;
    }

    const activeTenant = this.userService.activeTenant();
    let slug = activeTenant?.tenantSlug;
    let normalizedPath = targetRoute.trim();

    // Extract slug & relative path if a full `/app/workspaces/:slug/...` URL was passed,
    // so BFLA role normalization and queryParams are still consistently enforced.
    const workspaceMatch = normalizedPath.match(/^\/app\/workspaces\/([^/?#]+)(\/.*)?$/);
    if (workspaceMatch) {
      slug = decodeURIComponent(workspaceMatch[1]);
      normalizedPath = workspaceMatch[2] || '/';
    }

    if (!slug) {
      const currentMatch = this.router.url.match(/\/app\/workspaces\/([^/?#]+)/);
      if (currentMatch) {
        slug = decodeURIComponent(currentMatch[1]);
      }
    }

    if (!slug) {
      this.toastService.warning(
        `${ApiMessages.WorkspaceContextMissing.summary}: ${ApiMessages.WorkspaceContextMissing.detail}`
      );
      return;
    }

    const effectiveRole = isAdminRole(activeTenant?.role) ? 'employer' : 'employee';

    if (!normalizedPath.startsWith('/')) {
      normalizedPath = '/' + normalizedPath;
    }

    if (effectiveRole === 'employee' && normalizedPath.startsWith('/employer/')) {
      const subPath = normalizedPath.substring('/employer/'.length);

      if (subPath.startsWith('conversations')) {
        normalizedPath = '/employee/' + subPath;
      } else if (subPath.startsWith('profile')) {
        normalizedPath = '/employee/profile';
      } else if (subPath.startsWith('saved-answers')) {
        normalizedPath = '/employee/saved-answers';
      } else {
        this.toastService.warning(
          `${ApiMessages.AdminPrivilegesRequired.summary}: ${ApiMessages.AdminPrivilegesRequired.detail}`
        );
        return;
      }
    }

    if (effectiveRole === 'employer' && normalizedPath.startsWith('/employee/')) {
      const subPath = normalizedPath.substring('/employee/'.length);
      normalizedPath = '/employer/' + subPath;
    }

    if (normalizedPath === '/' || !normalizedPath) {
      normalizedPath = effectiveRole === 'employer' ? '/employer/dashboard' : '/employee/conversations';
    }

    const fullUrl = `/app/workspaces/${encodeURIComponent(slug)}${normalizedPath}`;

    if (queryParams && Object.keys(queryParams).length > 0) {
      const urlTree = this.router.parseUrl(fullUrl);
      Object.assign(urlTree.queryParams, queryParams);
      void this.router.navigateByUrl(urlTree);
    } else {
      void this.router.navigateByUrl(fullUrl);
    }
  }
}
