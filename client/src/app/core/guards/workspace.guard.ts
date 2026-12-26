import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AppRoutes } from '@core/constants/app-routes';
import { UserService, CurrentUser, UserTenantMembership } from '../services/user.service';
import { TenantBrandingService } from '../services/tenant-branding.service';

/**
 * Route guard that resolves the active workspace by slug from route parameters.
 * Validates the authenticated user's tenant membership, updates activeTenantId,
 * loads tenant branding, or redirects to access-denied.
 */
export const workspaceGuard: CanActivateFn = (route) => {
  const userService = inject(UserService);
  const brandingService = inject(TenantBrandingService);
  const router = inject(Router);

  const slug = route.paramMap.get('slug');
  if (!slug) {
    return router.createUrlTree([AppRoutes.Login]);
  }

  const currentUser = userService.currentUser();

  const validateAccess = (user: CurrentUser | null) => {
    if (!user) return router.createUrlTree([AppRoutes.Login]);

    const membership = user.memberships.find((m: UserTenantMembership) => m.tenantSlug === slug);
    if (!membership) {
      return router.createUrlTree([AppRoutes.AccessDenied]);
    }

    userService.setActiveTenant(membership.tenantId);
    brandingService.loadBrandingForSlug(slug);
    return true;
  };

  if (currentUser) {
    return validateAccess(currentUser);
  }

  return userService.getMe().pipe(
    map(res => validateAccess(res.success ? res.data : null)),
    catchError(() => of(router.createUrlTree([AppRoutes.Login])))
  );
};
