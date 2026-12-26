import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AppRoutes } from '@core/constants/app-routes';
import { isAdminRole } from '@core/utils/format.utils';
import { UserService, CurrentUser, UserTenantMembership } from '../services/user.service';

/**
 * Route guard that validates user role permissions ('employer' or 'employee').
 * Strictly scopes the check to the current active workspace (prioritizing route slug over ambient signal)
 * to prevent Broken Function Level Authorization (BFLA).
 */
export const roleGuard: CanActivateFn = (route) => {
  const router = inject(Router);
  const userService = inject(UserService);

  const requiredRole = route.data['role'] as string;
  const currentUser = userService.currentUser();

  const validateRole = (user: CurrentUser | null) => {
    if (!user) return router.createUrlTree([AppRoutes.Login]);

    const slug = route.parent?.paramMap.get('slug') || route.paramMap.get('slug');
    const activeTenantId = userService.activeTenantId();

    let membership: UserTenantMembership | undefined;
    if (slug) {
      membership = user.memberships.find(m => m.tenantSlug === slug);
    } else if (activeTenantId) {
      membership = user.memberships.find(m => m.tenantId === activeTenantId);
    }

    if (!membership) {
      return router.createUrlTree([AppRoutes.AccessDenied]);
    }

    const effectiveRole = isAdminRole(membership.role) ? 'employer' : 'employee';
    if (effectiveRole === requiredRole) {
      return true;
    }

    return router.createUrlTree([AppRoutes.AccessDenied]);
  };

  if (currentUser) {
    return validateRole(currentUser);
  }

  return userService.getMe().pipe(
    map(res => validateRole(res.success ? res.data : null)),
    catchError(() => of(router.createUrlTree([AppRoutes.Login])))
  );
};
