export const AppRoutes = {
  Login: '/',
  HowItWorks: '/how-it-works',
  Features: '/features',
  Faq: '/faq',
  Contact: '/contact',
  PrivacyPolicy: '/privacy-policy',
  TermsOfService: '/terms-of-service',
  AuthCallback: '/auth/callback',
  Onboarding: '/onboarding',
  AcceptInvite: '/accept-invite',
  AccessDenied: '/access-denied',
  EmployerDashboard: '/employer/dashboard',
  EmployeeConversations: '/employee/conversations',
  
  // Helper to build dynamic workspace routes
  WorkspaceRoot: (slug: string) => `/app/workspaces/${encodeURIComponent(slug)}`,
  WorkspaceEmployerDashboard: (slug: string) => `/app/workspaces/${encodeURIComponent(slug)}/employer/dashboard`,
  WorkspaceEmployerSubscription: (slug: string) => `/app/workspaces/${encodeURIComponent(slug)}/employer/settings/subscription`,
  WorkspaceEmployeeConversations: (slug: string) => `/app/workspaces/${encodeURIComponent(slug)}/employee/conversations`,
  WorkspaceSharedConversation: (slug: string, roleSegment: 'employer' | 'employee', token: string) =>
    `/app/workspaces/${encodeURIComponent(slug)}/${roleSegment}/conversations/shared/${encodeURIComponent(token)}`,
  WorkspaceEmployeeSharedConversation: (slug: string, token: string) =>
    `/app/workspaces/${encodeURIComponent(slug)}/employee/conversations/shared/${encodeURIComponent(token)}`
};
