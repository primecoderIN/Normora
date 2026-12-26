import { CapabilityMatrixRow, FeatureSection, WorkflowStep } from './public-content.types';

export const HOW_IT_WORKS_PAGE_CONTENT = {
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
} as const;

export const FEATURES_PAGE_CONTENT = {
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
        'Multi-currency Free, Pro, and Enterprise tiers with itemized tax invoices',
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
      employeePortal: 'Instant citation previews & outdated-version alerts',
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
} as const;
