import { Routes, Router } from '@angular/router';
import { inject } from '@angular/core';
import { authGuard } from '@core/guards/auth.guard';
import { roleGuard } from '@core/guards/role.guard';
import { workspaceGuard } from '@core/guards/workspace.guard';
import { UserService } from '@core/services/user.service';
import { AppRoutes } from '@core/constants/app-routes';
import { isAdminRole } from '@core/utils/format.utils';

export const routes: Routes = [
  // Public SEO & marketing routes (server-rendered via app.routes.server.ts)
  {
    path: '',
    loadComponent: () => import('./features/public/pages/landing/public-landing.component').then(m => m.PublicLandingComponent),
    pathMatch: 'full'
  },
  {
    path: 'how-it-works',
    loadComponent: () => import('./features/public/pages/how-it-works/public-how-it-works.component').then(m => m.PublicHowItWorksComponent)
  },
  {
    path: 'features',
    loadComponent: () => import('./features/public/pages/features/public-features.component').then(m => m.PublicFeaturesComponent)
  },
  {
    path: 'faq',
    loadComponent: () => import('./features/public/pages/faq/public-faq.component').then(m => m.PublicFaqComponent)
  },
  {
    path: 'contact',
    loadComponent: () => import('./features/public/pages/contact/public-contact.component').then(m => m.PublicContactComponent)
  },
  {
    path: 'privacy-policy',
    data: { kind: 'privacy' },
    loadComponent: () => import('./features/public/pages/legal/public-legal.component').then(m => m.PublicLegalComponent)
  },
  {
    path: 'terms-of-service',
    data: { kind: 'terms' },
    loadComponent: () => import('./features/public/pages/legal/public-legal.component').then(m => m.PublicLegalComponent)
  },
  {
    path: 'auth',
    children: [
      {
        path: 'login',
        redirectTo: '/',
        pathMatch: 'full'
      },
      {
        // Dedicated OAuth callback route where Keycloak redirects with the authorization code so we can exchange it for a session token
        // The AuthCallback component handles the token exchange and navigates to the dashboard.
        path: 'callback',
        loadComponent: () => import('./features/auth/callback/callback').then(m => m.AuthCallback)
      }
    ]
  },
  {
    path: 'accept-invite',
    loadComponent: () => import('./features/accept-invite/accept-invite.component').then(m => m.AcceptInviteComponent)
  },
  {
    // UX-2 / SEC-11 / SEC-12: Dedicated access-denied page for authenticated users
    // who lack the required role or workspace membership. Redirected here by role.guard
    // and workspace.guard instead of the confusing /auth/login redirect.
    path: 'access-denied',
    loadComponent: () => import('./features/access-denied/access-denied.component').then(m => m.AccessDeniedComponent)
  },
  {
    path: 'onboarding',
    canActivate: [authGuard],
    loadComponent: () => import('./features/onboarding/onboarding.component').then(m => m.OnboardingComponent)
  },
  {
    // Handles Stripe Checkout & Billing Portal returns to forward users to their active workspace
    path: 'settings/subscription',
    canActivate: [authGuard],
    loadComponent: () => import('./features/employer/settings/subscription/subscription-redirect.component').then(m => m.SubscriptionRedirectComponent)
  },
  {
    path: 'app/workspaces/:slug',
    canActivate: [authGuard, workspaceGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        canActivate: [
          (route) => {
            const router = inject(Router);
            const userService = inject(UserService);
            const slug = route.parent?.paramMap.get('slug') || userService.activeTenant()?.tenantSlug;
            if (!slug) return router.createUrlTree([AppRoutes.Onboarding]);
            const membership = userService.currentUser()?.memberships.find(m => m.tenantSlug === slug);
            return router.createUrlTree([
              isAdminRole(membership?.role)
                ? AppRoutes.WorkspaceEmployerDashboard(slug)
                : AppRoutes.WorkspaceEmployeeConversations(slug)
            ]);
          }
        ],
        children: []
      },
      {
        path: 'employer',
        canActivate: [roleGuard],
        data: { role: 'employer' },
        loadComponent: () => import('./layout/employer-layout/employer-layout').then(m => m.EmployerLayout),
        children: [
          {
            path: '',
            redirectTo: 'dashboard',
            pathMatch: 'full'
          },
          {
            path: 'dashboard',
            loadComponent: () => import('./features/employer/dashboard/dashboard').then(m => m.Dashboard)
          },
          {
            path: 'documents',
            loadComponent: () => import('./features/employer/documents/documents').then(m => m.Documents)
          },
          {
            path: 'conversations',
            loadComponent: () => import('./features/employee/conversations/conversations').then(m => m.Conversations)
          },
          {
            path: 'conversations/shared/:token',
            loadComponent: () => import('./features/employee/conversations/shared-conversation').then(m => m.SharedConversationComponent)
          },
          {
            path: 'saved-answers',
            loadComponent: () => import('./features/employee/saved-answers/saved-answers').then(m => m.SavedAnswers)
          },
          {
            path: 'employees',
            loadComponent: () => import('./features/employer/employees/employees').then(m => m.Employees)
          },
          {
            // Settings is a nested group — each sub-page gets its own lazy chunk
            path: 'settings',
            children: [
              {
                path: '',
                redirectTo: 'departments',
                pathMatch: 'full'
              },
              {
                path: 'departments',
                loadComponent: () => import('./features/employer/departments/departments').then(m => m.Departments)
              },
              {
                path: 'user-groups',
                loadComponent: () => import('./features/employer/user-groups/user-groups').then(m => m.UserGroups)
              },
              {
                path: 'branding',
                loadComponent: () => import('./features/employer/settings/branding/branding.component').then(m => m.BrandingComponent)
              },
              {
                path: 'audit-logs',
                loadComponent: () => import('./features/employer/settings/audit-logs/audit-logs.component').then(m => m.AuditLogsComponent)
              },
              {
                path: 'subscription',
                loadComponent: () => import('./features/employer/settings/subscription/subscription.component').then(m => m.SubscriptionComponent)
              }
            ]
          },
          {
            path: 'audit-logs',
            redirectTo: 'settings/audit-logs',
            pathMatch: 'full'
          },
          {
            path: 'subscription',
            redirectTo: 'settings/subscription',
            pathMatch: 'full'
          },
          {
            path: 'profile',
            loadComponent: () => import('./features/employee/profile/profile').then(m => m.ProfileComponent)
          }


        ]
      },
      {
        path: 'employee',
        canActivate: [roleGuard],
        data: { role: 'employee' },
        loadComponent: () => import('./layout/employee-layout/employee-layout').then(m => m.EmployeeLayout),
        children: [
          {
            path: '',
            redirectTo: 'conversations',
            pathMatch: 'full'
          },
          {
            path: 'conversations',
            loadComponent: () => import('./features/employee/conversations/conversations').then(m => m.Conversations)
          },
          {
            path: 'conversations/shared/:token',
            loadComponent: () => import('./features/employee/conversations/shared-conversation').then(m => m.SharedConversationComponent)
          },
          {
            path: 'saved-answers',
            loadComponent: () => import('./features/employee/saved-answers/saved-answers').then(m => m.SavedAnswers)
          },
          {
            path: 'profile',
            loadComponent: () => import('./features/employee/profile/profile').then(m => m.ProfileComponent)
          }
        ]
      }
    ]
  },
  // Wildcard — render a premium 404 page for unknown URLs
  {
    path: '**',
    loadComponent: () => import('./features/not-found/not-found.component').then(m => m.NotFoundComponent)
  }
];
