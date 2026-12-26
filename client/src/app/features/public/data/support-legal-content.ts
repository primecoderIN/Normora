import { FaqCategory, LegalDocument } from './public-content.types';

export const FAQ_PAGE_CONTENT = {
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
            'Normora supports 8 currencies (INR, USD, EUR, GBP, CAD, AUD, JPY, SGD) with both Monthly and Annual (Save 20%) billing cycles, plus downloadable tax invoices and optional RBI-compliant Auto-Pay mandates.',
        },
      ],
    },
  ] satisfies readonly FaqCategory[],
} as const;

export const CONTACT_PAGE_CONTENT = {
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
    'Workspace Admins can also reach billing support directly from Settings → Subscription → Need Help? inside their active workspace. Typical response time is under 1 business day.',
} as const;

export const PRIVACY_PAGE_CONTENT: LegalDocument = {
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
};

export const TERMS_PAGE_CONTENT: LegalDocument = {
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
};
