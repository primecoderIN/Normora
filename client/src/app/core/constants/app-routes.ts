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
  WorkspaceRoot: (slug: string) => `/app/workspaces/${slug}`,
  WorkspaceEmployerDashboard: (slug: string) => `/app/workspaces/${slug}/employer/dashboard`,
  WorkspaceEmployeeConversations: (slug: string) => `/app/workspaces/${slug}/employee/conversations`,
  WorkspaceEmployeeSharedConversation: (slug: string, token: string) => `/app/workspaces/${slug}/employee/conversations/shared/${token}`
};
