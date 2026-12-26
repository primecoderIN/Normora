import { AppRoutes } from '@core/constants/app-routes';
import { CurrentUser, UserTenantMembership } from '@core/services/user.service';
import { isAdminRole } from './format.utils';

/**
 * Resolves the canonical workspace landing route for an authenticated user,
 * preferring the active workspace or first non-personal organization.
 */
export function resolveDefaultWorkspaceRoute(
  user: CurrentUser | null,
  activeTenant?: UserTenantMembership | null
): string {
  if (activeTenant?.tenantSlug) {
    const membership = user?.memberships?.find(m => m.tenantId === activeTenant.tenantId) ?? activeTenant;
    return isAdminRole(membership.role)
      ? AppRoutes.WorkspaceEmployerDashboard(activeTenant.tenantSlug)
      : AppRoutes.WorkspaceEmployeeConversations(activeTenant.tenantSlug);
  }

  if (user?.memberships && user.memberships.length > 0) {
    const defaultMembership = user.memberships.find(m => !m.isPersonal) || user.memberships[0];
    if (defaultMembership.tenantSlug) {
      return isAdminRole(defaultMembership.role)
        ? AppRoutes.WorkspaceEmployerDashboard(defaultMembership.tenantSlug)
        : AppRoutes.WorkspaceEmployeeConversations(defaultMembership.tenantSlug);
    }
  }

  return AppRoutes.Onboarding;
}

/**
 * Returns a role-appropriate home button label ("Go to Dashboard" vs "Go to Conversations").
 */
export function resolveWorkspaceHomeLabel(
  user: CurrentUser | null,
  activeTenant?: UserTenantMembership | null
): string {
  const membership =
    activeTenant ??
    user?.memberships?.find(m => !m.isPersonal) ??
    user?.memberships?.[0] ??
    null;
  if (!membership) return 'Return to Normora';
  return isAdminRole(membership.role) ? 'Go to Dashboard' : 'Go to Conversations';
}
