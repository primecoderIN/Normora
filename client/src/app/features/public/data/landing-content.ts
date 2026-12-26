import { LandingPillar, WalkthroughScene, WorkflowStep } from './public-content.types';

export const BRAND_NAV_FOOTER_CONTENT = {
  brand: {
    name: 'Normora',
    tagline: 'Multi-tenant enterprise AI knowledge base with source-cited RAG, multimodal OCR, and zero-token BFF security.',
    rights: '© 2026 Normora. All rights reserved.',
  },
  nav: {
    howItWorks: 'How It Works',
    features: 'Features',
    faq: 'FAQ',
    contact: 'Contact',
    signIn: 'Sign in',
    openWorkspace: 'Open Workspace',
    menuLabel: 'Public navigation menu',
  },
  footer: {
    productHeading: 'Product',
    supportHeading: 'Support',
    legalHeading: 'Legal',
    home: 'Home',
    howItWorks: 'How It Works',
    features: 'Features',
    signIn: 'Sign in',
    faq: 'FAQ',
    contact: 'Contact & Support',
    privacy: 'Privacy Policy',
    terms: 'Terms of Service',
  },
} as const;

export const LANDING_PAGE_CONTENT = {
  metaTitle: 'Normora — Enterprise AI Knowledge Workspace with Cited Answers',
  metaDescription:
    'Turn company policies, handbooks, and PDFs into source-cited AI answers with department-level RBAC, multimodal OCR, and zero-token BFF security.',
  badge: 'Enterprise AI Knowledge Workspace',
  heroTitle: 'Find trusted answers. Move your whole team forward.',
  heroSubtitle:
    'Upload policies, handbooks, and SOPs once. Normora extracts every page with multimodal OCR, enforces department permissions, and delivers source-cited answers in seconds.',
  primaryCta: 'Sign in to Normora',
  openWorkspaceCta: 'Open Workspace',
  secondaryCta: 'See how it works',
  trustStrip: [
    'Zero browser token storage (Duende BFF)',
    'Multimodal PDF, DOCX & image OCR',
    'Department & user-group RBAC scoping',
    'Clickable passage citations on every answer',
  ],
  walkthrough: {
    windowTitle: 'app.normora.io/app/workspaces/acme-corp',
    liveBadge: 'Interactive Walkthrough',
    playLabel: 'Play walkthrough',
    pauseLabel: 'Pause walkthrough',
    restartLabel: 'Restart walkthrough',
    seekLabel: 'Walkthrough progress',
    scenes: [
      {
        id: 'upload',
        chapterLabel: 'Upload & OCR',
        portalLabel: 'Admin Console',
        sidebarRole: 'Enterprise Admin',
        workspaceRole: 'Admin',
        sidebarActive: 'documents',
        actionCaption: 'Upload Leave_Policy_2026.pdf → Gemini OCR + pgvector indexing streams live via SignalR.',
      },
      {
        id: 'rbac',
        chapterLabel: 'Scope RBAC',
        portalLabel: 'Admin Console',
        sidebarRole: 'Enterprise Admin',
        workspaceRole: 'Admin',
        sidebarActive: 'groups',
        actionCaption: 'Transfer List grants People & HR access to Product Team while keeping Finance isolated.',
      },
      {
        id: 'rag',
        chapterLabel: 'Cited RAG',
        portalLabel: 'Knowledge Assistant',
        sidebarRole: 'Knowledge Assistant',
        workspaceRole: 'Employee',
        sidebarActive: 'copilot',
        actionCaption: 'Employee asks naturally → tool chip retrieves passages → clickable citation opens Preview Drawer.',
      },
      {
        id: 'copilot',
        chapterLabel: 'Copilot A2UI',
        portalLabel: 'Knowledge Assistant',
        sidebarRole: 'Knowledge Assistant',
        workspaceRole: 'Employee',
        sidebarActive: 'copilot',
        actionCaption: 'Finance & Travel persona runs calculate_policy_limit and renders the live Expense Simulator.',
      },
      {
        id: 'versions',
        chapterLabel: 'Versions & Audit',
        portalLabel: 'Admin Console',
        sidebarRole: 'Enterprise Admin',
        workspaceRole: 'Admin',
        sidebarActive: 'audit',
        actionCaption: 'Uploading v2 supersedes v1, flags outdated saved answers, and stamps an immutable audit log.',
      },
    ] satisfies readonly WalkthroughScene[],
  },
  pillarsTitle: 'Everything your organization needs to turn documents into answers',
  pillarsSubtitle:
    'Built from the ground up as a secure multi-tenant workspace—combining instant AI retrieval with real enterprise governance.',
  pillars: [
    {
      eyebrow: 'Conversational RAG',
      title: 'Source-cited AI Copilot',
      description:
        'Employees ask naturally across any page via Ctrl+J Copilot or full conversations and verify every claim with clickable chunk previews.',
      linkLabel: 'Explore Copilot',
      route: '/features',
      fragment: 'copilot',
    },
    {
      eyebrow: 'Multimodal Ingestion',
      title: 'OCR for PDFs, Docs & Images',
      description:
        'Extract text and structured tables from scanned PDFs, PNG/JPG/WebP screenshots, DOCX, and TXT files with live SignalR progress.',
      linkLabel: 'See ingestion pipeline',
      route: '/features',
      fragment: 'ingestion',
    },
    {
      eyebrow: 'Access Governance',
      title: 'Department & Group RBAC',
      description:
        'Scope documents to specific departments and manage employees in bulk with searchable transfer lists and instant cache eviction.',
      linkLabel: 'Review access controls',
      route: '/features',
      fragment: 'governance',
    },
    {
      eyebrow: 'Compliance & Scale',
      title: 'Audit Logs, Analytics & Branding',
      description:
        'Monitor answer quality gauges, inspect immutable JSON audit logs, customize workspace colors/logos, and scale across 8 currencies.',
      linkLabel: 'View enterprise controls',
      route: '/features',
      fragment: 'analytics',
    },
  ] satisfies readonly LandingPillar[],
  workflowTitle: 'From scattered files to verified answers in three steps',
  workflowSubtitle:
    'Deploy a clean, role-aware knowledge assistant for HR, Engineering, Legal, and Operations without building custom pipelines.',
  workflowCta: 'Read full workflow',
  workflowSteps: [
    {
      step: '01',
      title: 'Upload & extract automatically',
      description:
        'Drag and drop PDFs, DOCX handbooks, or scanned policy images. Transactional outbox jobs chunk, embed, and index every version reliably.',
    },
    {
      step: '02',
      title: 'Scope by department & user group',
      description:
        'Assign teams to departments so employees only search documents they are authorized to read—enforced at the database query layer.',
    },
    {
      step: '03',
      title: 'Ask, verify citations & act',
      description:
        'Get real-time streamed answers with passage previews, outdated-version alerts, bookmarkable exports, and interactive A2UI action cards.',
    },
  ] satisfies readonly WorkflowStep[],
  securityBanner: {
    badge: 'Security-First Multi-Tenant Architecture',
    title: 'Zero tokens in the browser. Strict tenant isolation at every layer.',
    subtitle:
      'Normora uses Duende BFF with Keycloak OIDC so JWT access and refresh tokens never touch localStorage or browser JavaScript. Every API endpoint enforces BOLA/BFLA authorization guards and tenant-scoped EF Core filters.',
    primaryCta: 'Inspect security workflow',
    secondaryCta: 'Read Privacy Policy',
  },
  ctaTitle: 'Ready to give your team instant, cited answers?',
  ctaSubtitle:
    'Sign in through Keycloak SSO to launch your organization workspace in seconds—start free and upgrade only when your team grows.',
  ctaSecondary: 'Browse FAQ',
} as const;
