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

export const PUBLIC_CONTENT = {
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
  landing: {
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
  },
  howItWorksPage: {
    metaTitle: 'How It Works — Normora Enterprise Knowledge Base',
    metaDescription:
      'See how Normora ingests company files with multimodal OCR, enforces tenant and department isolation, and streams source-cited AI answers.',
    heroBadge: 'End-to-End Architecture',
    heroTitle: 'How Normora turns internal files into governed, cited answers',
    heroSubtitle:
      'Every step from document upload to streamed AI response is engineered for durability, tenant isolation, and complete auditability.',
    getStarted: 'Sign in & create workspace',
    openWorkspace: 'Open Workspace',
    exploreFeatures: 'Explore all features',
    stepsTitle: 'Four stages from raw document to trusted decision',
    stepsSubtitle: 'No manual tagging marathons or fragile scripts—each stage runs automatically with real-time visibility.',
    steps: [
      {
        step: 'Step 01',
        title: 'Durable upload & multimodal OCR',
        description:
          'Employers upload PDFs, DOCX, TXT, or policy images (PNG, JPEG, WebP). Files pass strict magic-byte validation, persist atomically alongside a transactional outbox message, and extract cleanly via native OpenXML or Gemini multimodal vision.',
        detail: 'Live SignalR status updates transition files from Uploaded → Processing → Ready without refreshing.',
      },
      {
        step: 'Step 02',
        title: 'Semantic chunking & hybrid indexing',
        description:
          'Extracted content is split with 200-character sliding overlap so tables, headings, and clauses stay intact. Normora generates pgvector embeddings alongside PostgreSQL full-text search indexes.',
        detail: 'Uploading a newer version supersedes older chunks automatically and flags older saved answers if a source changes.',
      },
      {
        step: 'Step 03',
        title: 'Scoped hybrid RAG & streaming Copilot',
        description:
          'When an employee asks a question, Normora rewrites follow-up queries, filters candidate chunks strictly by tenant and department access, and streams cited responses token-by-token over Server-Sent Events.',
        detail: 'Every citation opens the exact source excerpt in a slide-over preview drawer—with one-click document locate for admins.',
      },
      {
        step: 'Step 04',
        title: 'Governed A2UI actions & immutable auditing',
        description:
          'Autonomous tools can render interactive expense calculators, HR escalation steppers, or intake forms directly in chat. State-changing actions require explicit confirmation and write to the tenant audit trail.',
        detail: 'Admins track adoption, answer quality gauges, and JSON audit payloads across all workspace actions.',
      },
    ] satisfies readonly WorkflowStep[],
    guaranteesTitle: 'Security & governance guarantees built into every request',
    guaranteesSubtitle:
      'Designed for organizations that cannot compromise on authentication boundaries, tenant isolation, or compliance traceability.',
    guarantees: [
      {
        title: 'Zero-token BFF session security',
        description:
          'Keycloak OIDC tokens stay strictly server-side inside encrypted, HttpOnly, SameSite=Strict BFF cookies with automatic X-CSRF protection on mutations.',
      },
      {
        title: 'Defense-in-depth BOLA & BFLA guards',
        description:
          'Unauthorized object lookups map cleanly to generic 404 responses to prevent resource enumeration, while role restrictions enforce strict 403 boundaries.',
      },
      {
        title: 'Human-in-the-loop tool safety',
        description:
          'AI tools never execute destructive or sensitive mutations silently—server-persisted approvals require explicit user confirmation before committing.',
      },
    ],
    ctaTitle: 'Want to inspect every capability in detail?',
    ctaSubtitle: 'Tour interactive previews of Copilot, ingestion, access controls, analytics, and white-label billing.',
    readFaq: 'Read the FAQ',
  },
  featuresPage: {
    metaTitle: 'Features — Normora AI Knowledge Platform',
    metaDescription:
      'Explore Normora features: source-cited AI Copilot, multimodal OCR ingestion, department RBAC, A2UI action cards, audit logs, and white-label branding.',
    heroBadge: 'Platform Capabilities',
    heroTitle: 'Built for employees who need answers and admins who need control',
    heroSubtitle:
      'Every feature in Normora pairs a fast, low-friction UI with enterprise multi-tenancy, real-time streaming, and transparent citations.',
    getStarted: 'Sign in to get started',
    openWorkspace: 'Open Workspace',
    readFaq: 'Read FAQ',
    howItWorksCta: 'See how it works',
    sections: [
      {
        id: 'copilot',
        badge: 'Cited AI Copilot',
        title: 'Instant answers grounded strictly in your company documents',
        summary:
          'Launch the omnipresent Copilot drawer from any screen with Ctrl+J or switch to the full resizable conversation workspace for deep multi-turn research.',
        highlights: [
          'Token-by-token SSE streaming with live status indicators (thinking, retrieval, tool execution)',
          'Clickable citation pills opening the exact source chunk, section, and page number',
          'Outdated-source alerts whenever an underlying policy receives a newer document version',
          'Bookmark helpful answers and export cleanly to PDF, DOCX, or Markdown',
        ],
        previewKind: 'copilot',
      },
      {
        id: 'ingestion',
        badge: 'Multimodal Ingestion',
        title: 'Extract tables, handbooks, and scanned documents cleanly',
        summary:
          'Stop maintaining duplicate wikis. Upload existing PDFs, Word docs, text files, and PNG/JPEG/WebP captures with full version history tracking.',
        highlights: [
          'Gemini multimodal OCR preserves Markdown headings and tabular data on scanned files',
          'Sub-10ms native OpenXML extraction for .docx files with zero external OCR overhead',
          'Transactional outbox + Hangfire worker retries guarantee zero orphaned uploads',
          'Expandable timeline view tracking every active and superseded document version',
        ],
        previewKind: 'ingestion',
      },
      {
        id: 'governance',
        badge: 'Access Scoping',
        title: 'Department and user-group RBAC without permission drift',
        summary:
          'Keep HR, Finance, Legal, and Engineering knowledge cleanly separated while allowing company-wide handbooks to remain searchable by everyone.',
        highlights: [
          'Bulk-assign employees and departments in seconds using searchable transfer lists',
          'Path-based multi-tenant workspaces (/app/workspaces/:slug) with instant workspace switching',
          'Cluster-wide Redis cache eviction immediately enforces member removals and suspensions',
          'Admin last-seat and self-removal safeguards protect against accidental lockout',
        ],
        previewKind: 'governance',
      },
      {
        id: 'a2ui',
        badge: 'A2UI Action Cards',
        title: 'Interactive workflows rendered directly inside chat',
        summary:
          'Move beyond plain text answers. Normora agents render structured UI cards so employees can simulate limits, fill missing inputs, or track HR escalations on the spot.',
        highlights: [
          'Interactive Expense & Travel Policy Simulator with live tier and night sliders',
          'Live HR Escalation lifecycle stepper with copyable ticket references',
          'Dynamic validated intake forms powered by typed reactive form controls',
          'Server-verified approval cards ensure explicit user confirmation before execution',
        ],
        previewKind: 'a2ui',
      },
      {
        id: 'analytics',
        badge: 'Analytics & Compliance',
        title: 'Executive visibility and tamper-evident audit logs',
        summary:
          'Understand what your team asks most, spot knowledge gaps early, and give security reviewers a complete immutable trail of administrative changes.',
        highlights: [
          'Answer Quality gauge meter, document coverage donut, and 7-day chat activity trend',
          'Filterable, sortable audit logs capturing actor, target, UTC timestamp, and JSON metadata',
          'Rate-limited AI, anonymous, and authenticated endpoints protecting cluster stability',
          'Zero raw exception leakage across user responses and transactional emails (CWE-209)',
        ],
        previewKind: 'analytics',
      },
      {
        id: 'workspace',
        badge: 'Branding & Billing',
        title: 'White-label workspaces with transparent multi-currency plans',
        summary:
          'Tailor Normora to your brand palette and logos in real time, and manage workspace quotas and subscriptions cleanly across 8 global currencies.',
        highlights: [
          'Runtime primary/secondary color pickers with automatic contrast-checked button tokens',
          'Dedicated light-mode logo, dark-mode logo, and workspace favicon uploads',
          'Keyboard-driven Ctrl+K command palette for instant navigation across every screen',
          'Multi-currency Free, Pro, and Enterprise tiers with itemized PDF tax invoices',
        ],
        previewKind: 'workspace',
      },
    ] satisfies readonly FeatureSection[],
    matrixTitle: 'One unified platform across every workspace role',
    matrixSubtitle: 'Compare how employees, workspace admins, and AI Copilot work together on the same governed data.',
    matrixHeaders: {
      capability: 'Capability',
      employeePortal: 'Employee Portal',
      employerConsole: 'Employer Console',
      aiCopilot: 'AI Copilot & MCP',
    },
    matrixRows: [
      {
        capability: 'Knowledge Search & Citations',
        employeePortal: 'Resizable conversations, saved answers, shareable snapshots',
        employerConsole: 'Global workspace search & citation locate in Documents',
        aiCopilot: 'Hybrid pgvector + full-text retrieval with passage scoring',
      },
      {
        capability: 'Document Lifecycle',
        employeePortal: 'Quick in-chat file attachment & automatic summary prompt',
        employerConsole: 'Multi-file upload, versioning timeline, SignalR status updates',
        aiCopilot: 'Outdated-version detection & document metrics tools',
      },
      {
        capability: 'Access & Permissions',
        employeePortal: 'Automatic department-scoped visibility & profile overview',
        employerConsole: 'Departments, User Groups transfer lists, invite management',
        aiCopilot: 'Strict tenant & role-filtered tool discovery and execution',
      },
      {
        capability: 'Security & Governance',
        employeePortal: 'Zero-token BFF cookies & explicit A2UI action approvals',
        employerConsole: 'Immutable JSON audit logs, white-label branding & billing',
        aiCopilot: 'Human-in-the-loop approvals & per-user AI rate limiting',
      },
    ] satisfies readonly CapabilityMatrixRow[],
    ctaTitle: 'See how smoothly Normora fits your team',
    ctaSubtitle: 'Launch a free workspace today and upload your first policy handbook in under a minute.',
  },
  faqPage: {
    metaTitle: 'FAQ — Normora Enterprise AI Knowledge Base',
    metaDescription:
      'Answers to common questions about Normora workspaces, cited RAG answers, multimodal OCR, BFF security, RBAC scoping, and subscription plans.',
    heroBadge: 'Frequently Asked Questions',
    heroTitle: 'Clear answers about how Normora works',
    heroSubtitle:
      'Everything teams and security reviewers ask before adopting Normora—covering AI accuracy, document formats, authentication, and billing.',
    ctaTitle: 'Still have a specific question?',
    ctaSubtitle: 'Reach out to our team for architecture reviews, enterprise onboarding, or privacy inquiries.',
    contactCta: 'Contact Support',
    featuresCta: 'Tour Features',
    categories: [
      {
        id: 'getting-started',
        title: 'Getting Started',
        description: 'Workspace creation, invitations, and switching between organizations.',
        items: [
          {
            question: 'How do I create a workspace for my organization?',
            answer:
              'Sign in with Keycloak SSO and complete the quick onboarding step by entering your organization name and workspace URL slug. You are provisioned as the Workspace Admin on the Free Starter tier immediately.',
          },
          {
            question: 'Can one user belong to multiple Normora workspaces?',
            answer:
              'Yes. Normora supports path-based multi-tenancy (/app/workspaces/:slug). Users can accept invitations to multiple organizations and switch workspaces anytime from the sidebar switcher or Ctrl+K command palette.',
          },
          {
            question: 'How do I invite team members to search our knowledge base?',
            answer:
              'Workspace Admins invite teammates by email from the Employees console. Invitees receive a secure token link and can accept directly once signed in with the matching corporate email address.',
          },
        ],
      },
      {
        id: 'copilot-rag',
        title: 'AI Copilot & Citations',
        description: 'How answers are grounded, streamed, and verified against source files.',
        items: [
          {
            question: 'How does Normora prevent hallucinated policy answers?',
            answer:
              'Normora retrieves relevant chunks from your indexed workspace documents using hybrid vector similarity (pgvector) and PostgreSQL full-text search, then grounds generation strictly in those passages and attaches clickable citations with relevance scores.',
          },
          {
            question: 'What happens if a saved answer cites an older version of a policy?',
            answer:
              'When an admin uploads a new version of a document, Normora tracks active vs. superseded versions and displays an outdated-source warning banner on any historical message or saved bookmark referencing the older version.',
          },
          {
            question: 'Can employees export or share helpful answers?',
            answer:
              'Yes. Employees can bookmark answers into Saved Answers, export them as formatted PDF, DOCX, or Markdown files, or create read-only shareable snapshots of conversations for teammates in the same workspace.',
          },
        ],
      },
      {
        id: 'documents-ocr',
        title: 'Documents & Multimodal OCR',
        description: 'Supported file formats, version history, and background indexing.',
        items: [
          {
            question: 'Which document and image formats are supported?',
            answer:
              'Normora supports PDF, DOCX, TXT, and image captures (PNG, JPEG, WebP). DOCX and TXT files extract natively in memory, while PDFs and images use Gemini multimodal vision OCR to preserve headings and tables accurately.',
          },
          {
            question: 'How reliable is document ingestion during high upload volume?',
            answer:
              'Uploads commit document metadata, version records, and a transactional outbox message in a single database transaction. Dedicated Hangfire background workers process extraction and embeddings asynchronously and stream live status changes back via SignalR.',
          },
        ],
      },
      {
        id: 'security-bff',
        title: 'Multi-Tenant Security & BFF',
        description: 'Authentication architecture, token handling, and tenant data isolation.',
        items: [
          {
            question: 'Are OAuth access tokens ever stored in browser localStorage?',
            answer:
              'No. Normora implements the Backend-For-Frontend (BFF) pattern with Keycloak OIDC. All access and refresh tokens remain strictly server-side inside encrypted, HttpOnly, SameSite=Strict cookies, paired with anti-CSRF headers on state-changing requests.',
          },
          {
            question: 'How is data isolated between different customer workspaces?',
            answer:
              'Every document, chunk, conversation, and audit record is tagged with its owning TenantId and isolated using EF Core global query filters, explicit cross-module tenant contracts, and BOLA/BFLA authorization exceptions.',
          },
        ],
      },
      {
        id: 'roles-departments',
        title: 'Departments, Groups & Roles',
        description: 'Fine-grained document scoping and administrative governance.',
        items: [
          {
            question: 'Can I restrict Finance or HR policies to specific teams?',
            answer:
              'Yes. Create Departments (such as HR, Finance, Engineering) and assign documents either to Everyone or to specific departments. Employees gain access via User Groups configured with searchable transfer lists.',
          },
          {
            question: 'Are administrative changes tracked for compliance audits?',
            answer:
              'Every mutating admin operation—document uploads/deletions, department and group updates, employee removals, branding changes, and subscription updates—is automatically recorded in immutable tenant Audit Logs with actor identity and JSON payload details.',
          },
        ],
      },
      {
        id: 'billing-plans',
        title: 'Plans, Quotas & Billing',
        description: 'Free Starter tier, upgrades, multi-currency support, and invoices.',
        items: [
          {
            question: 'Can we start on a Free plan before upgrading?',
            answer:
              'Yes. Every new workspace starts on the Free Starter tier with no credit card required and no recurring billing obligations. You can upgrade to Pro or Enterprise anytime from Subscription & Billing.',
          },
          {
            question: 'Which currencies and billing cycles are supported?',
            answer:
              'Normora supports 8 currencies (INR, USD, EUR, GBP, CAD, AUD, JPY, SGD) with both Monthly and Annual (Save 20%) billing cycles, plus downloadable PDF tax receipts and optional RBI-compliant Auto-Pay mandates.',
          },
        ],
      },
    ] satisfies readonly FaqCategory[],
  },
  contactPage: {
    metaTitle: 'Contact & Support — Normora',
    metaDescription:
      'Contact Normora for workspace support, enterprise onboarding, security reviews, and privacy or data governance requests.',
    badge: 'Contact & Support',
    title: 'Get in touch with the Normora team',
    intro:
      'Need help configuring Keycloak SSO, scoping enterprise workspaces, reviewing security documentation, or resolving billing questions? Reach the right team directly.',
    supportHeading: 'Workspace & Technical Support',
    supportBody:
      'For onboarding assistance, document ingestion troubleshooting, plan upgrades, or workspace administration help.',
    supportEmail: 'support@normora.io',
    privacyHeading: 'Security & Privacy Inquiries',
    privacyBody:
      'For multi-tenant architecture reviews, BFF security questionnaires, data retention requests, or responsible vulnerability disclosure.',
    privacyEmail: 'security@normora.io',
    enterpriseHeading: 'Enterprise & Custom Quotas',
    enterpriseBody:
      'Planning a large-scale rollout, custom document quotas, white-label deployment, or dedicated MCP integrations?',
    enterpriseEmail: 'sales@normora.io',
    responseNote:
      'Workspace Admins can also submit billing requests directly from Settings → Subscription → Need Help? inside their active workspace. Typical response time is under 1 business day.',
  },
  privacyPage: {
    title: 'Privacy Policy',
    metaTitle: 'Privacy Policy — Normora',
    metaDescription:
      'Learn how Normora collects, isolates, processes, and protects workspace accounts, uploaded documents, conversations, and audit logs.',
    updated: 'Last updated: December 2026',
    intro:
      'Normora is built for organizations that treat internal knowledge as confidential. This Privacy Policy explains what information is processed when you use Normora, how multi-tenant isolation works, and the controls available to Workspace Administrators.',
    sections: [
      {
        heading: '1. Information We Process',
        body: 'When you authenticate via your identity provider (Keycloak OIDC), Normora receives your external user subject identifier, display name, and corporate email address to provision workspace memberships. Within a workspace, we store uploaded documents, extracted text chunks, vector embeddings, conversation histories, saved bookmarks, white-label branding assets, and administrative audit logs.',
      },
      {
        heading: '2. Zero-Token Browser Architecture (BFF)',
        body: 'Normora operates a Backend-For-Frontend (BFF) authentication architecture. OAuth access tokens and refresh tokens are never stored in browser localStorage, sessionStorage, or client-side JavaScript memory. Sessions are maintained exclusively through encrypted, HttpOnly, SameSite=Strict cookies with CSRF protection.',
      },
      {
        heading: '3. Strict Multi-Tenant Data Isolation',
        body: 'All domain records—including documents, document chunks, conversations, saved answers, departments, and user groups—are partitioned by TenantId and enforced via database query filters and authorization guards. Documents uploaded to one workspace are never retrieved, ranked, or cited in answers for another workspace.',
      },
      {
        heading: '4. Document Extraction & AI Processing',
        body: 'Uploaded files are stored in isolated object storage and processed asynchronously to extract text, compute vector embeddings, and answer authorized user queries. Scanned PDFs and image uploads use configured multimodal OCR adapters solely to extract verbatim text and structural tables for your workspace index.',
      },
      {
        heading: '5. Audit Logs & Operational Telemetry',
        body: 'Administrative actions are recorded in tenant-scoped Audit Logs containing the acting user, target entity type, timestamp, and action metadata. Technical diagnostic logs and stack traces are retained strictly for operational reliability and are never leaked in end-user error responses or transactional emails.',
      },
      {
        heading: '6. Payment & Billing Data',
        body: 'Paid subscriptions are processed via our PCI-DSS Level 1 compliant payment gateway (PayU). Normora does not store raw credit card numbers, CVVs, or banking credentials—we retain only workspace plan tier, billing currency, invoicing details you provide, and tokenized mandate references when Auto-Pay is enabled.',
      },
      {
        heading: '7. Retention & Deletion Controls',
        body: 'Workspace Administrators can delete uploaded documents, revoke employee access, and manage workspace data directly from the Employer Console. Deleted documents are removed from active search immediately and purged from underlying object storage by scheduled background cleanup jobs.',
      },
      {
        heading: '8. Privacy Requests & Contact',
        body: 'To exercise data access, correction, export, or deletion rights—or to request our architecture and security documentation—contact our privacy and security team at security@normora.io.',
      },
    ],
  } satisfies LegalDocument,
  termsPage: {
    title: 'Terms of Service',
    metaTitle: 'Terms of Service — Normora',
    metaDescription:
      'Review the Terms of Service governing access to Normora workspaces, acceptable use, intellectual property, and subscription billing.',
    updated: 'Last updated: December 2026',
    intro:
      'These Terms of Service govern your access to and use of the Normora platform, including public documentation, workspace consoles, AI Copilot services, and document processing pipelines. By accessing or creating a workspace, you agree to these terms on behalf of yourself or your organization.',
    sections: [
      {
        heading: '1. Accounts & Workspace Administration',
        body: 'Access to Normora workspaces requires authentication through an approved identity provider. Workspace Administrators are responsible for managing employee invitations, department permissions, user groups, and role assignments within their organization.',
      },
      {
        heading: '2. Customer Content & Ownership',
        body: 'Your organization retains full ownership of all documents, branding assets, prompts, and exported answers uploaded to or generated within your workspace. You grant Normora a limited license solely to store, extract, index, and retrieve your content as necessary to provide the service to your authorized users.',
      },
      {
        heading: '3. Acceptable Use & Security Boundaries',
        body: 'You agree not to upload unlawful or malicious payloads, attempt to bypass multi-tenant boundaries, probe authorization controls, abuse AI rate limits, or redistribute proprietary Normora source code outside the license terms accompanying the repository.',
      },
      {
        heading: '4. AI Output & Source Verification',
        body: 'Normora provides source citations and passage previews so users can verify generated answers against authoritative company records. AI-generated summaries are informational aids and should be reviewed against original policies for legal, medical, financial, or binding HR decisions.',
      },
      {
        heading: '5. Subscriptions, Quotas & Auto-Renewal',
        body: 'Workspaces start on the Free Starter tier with documented limits on documents, seats, and storage. Upgrades to Pro or Enterprise tiers are billed in your selected workspace currency on a Monthly or Annual schedule. Where enabled, automatic renewals may be paused or cancelled anytime before the next billing period ends.',
      },
      {
        heading: '6. Downgrades & Cancellation',
        body: 'Paid subscriptions scheduled for cancellation retain active benefits until the end of the current billing period before reverting to the Free Starter tier. Free tier workspaces carry no recurring billing obligations.',
      },
      {
        heading: '7. Service Availability & Updates',
        body: 'We continuously improve platform performance, security protections, and UI components. Scheduled maintenance or upstream AI/infrastructure interruptions may occasionally affect processing latency, while durable outbox queues protect committed uploads.',
      },
      {
        heading: '8. Questions & Legal Notices',
        body: 'Questions regarding these Terms of Service, enterprise licensing, or account disputes may be directed to support@normora.io.',
      },
    ],
  } satisfies LegalDocument,
} as const;
