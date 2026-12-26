export type PublicRouteKey =
  | 'landing'
  | 'howItWorks'
  | 'features'
  | 'faq'
  | 'contact'
  | 'privacy'
  | 'terms';

export type FeaturePreviewKind =
  | 'copilot'
  | 'ingestion'
  | 'governance'
  | 'a2ui'
  | 'analytics'
  | 'workspace';

export interface WalkthroughScene {
  id: 'upload' | 'rbac' | 'rag' | 'copilot' | 'versions';
  chapterLabel: string;
  portalLabel: 'Admin Console' | 'Knowledge Assistant';
  sidebarRole: 'Enterprise Admin' | 'Knowledge Assistant';
  workspaceRole: 'Admin' | 'Employee';
  sidebarActive: 'overview' | 'documents' | 'groups' | 'audit' | 'copilot' | 'saved';
  actionCaption: string;
}

export interface LandingPillar {
  eyebrow: string;
  title: string;
  description: string;
  linkLabel: string;
  route: string;
  fragment?: string;
}

export interface WorkflowStep {
  step: string;
  title: string;
  description: string;
  detail?: string;
}

export interface FeatureSection {
  id: string;
  badge: string;
  title: string;
  summary: string;
  highlights: readonly string[];
  previewKind: FeaturePreviewKind;
}

export interface CapabilityMatrixRow {
  capability: string;
  employeePortal: string;
  employerConsole: string;
  aiCopilot: string;
}

export interface FaqCategory {
  id: string;
  title: string;
  description: string;
  items: readonly { question: string; answer: string }[];
}

export interface LegalDocument {
  title: string;
  metaTitle: string;
  metaDescription: string;
  updated: string;
  intro: string;
  sections: readonly { heading: string; body: string }[];
}

export const PUBLIC_CONTAINER = 'w-full px-4 sm:px-6 md:px-8 lg:px-12 xl:px-20 2xl:px-36';
