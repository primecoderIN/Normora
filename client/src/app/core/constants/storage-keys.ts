import { AppRoutes } from './app-routes';

/**
 * Centralized browser storage keys to eliminate magic string literals across services and interceptors.
 */
export const StorageKeys = {
  Theme: 'theme',
  PendingInvitation: 'pending_invitation',
  TenantId: 'normora_tenant_id',
} as const;

/**
 * Public routes that must remain accessible without redirecting anonymous users to `/`.
 */
export const PUBLIC_ROUTE_PATHS: ReadonlySet<string> = new Set<string>([
  AppRoutes.Login,
  AppRoutes.HowItWorks,
  AppRoutes.Features,
  AppRoutes.Faq,
  AppRoutes.Contact,
  AppRoutes.PrivacyPolicy,
  AppRoutes.TermsOfService,
  AppRoutes.AcceptInvite,
]);

/**
 * Normalizes a pathname by stripping query/hash segments and trailing slashes (preserving root `/`).
 */
export function normalizePathname(urlOrPath: string): string {
  const pathOnly = urlOrPath.split(/[?#]/)[0] || '/';
  if (pathOnly.length > 1 && pathOnly.endsWith('/')) {
    return pathOnly.slice(0, -1);
  }
  return pathOnly;
}

/**
 * Returns true when the given path belongs to an unauthenticated/public route.
 */
export function isPublicRoutePath(urlOrPath: string): boolean {
  return PUBLIC_ROUTE_PATHS.has(normalizePathname(urlOrPath));
}
