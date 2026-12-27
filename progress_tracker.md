# Implementation Progress Tracker

This document tracks all features, infrastructure, and tasks that have been successfully implemented so far in the Normora project.

## ✅ Completed Infrastructure & DevOps
- [x] **Proprietary & Source-Available IP Licensing**: Established enforceable proprietary software licensing (`LICENSE` and `README.md`) forbidding unauthorized commercial use, duplicate cloning, SaaS hosting, and white-labeling, while keeping the repository public for educational and portfolio evaluation.
- [x] Initial scaffold of ASP.NET Core 10 modular monolith server
- [x] Initial scaffold of Angular client application
- [x] Dockerization of the API Server (Multi-stage build)
- [x] Dockerization of the Angular Client (Multi-stage build with Nginx)
- [x] Environment variable configuration mechanism (`.env` file auto-generation)
- [x] Docker Compose setup including:
  - PostgreSQL database
  - Keycloak Identity and Access Management
  - MinIO Object Storage
  - .NET API container
  - Angular Client container
- [x] Creation of `start.ps1` and `stop.ps1` automation scripts for local environment spin-up

## ✅ Completed Gemini Multimodal OCR & Document Extraction Architecture
- [x] **Retired Apache Tika**: Completely replaced Apache Tika and Tesseract with `GeminiDocumentTextExtractor` in `Normora.Infrastructure/Providers/DocumentExtraction/`, removing the ~1GB RAM `normora_tika` container from `docker-compose.yml`.
- [x] **Gemini Multimodal Vision OCR**: Integrated Google Gemini multimodal generation API (`gemini-2.0-flash`) via Base64 `inlineData` for `.pdf`, `.png`, `.jpg`, `.jpeg`, and `.webp` documents. Verbatim text extraction, preserved Markdown headings (`#`, `##`, `-`), and clean Markdown table formatting (`| Col | ... |`).
- [x] **Zero-Token In-Memory Native Extraction**: Extracted OpenXML documents (`.docx`) in ~5ms via standard .NET BCL `ZipArchive` and `XDocument` without API calls or external NuGet packages; streamed `.txt` via UTF-8 `StreamReader`.
- [x] **Expanded Document & Image Uploads**: Updated `UploadDocumentCommandValidator` to support `.png`, `.jpg`, `.jpeg`, `.webp` alongside `.pdf`, `.docx`, `.txt` with strict magic byte inspection (PNG, JPEG, WebP RIFF headers). Updated Angular client file upload modal.
- [x] **Architecture Tests & Options Updated**: Updated `ModularMonolithArchitectureTests` to verify `GeminiDocumentTextExtractor` ownership. Added `ExtractionModel` to `GeminiOptions` and removed legacy `TikaOptions`.

## ✅ Completed Modular Architecture, Worker Decoupling & Provider Pattern Hardening
- [x] **Transactional Outbox for Document Ingestion**: Introduced `DocumentProcessingOutboxMessage` entity, EF Core migration, `IDocumentProcessingWakeup`, and Hangfire outbox dispatcher with minutely recovery to eliminate data loss and orphaned storage files on post-commit failures.
- [x] **Independent Worker Host Decoupling**: Created `Normora.Infrastructure` class library to house shared host composition and adapters. Removed `Normora.Worker`'s direct dependency on `Normora.Api`.
- [x] **External Provider Pattern Adoption**: Migrated third-party SDK adapters (Google Gemini AI, MinIO object storage, Apache Tika text extraction) out of business modules into `Normora.Infrastructure/Providers/`. Stripped vendor SDK packages from `Documents.csproj` and `Tenants.csproj`.
- [x] **Dedicated Provider DI Composition**: Created `ProviderServiceExtensions.cs` to cleanly register external storage, AI, and extraction providers, keeping `DatabaseServiceExtensions.cs` strictly focused on PostgreSQL, EF Core, and Hangfire.
- [x] **Architecture Boundary Fitness Tests**: Added xUnit architecture tests in `ModularMonolithArchitectureTests.cs` verifying that business modules do not reference each other, worker does not reference the API host, business modules contain no vendor provider adapters, and all external providers are owned by `Normora.Infrastructure`.

## ✅ Completed Enterprise Architecture Hardening & Security Audit Remediation
- [x] **Scalar OpenAPI Endpoint Alignment & Port Parity**: Aligned `launchSettings.json` to port `5000` (`http://localhost:5000`) to match `docker-compose.yml`, Keycloak redirect URIs, and Angular proxy configuration; added automatic HTTP 302 redirect from `/scalar` to `/scalar/v1` in `Normora.Api/Program.cs`.
- [x] **Middleware Pipeline & Identity Resolution**: Corrected pipeline execution order in `Normora.Api/Program.cs` so `UseRateLimiter()` executes strictly after `UseAuthentication()` and `UseBff()`, enabling user claim (`sub`) rate-limiting partitioning and preventing global DoS.
- [x] **Broken Function Level Authorization (BFLA) Defense**: Enforced direct tier upgrade guards in `UpdateTenantPlanTierCommandHandler.cs` to prevent unauthorized self-escalation to `Pro`/`Enterprise` tiers without payment gateway checkout.
- [x] **Open Redirect Defense**: Implemented URI scheme, host domain matching, and relative path verification in `CreateCustomerPortalSessionCommandHandler.cs`.
- [x] **Outbound Credential Hygiene**: Migrated all Google Gemini embedding and LLM generation calls (`GeminiEmbeddingService`, `GeminiTextGenerationService`, `GeminiQueryRewriterService`, `GeminiSuggestionsService`) from URL query strings to `x-goog-api-key` headers to stop secret leakage in OpenTelemetry traces and HTTP access logs.
- [x] **Branding Asset Security & Anti-XSS**: Enforced strict extension allowlisting, 5MB size caps, and binary magic byte verification in `UpdateTenantBrandingCommandHandler.cs` to prevent Stored XSS and malicious file execution.
- [x] **Payment Gateway Verification & Replay Protection**: Added `PaymentTransactionId` idempotency checks and catalog price verification in `PayUPaymentService.cs`.
- [x] **Real-Time Tenant Access Invalidation**: Injected `ICacheService` to evict `tenant_access:{tenantId}:{userId}` upon employee removal, invitation acceptance, and user assignments update; added `TenantStatus.Active` validation in `TenantResolutionService.cs`.
- [x] **Full CQRS Operation Standardization**: Migrated `AskConversationCommand` and `AskConversationStreamCommand` into standard operation folders with separated Command, Handler, and DTO files adhering to AGENTS.md guidelines.
- [x] **High-Throughput SSE Optimization**: Replaced per-chunk `JsonSerializerOptions` instantiation with static cached instance in `ConversationsController.cs`.
- [x] **Semantic Document Chunking Continuity**: Added 200-character sliding overlap in `DocumentChunker.cs` to preserve semantic context across chunk boundaries for pgvector similarity search.
- [x] **Lifecycle-Aware Auto-Titling**: Connected background auto-titling tasks to `IHostApplicationLifetime.ApplicationStopping` for graceful cancellation.
- [x] **Container Hardening**: Switched Dockerfile runtime execution to non-root `USER app` and separated multi-stage publish targets.
- [x] **Zero Magic Strings**: Centralized all error messages and validation codes into `Normora.Shared.Constants.ApiMessages`.

## ✅ Completed OWASP API Security, BOLA/BFLA & Multi-Tenant Isolation Audit
- [x] **Multi-Tenant Entity Boundary Enforcement (BOLA)**:
  - Stamped explicit `TenantId = conversation.TenantId;` in `ShareConversationCommandHandler.cs`, resolving an issue where `GetSharedConversationQueryHandler.cs` rejected un-stamped share tokens with 404 BOLA errors.
  - Stamped explicit `TenantId = message.TenantId;` in `SubmitFeedbackCommandHandler.cs` so EF Core multitenant query filters locate records on feedback updates.
  - Stamped explicit `DocumentId` and `TenantId` on `DocumentDepartment` join records in `UploadDocumentCommandHandler.cs`.
- [x] **Instant Workspace Suspension Lockout**: Added cluster-wide distributed cache eviction for all tenant users (`tenant_access:{tenantId}:{userId}`) in `SuspendTenantCommandHandler.cs` so suspended workspaces immediately reject requests.
- [x] **OWASP API4 Resource Exhaustion Protections & Rate Limiting**:
  - Added `[EnableRateLimiting("ai")]` to `McpController.cs` to prevent denial-of-service on JSON-RPC tool calling and raw resource extraction.
  - Added `[EnableRateLimiting("ai")]` to `SuggestionsController.cs` to cap generative question suggestions.
  - Added `[EnableRateLimiting("anon")]` to `HandlePaymentCallback` in `SubscriptionController.cs` to prevent unauthenticated CPU exhaustion on SHA-512 cryptographic checks.
  - Clamped pagination limits in `GetTenantUsersQueryHandler.cs` (`Math.Max(1, page)`, `Math.Clamp(pageSize, 1, 100)`), neutralizing unbounded database allocations and division-by-zero risks.
- [x] **BFLA Active Member Seat Drain Protection**:
  - Added duplicate membership check in `InviteEmployeeCommandHandler.cs` to verify the recipient email is not already an active workspace member (`RemovedAt == null`), preventing administrators from exhausting plan employee seats with redundant invites.
  - Added `UserAlreadyMember` constant to `Normora.Shared.Constants.ApiMessages` and client `api-messages.ts`.
- [x] **Input Validation Defense-in-Depth (FluentValidation)**:
  - Created `CreateTenantCommandValidator.cs` enforcing organization display name length (1-100) and regex-safe workspace slug (`^[a-z0-9]+(-[a-z0-9]+)*$`, 3-50 chars) to prevent path traversal and routing corruption.
  - Created `InviteEmployeeCommandValidator.cs` enforcing valid RFC corporate email formats and 255 character limits.
  - Created `AskConversationCommandValidator.cs` enforcing question constraints (1-4000 chars) and candidate bounds (1-20).
  - Added stream-level input bounds checking in `AskConversationStreamCommandHandler.cs`.
- [x] **Authentication & Client UX Normalization**:
  - In `RequireTenantAttribute.cs`, normalized unauthorized tenant requests from authenticated users to `403 Forbidden` (`ApiMessages.TenantContextMissing`) rather than `401 Unauthorized`, preventing the frontend HTTP interceptor from destroying the user's active Keycloak session.
- [x] **Safe Production Exception Masking**:
  - Cached all declared `ApiMessages` constant literals in `GlobalExceptionHandler.cs` (`SafeDomainMessages`). Legitimate business rule rejections reach users in production, while arbitrary framework/infrastructure exceptions remain strictly masked as `ApiMessages.BadRequest`.
- [x] **CWE-209 Transactional Email Error Sanitization**:
  - Eliminated raw exception exposure (`exception.Message`, upstream HTTP status codes like 429/500, and monospace error boxes) from background worker failure notifications in `DocumentProcessingJob.cs` and `DocumentEmailTemplates.DocumentProcessingFailedEmail`.
  - Centralized safe failure guidance in `Normora.Shared.Constants.ApiMessages.DocumentProcessingFailed` and mirrored in client `api-messages.ts`.
  - Added unit and architecture fitness tests in `ModularMonolithArchitectureTests.cs` asserting that transactional email templates and background failure notification signatures never accept or render technical error traces.

## ✅ Completed Tenant Management & Data Isolation
- [x] Create TenantsModule (Tenant, TenantMembership, User)
- [x] Create TenantsDbContext (isolated from main db)
- [x] Setup Tenant Resolution Middleware (via header)
- [x] Implement ITenantContext & RequireTenantAttribute for authorization
- [x] Configure Global Query Filters in AppDbContext for tenant isolation

## ✅ Completed Codebase Inline Documentation & Architecture Elevation
- [x] **Full Codebase Comprehensive Inline Documentation**:
  - Implemented detailed multi-line inline comments explaining business logic, domain invariants, edge cases, multi-tenant isolation, and architectural flows across all server and client files.
  - Replaced short two-liner summaries with comprehensive four-to-six line contextual guides matching enterprise codebase standards.
- [x] **Backend (.NET 10 Modular Monolith) Comprehensive Coverage**:
  - **Decentralized Controllers**: `TenantsController`, `DepartmentsController`, `UserGroupsController`, `SubscriptionController`, `UsersController`, `DocumentsController`, `McpController`, `ConversationsController`.
  - **Module Composition Roots**: `TenantsModuleExtensions.cs`, `DocumentsModuleExtensions.cs`, `ConversationsModuleExtensions.cs`.
  - **Persistence Configurations**: All parameterless `IEntityTypeConfiguration<T>` classes documented for table partitioning, cascading, partial unique indexes, PostgreSQL GIN full-text, and pgvector HNSW vector cosine distance indexes.
  - **CQRS Handlers, Commands, Queries & DTOs**: Detailed security comments covering BOLA/BFLA exception mappings, last-admin protection, quota verification, MediatR pipeline behaviors (`AuditBehavior`, `ValidationBehavior`), and cross-module contracts.
  - **Background Jobs & Domain Services**: Document ingestion, text extraction (Tika), semantic chunking, embedding generation (Gemini), MinIO object storage, PDF/DOCX/Markdown answer exporters, and SignalR notification hubs.
- [x] **Frontend (Angular 22 + Tailwind CSS v4) Comprehensive Coverage**:
  - **Security & Interceptors**: Detailed multi-line documentation for `csrfInterceptor` (Duende BFF anti-CSRF token rules), `apiInterceptor` (handling 401, 402, 403 BFLA, 404 BOLA, 429 status workflows), and `tenantInterceptor` (ambient `X-Tenant-Id` header resolution).
  - **Guards & Routing**: `authGuard`, `workspaceGuard`, `roleGuard`, `rootGuard`, and `app.routes.ts`.
  - **Core Domain Services**: Signal-based state management, optimistic UI updates, SSE streaming, real-time SignalR notifications, and DOMPurify markdown sanitization.
  - **Feature Components**: Chat input bar (keyboard shortcuts, dynamic textarea auto-resize), chat message bubble (outdated citation warnings, copy action), conversation sidebar (virtual scrolling, relative timestamps), and document upload modal.
  - **Design System**: Powered by `@primecoderin/fast-ui-angular`, `lucide` SVG icons, Fast UI pure-SVG charts, and Tailwind CSS v4.
- [x] **Compilation & Integrity Verification**:
  - Verified 100% green compilation with 0 errors across `server/Normora.slnx` (`dotnet build`).
  - Verified 100% clean production build with 0 errors across `client` (`npm run build`).

## ✅ Completed Frontend God-File Elimination, DRY & SRP Refactoring
- [x] **Decomposition of Subscription God Component**:
  - Sliced `subscription.component.html` (1,291 lines) and `subscription.component.ts` (787 lines) into dedicated, single-responsibility subcomponents:
    - `SubscriptionOverviewComponent`: Resource utilization gauges, active plan card, tier comparisons, billing cycle toggle, currency selector.
    - `SubscriptionInvoicesComponent`: Unified billing transaction history and downloadable PDF tax invoice cards.
    - `SubscriptionPaymentMethodsComponent`: Card payment methods, primary method badge, and secure vault entry.
    - `SubscriptionSettingsComponent`: Company legal name, tax identification (GSTIN/VAT), billing email, and address form.
    - `SubscriptionModalsComponent`: Resource quota breakdown, downgrade confirmation, cancellation flow, and enterprise support concierge request dialogs.
    - `subscription-currency.helper.ts` & `subscription-plans.helper.ts`: Pure helper functions for currency tables, browser timezone detection, and tier matrix factories.
  - Reduced main `SubscriptionComponent` into a lean coordinator orchestrating routing tabs and signal-based inputs/outputs.
- [x] **Centralized Server-Sent Events (SSE) Stream Engine (`ConversationStreamService`)**:
  - Extracted shared SSE streaming logic (`ConversationStreamService`) to eliminate ~300 lines of duplicate fetch and buffer decoding code between `CopilotService` and `Conversations`.
  - Provides uniform event handling for `status`, `citations`, `tool_started`, `tool_completed`, `token`/`text`, `action_card`, and `done`/`finished` events with centralized rate-limit (429) and permission (403) handling.
- [x] **Omnipresent Copilot Modularization**:
  - Decomposed `CopilotSidebarComponent` (768 lines with inline template) by extracting:
    - `CopilotHistoryComponent`: Past conversation threads drawer, search filter, new thread creation, and thread deletion.
    - `CopilotInputComponent`: Chat input composer with auto-resize textarea, send triggers, and keyboard shortcuts.
    - `CopilotContextService`: Extracted AG-UI route perception, active persona management, and contextual prompt suggestions out of `CopilotService`.
- [x] **Single-Source Chat Message Bubble (`ChatMessageBubbleComponent`)**:
  - Promoted `ChatMessageBubbleComponent` to `@shared/components/chat-message-bubble/` to serve as the unified renderer for user and assistant messages, autonomous agent tool chips, source citation pills, A2UI action cards, feedback rating, and markdown rendering across both full-page conversations and the Copilot drawer.
- [x] **Zero Magic Strings Alignment**:
  - Integrated all subscription downgrade, invoice preparation/download, and support request feedback messages into `ApiMessages` constants in `client/src/app/core/constants/api-messages.ts`.
- [x] **100% Clean Angular Build**:
  - Verified production bundle compilation with `npm run build` (`dist/client` generated with zero errors).

## ✅ Completed Refactoring & Code Organization
- [x] Flattened backend directory structure (removed redundant `src` folder from `server`)
- [x] Updated Solution file (`Normora.slnx`) and Dockerfiles to reflect the flattened structure
- [x] Decentralized all controllers from `Normora.Api/Controllers` into module-owned `API/` directories (`Modules/Tenants/API/`, `Modules/Documents/API/`, `Modules/Conversations/API/`)
- [x] Extracted all entity mappings into dedicated `IEntityTypeConfiguration<T>` classes under `Persistence/Configurations/` across `Tenants`, `Documents`, and `Conversations` modules, keeping `DbContext`s lean
- [x] Reorganized all CQRS commands and queries into dedicated operation folders (`Commands/{OperationName}/` and `Queries/{OperationName}/`) with separated request, handler, and validator files
- [x] Eliminated legacy placeholder ghost module artifacts (`Modules/Auth`, `Modules/Users`), maintaining identity at the host BFF and consolidating users within `Modules/Tenants`
- [x] Standardized coding and architectural rules in `AGENTS.md` and module onboarding documentation

## ✅ Completed Documentation
- [x] Created `docs/overview.md` for high-level project summary
- [x] Created `docs/architecture.md` detailing the modular monolith and tech stack
- [x] Created `docs/getting_started.md` for new developer onboarding
- [x] Updated root `README.md` with badges, impressive architectural summary, and quick links to documentation
- [x] Synced documentation to reflect the latest UI changes, new access endpoints, and White-Label Branding capabilities

## ✅ Completed Frontend Features (Angular + PrimeNG)
- [x] Bootstrapped Angular 17+ with TailwindCSS and PrimeNG UI library
- [x] Integrated `angular-auth-oidc-client` for Keycloak JWT Authentication
- [x] Implemented Auth callback routing and protected Route Guards
- [x] Designed responsive Login UI
- [x] Designed Employer Dashboard UI with dynamic sidebars and layout routing
- [x] Implemented Document Management UI with `<p-fileupload>` and PrimeNG tables
- [x] Used new Angular `@for` control flow and dynamic class bindings for file types

## ✅ Completed Backend Features & Integration
- [x] Set up Entity Framework Core migrations with PostgreSQL and created the `Documents` table
- [x] Integrated `MinioClient` for direct S3-compatible object storage uploads
- [x] Implemented CQRS pipeline (MediatR) for `UploadDocumentCommand` and `GetEmployerDocumentsQuery`
- [x] Configured backend JWT token validation (mapped nested `realm_access.roles` into ASP.NET Core `ClaimTypes.Role`)
- [x] Secured API endpoints with `[Authorize(Roles = "employer")]`
- [x] Successfully routed client Docker requests to Keycloak and MinIO through internal container DNS (`keycloak:8080`, `minio:9000`)
- [x] Finalized end-to-end document upload, storage, database tracking, and UI retrieval flow
- [x] Implemented robust invitation token generation and 48-hour expiration logic (`AcceptInvitationCommandHandler`)
- [x] Added Just-In-Time (JIT) provisioning to sync user profiles (Name/Email) from Keycloak to PostgreSQL on every login (`GetCurrentUserQueryHandler`)
- [x] Added explicit document processing states (`Uploaded`, `Processing`, `Ready`, `Failed`) with a data-preserving EF migration
- [x] Exposed document states as readable JSON values and displayed them in the employer document list
- [x] Added PostgreSQL-backed Hangfire worker and tenant-scoped `DocumentProcessingJob` boundary
- [x] Added Apache Tika extraction with persisted text and `Ready`/`Failed` transitions
- [x] Added normalized, tenant-owned document chunks with idempotent retry behavior
- [x] Added tenant-validated SignalR document status events for upload and processing transitions
- [x] Added optional Gemini chunk embeddings with PostgreSQL pgvector storage
- [x] Added tenant-safe pgvector similarity retrieval with source chunk metadata
- [x] Added grounded Ask Normora endpoint with tenant-safe sources and no-answer behavior
- [x] Added basic employee Ask Normora chatbot screen for endpoint testing

## ✅ Completed Department & User Group-Based Answers System
- [x] Added `Department`, `UserGroup`, and junction entities to Tenants and Documents modules.
- [x] Implemented dynamic **Effective Department** resolution during JWT token generation.
- [x] Built Employer Settings UI for `Departments` and `User Groups` with full CRUD and assignment logic.
- [x] Enhanced Document Upload modal to support multi-select department assignments.
- [x] Updated Employer Document List to render department scope badges.
- [x] Secured Hybrid Search pipeline (AskNormora) to exclusively query chunks from **Company Wide** documents or documents mapped to the user's **Effective Departments**.

## ✅ Recently Completed Enhancements
- [x] **Social Login Integrations (Google & GitHub)**: Configured Keycloak Identity Providers and built `kc_idp_hint` auto-redirect logic in the Angular Login UI for both platforms.
- [x] **pgAdmin Integration**: Added pgAdmin 4 to the Docker Compose stack for easy database management, complete with automated `.env` setup.
- [x] **Authentication UX**: Upgraded PrimeNG imports to the modern standalone syntax (v18+). Added logout capability directly to the Onboarding component.
- [x] **Invitation Flow Resiliency**: Intercepted the OAuth callback to gracefully handle pending invitations (`localStorage.getItem('pending_invitation')`), overriding standard routing if the user is accepting an invite. Implemented granular UI error handling for expired links.
- [x] **Pending Invitations Banner**: Added a dynamic banner to the Employer and Employee layouts that surfaces pending invitations for users who bypass the onboarding screen (i.e. those with existing tenant memberships).
- [x] **Personal Workspace Uploads**: Modified the Document Upload modal to conditionally hide the "Departments" assignment dropdown when the active workspace is a Personal Workspace, reflecting the lack of departmental structure in that context.
- [x] **Secrets Management**: Removed `realm-export-live.json` from git tracking to prevent leaking production secrets.

## ✅ Bug Fixes & UI Stabilization
- [x] **Dark/Light Mode Contrast**: Configured PrimeNG to respond to the `.app-dark` selector. Injected Tailwind `dark:` variants across all HTML and inline templates. Fixed invalid dynamic class bindings in Angular components (`[class.x]`) that broke text visibility, and correctly structured pseudo-classes (`dark:hover:`) to prevent light-mode hover colors from overriding dark mode states.
- [x] **Dashboard Summary Translation Error**: Refactored the `GetDashboardSummary` EF Core query to fetch filenames into memory, bypassing backend SQL translation limits (`Substring`/`LastIndexOf`) that caused 500 Server Errors.
- [x] **PrimeNG Rendering Bug**: Reverted `DocumentListComponent`, `DepartmentListComponent`, and `UserGroupListComponent` from `<p-table>` to native HTML `<table>` elements with Angular's `@for` block to resolve persistent `PrimeTemplate` module import and view rendering errors in Angular 18 standalone components.
- [x] **Missing Animations**: Added `@angular/animations` and configured `provideAnimationsAsync()` in `app.config.ts` to satisfy PrimeNG dependencies.
- [x] **Document Upload Interception**: Bypassed PrimeNG's `p-fileupload` inability to use Angular HttpInterceptors by explicitly setting `withCredentials: true` and the `X-Tenant-Id` header on the `onBeforeSend` event, fixing 401 Unauthorized errors during uploads.
- [x] **SignalR Live Updates**: Added `withCredentials: true` to both `DocumentRealtimeService` and `NotificationRealtimeService` Hub connections, allowing the browser to attach the Duende BFF authentication cookie to SignalR negotiation requests, restoring live UI updates.

## ✅ Security Hardening
- [x] **BOLA Fix (SuspendTenant)**: Injected `ITenantContext` into `TenantsController` and validated the `{id}` route parameter against `tenantContext.TenantId` to prevent cross-tenant object manipulation.
- [x] **BFLA Defense**: `TenantResolutionMiddleware` validates tenant membership against the database on every request. The `[RequireTenant]` attribute enforces role-based access at the controller/action level.
- [x] **OWASP ZAP Remediations**: Configured Nginx to correctly emit strict security headers (`Permissions-Policy`, `X-Content-Type-Options`, `Content-Security-Policy`, etc.) across all cached static asset routes (`.js`, `.css`, `.html`), fixing a bug where `Cache-Control` overrides were silently stripping security policies.

## ✅ White-Label Branding & Workspace Routing
- [x] Created `TenantBranding` domain entity (separate table, 1-to-1 with `Tenant`) with `PrimaryColor`, `SecondaryColor`, `LogoUrl`, `FaviconUrl`
- [x] Added `Branding` navigation property to `Tenant.cs`
- [x] Registered `TenantBranding` in `TenantsDbContext` with 1-to-1 EF Core configuration
- [x] Created `GetTenantBrandingQuery` + handler (fetches by slug, anonymous)
- [x] Added `[AllowAnonymous] GET /api/tenants/branding/{slug}` endpoint to `TenantsController`
- [x] Generated EF Core migration `AddTenantBranding`
- [x] Created Angular `TenantBrandingService` — applies branding dynamically using CSS variables
- [x] Updated `app.ts` and `app.routes.ts`: Migrated away from Subdomain Routing to **Path-based Workspace Routing** (`/app/workspaces/:slug`). Users are seamlessly redirected to their workspace URL after login, and the correct branding is applied based on the URL path.

## ✅ Completed Conversational RAG Architecture
- [x] Phase 5: Created Conversations API (POST /api/conversations/{id}/messages) for handling RAG messaging.
- [x] Phase 6: Built Angular Conversational UI with Tailwind, smart/dumb components, and Signals state management.
- [x] Phase 7: Integrated OpenTelemetry metrics and tracing for the RAG pipeline (tokens, latency, dependencies).
- [x] Phase 8: Finalized architecture documentation and added inline codebase documentation.

## ✅ Completed Saved Answers
- [x] `SavedAnswer` domain entity (`TenantId`, `UserId`, `MessageId`, `ConversationId`)
- [x] Registered `SavedAnswer` in `ConversationsDbContext` with tenant global query filter and unique index `(UserId, MessageId)`
- [x] `AddSavedAnswers` EF Core migration generated and applied in the original development workflow; deployments now use the one-off migration runner.
- [x] `SaveAnswerCommand` — idempotent save of any assistant message
- [x] `UnsaveAnswerCommand` — idempotent removal by MessageId
- [x] `GetSavedAnswersQuery` — paginated list with message content + citations joined
- [x] `SavedAnswerDto` + `CitationDto` records
- [x] `SavedAnswersController` — `GET /api/saved-answers`, `POST /api/saved-answers`, `DELETE /api/saved-answers/{messageId}`
- [x] Angular `SavedAnswerService` — thin HttpClient wrapper
- [x] Bookmark (save/unsave) button added to every assistant message bubble in `ConversationChatComponent` with optimistic toggle
- [x] Full `SavedAnswers` Angular page — loading skeleton, empty state, answer cards with markdown + citations, optimistic unsave, load-more pagination

## ✅ Codebase Quality Audit & Standardization
- [x] Conducted comprehensive static and architectural audit against enterprise industry best practices.
- [x] Integrated Scalar UI for interactive OpenAPI documentation, documenting 8 core controllers with XML comments and `[ProducesResponseType]`.
- [x] Standardized all endpoint responses to use a unified `ApiResponse<T>` envelope.
- [x] Patched `GlobalExceptionHandler` to enforce the `ApiResponse<T>` schema on all generic HTTP errors and validation failures.
- [x] Eliminated "magic strings" in the backend by extracting authorization scopes and global error responses into `TenantRoles` and `ApiMessages` constants.
- [x] Eliminated "magic strings" in the Angular frontend by extracting role strings into a `tenant-roles.ts` constants file.
- [x] Resolved static analyzer and compiler warnings (e.g. `CA2024` and `CS8603`) for a zero-warning build output.

## ✅ Completed Export Answers (Phase 17)
- [x] `IAnswerExporter` abstraction — defines `ExportResult`, `AnswerExportData`, `CitationExportData` records and the `IAnswerExporter` contract
- [x] `MarkdownAnswerExporter` — pure string-building `.md` exporter; no external dependencies
- [x] `PdfAnswerExporter` — QuestPDF-based PDF exporter with branded header, metadata, question/answer blocks, citations table, and page footer; QuestPDF 2025.5.0 added to Conversations module
- [x] `DocxAnswerExporter` — Open XML SDK-based `.docx` exporter with proper heading styles, indented quote block, citations table, and footer; DocumentFormat.OpenXml 3.3.0 added
- [x] `ExportSavedAnswerQuery` — MediatR query that resolves the preceding user question from the conversation, builds `AnswerExportData`, and delegates to the correct exporter
- [x] `GET /api/saved-answers/{id}/export?format=Markdown|Pdf|Docx` endpoint added to `SavedAnswersController`; streams file as a download attachment with a dated filename
- [x] Exporters registered as singletons in `ApplicationServiceExtensions`; QuestPDF community licence set in `PdfAnswerExporter` static constructor (lives in the module that owns the package)
- [x] `ExportFormat` union type (`'Markdown' | 'Pdf' | 'Docx'`) and `exportAnswer()` method added to `SavedAnswerService` — uses `responseType: 'blob'` and a programmatic `<a>` click to trigger the browser save-as dialog
- [x] Export dropdown UI added to each saved-answer card in `SavedAnswers` Angular component — download icon triggers an animated format picker (Markdown / PDF / Word); spinner shown during in-flight requests; `HostListener` on `document:click` closes the menu when clicking outside

## ✅ Completed Answer Feedback (Phase 18)
- [x] `MessageFeedback` domain entity with `TenantId`, `UserId`, `MessageId`, `Rating` (enum), and `Comment`
- [x] `MessageFeedbacks` `DbSet` and unique constraint on `(UserId, MessageId)` in `ConversationsDbContext`
- [x] Added `Feedbacks` navigation property to `Message`
- [x] EF Core migration `AddMessageFeedbacksEntity` created and applied in the original development workflow; deployments now use the one-off migration runner.
- [x] `SubmitFeedbackCommand` + handler (validates Assistant role and user identity)
- [x] `POST /api/conversations/{id}/messages/{messageId}/feedback` endpoint
- [x] `MessageDto` updated with `Feedback` rating mapping inside `GetConversationQueryHandler`
- [x] Angular `MessageDto` updated with `feedback` property and `submitFeedback` method in `ConversationService`
- [x] Thumb Up/Down feedback buttons added to `ConversationChatComponent` next to bookmarks, with optimistic state toggling

## ✅ Completed Document Versioning (Phase 19)
- [x] Extracted version-specific fields (`MinioObjectName`, `Status`, `ExtractedText`) from `Document` into a new `DocumentVersion` entity.
- [x] Updated `Document` with a `Versions` collection; modified `DocumentChunk` to point to `DocumentVersionId`.
- [x] Applied `AddDocumentVersioning` EF Core migration and re-synced `DocumentsDbContext`.
- [x] Refactored `UploadDocumentCommand` to either create a new document + v1, or fetch an existing document by `DocumentId` and append a new, active version while deactivating older versions.
- [x] Refactored `SearchDocumentsQuery` and `RetrievalService` RAG pipelines to strictly join `DocumentVersions` filtered by `IsActive = true`.
- [x] Updated `DocumentsController.cs` to accept an optional `[FromForm] Guid? documentId` for the `UploadDocument` POST endpoint.
- [x] Updated Angular `DocumentService` with the `DocumentVersion` interface and included `versions` array inside `DocumentDto`.
- [x] Added "Version History" expansion table to the Angular `DocumentListComponent`, showing historical records and timestamps.
- [x] Added "Upload new version" action button on the Angular Employer Document List to upload new files retaining the same parent document identifier.
- [x] Added `isOutdated` flag to citations in `GetConversationQuery` and `GetSavedAnswersQuery` by cross-checking `documents."DocumentVersions"` for `IsActive = false`.
- [x] Added a warning banner in `ConversationChatComponent` and `SavedAnswers` UI to alert users when an AI answer relies on outdated source documents.

## ✅ Completed Document Soft Deletion (Phase 20)
- [x] Added `DeletedAt` and `DeletedByUserId` audit fields to the `Document` entity.
- [x] Configured a Global Query Filter in `DocumentsDbContext` (`d.DeletedAt == null`) so soft-deleted documents vanish from RAG lookups, searches, and UI lists without altering individual MediatR queries.
- [x] Refactored `DeleteDocumentCommand` to perform a soft delete and broadcast a `DocumentDeleted` SignalR event instead of a hard delete.
- [x] Updated `DocumentsController` to resolve the Keycloak `sub` claim for the `DeletedByUserId` audit field.
- [x] Added `PurgeDeletedDocumentsJob` scheduled via Hangfire to run nightly at 3:00 AM UTC, leveraging `IgnoreQueryFilters()` to physically purge MinIO files and database rows older than the 30-day grace period.
- [x] Updated Angular `DocumentRealtimeService` with a `DocumentDeleted` listener.
- [x] Extracted inline soft-delete confirmation strip into `document-list.component.ts` and integrated optimistic UI updates in `documents.ts`.

## ✅ Completed Employee Management & Directory (Phase 21)
- [x] Added `RemovedAt` and `RemovedByUserId` to `TenantMembership` entity.
- [x] Extended `TenantsDbContext` with a Global Query Filter to automatically exclude removed employees from `TenantResolutionMiddleware` and downstream queries.
- [x] Upgraded `GetTenantUsersQuery` to `GetTenantEmployeesQuery`, implementing `.Skip().Take()` pagination, dynamic search filters, and including navigational properties to attach `Departments` and `UserGroups`.
- [x] Implemented `RemoveEmployeeCommand` with local-first soft-deletion and a safeguard protecting the last Workspace Admin from being removed (`CannotRemoveLastAdmin`).
- [x] Added a best-effort API sync via `IHttpClientFactory` to Keycloak that gracefully logs errors without breaking the local database transaction.
- [x] Extracted the `Employees` view template into `employees.html` and rebuilt the table with a PrimeNG `p-paginator`, search input, and a department filter dropdown.
- [x] Replaced the static ellipsis button with a fully functional `p-menu` triggering an inline optimistic confirmation strip for removing an employee with a single click.

## ✅ Completed Employee Profile (Phase 22)
- [x] Backend: Updated `CurrentUserDto` and `GetCurrentUserQuery` to include the user's `CreatedAt` (member since) date.
- [x] Frontend: Created a dedicated `ProfileComponent` for employees to view their personal details and active workspaces.
- [x] Integrated Keycloak account management URL into `AuthService.manageAccount()` to let users update their password/MFA securely.
- [x] Added Profile navigation link to the Employee layout sidebars (both desktop and mobile views).
- [x] Updated `app.routes.ts` with the new `/employee/profile` route protected by auth and role guards.

## ✅ Completed Document Preview (Phase 23)
- [x] Backend: Added `GetDocumentChunkQuery` and an API endpoint (`GET /api/documents/chunks/{chunkId}`) to retrieve individual document chunks.
- [x] Security: Enforced strict BOLA checks to validate tenant ownership and department-level visibility before returning chunk content.
- [x] Frontend: Created `DocumentChunkPreviewDto` and integrated the API call into `DocumentService`.
- [x] Implemented a slide-out preview drawer using PrimeNG `<p-sidebar>` in both `ConversationChatComponent` and `SavedAnswers` components.
- [x] Made AI citations clickable, allowing users to instantly view the original source text in the sidebar without leaving the chat interface.

## ✅ Completed Suggested Questions
- [x] Backend: Added `ISuggestionsService` and `GeminiSuggestionsService` with fallback resilience.
- [x] Backend: Added `GetSuggestedQuestionsQuery` fetching accessible documents by effective departments and querying Gemini for tailored questions.
- [x] Backend: Added `GET /api/suggestions` endpoint with tenant security.
- [x] Frontend: Added `getSuggestions()` to `ConversationService` and `SuggestedQuestionDto` interface.
- [x] Frontend: Dynamic suggestion cards in `ConversationChatComponent` empty state with skeleton loader and resilient static fallback.

## ✅ Completed Conversation Sharing
- [x] Backend: Added `ConversationShare` entity, `ConversationsDbContext` configuration, and EF Core migration `AddConversationShares`.
- [x] Backend: Added `ShareConversationCommand` with cryptographic base62 token generation and idempotent retrieval.
- [x] Backend: Added `GetSharedConversationQuery` with strict tenant isolation, link expiration check, and BOLA prevention.
- [x] Backend: Added `POST /api/conversations/{id}/share` and `GET /api/conversations/shared/{token}` endpoints.
- [x] Frontend: Added `shareConversation()` and `getSharedConversation()` methods to `ConversationService`.
- [x] Frontend: Added "Share" button to chat header with instant clipboard copy and toast notification.
- [x] Frontend: Created standalone `SharedConversationComponent` for read-only viewing of shared conversations, citations, and document previews.
- [x] Frontend: Registered `/conversations/shared/:token` routes in `app.routes.ts`.

## ✅ Completed Audit Logging
- [x] Backend: Added `AuditLog` domain entity, `TenantsDbContext` model configuration, and EF Core migration `AddAuditLogs`.
- [x] Backend: Added `IAuditableRequest` and `IAuditService` abstractions with `AuditBehavior` MediatR open pipeline behavior.
- [x] Backend: Integrated auditable tracking across all mutations: document uploads, version creations, document deletions, invitations sent/accepted, employee removals, department & user group operations, branding updates, and tenant suspension.
- [x] Backend: Added `GetAuditLogsQuery` with pagination, date filtering, action filtering, actor/target search, and `AuditLogsController` (`GET /api/audit-logs`).
- [x] Frontend: Added `AuditLogService` with pagination and filter parameters.
- [x] Frontend: Built modern `AuditLogsComponent` with responsive filters, color-coded action badges, pagination, skeleton loaders, and JSON detail inspection modal.
- [x] Frontend: Added "Audit logs" navigation item in employer layout and registered routes in `app.routes.ts`.

## ✅ Completed Subscription & Decoupled Payment Integration
- [x] Backend: Added `TenantPlan` domain entity (`Free`, `Pro`, `Enterprise` tiers with `MaxDocuments`, `MaxEmployees`, `MaxStorageBytes`), `TenantsDbContext` configuration, and EF Core migration `AddTenantPlans`.
- [x] Backend: Added `PlanLimitExceededException` mapped globally to HTTP 402 Payment Required in `GlobalExceptionHandler`.
- [x] Backend: Added quota enforcement in `UploadDocumentCommandHandler` (checking document count and storage bytes) and `InviteEmployeeCommandHandler` (checking seat limits).
- [x] Backend: Added `GetTenantDocumentUsageQuery` and `CheckTenantUploadLimitQuery` contracts for cross-module quota checks.
- [x] Backend: Added `GetTenantSubscriptionUsageQuery`, `UpdateTenantPlanTierCommand`, and `SubscriptionController` (`GET /api/subscription/usage`, `POST /api/subscription/tier`).
- [x] Backend: Created provider-agnostic `IPaymentService` abstraction with `PayUPaymentService` implementation for hosted checkout and cryptographic callback handling.
- [x] Backend: Integrated PayU India Hosted Checkout (`POST /api/subscription/checkout`, `CreateCheckoutSessionCommand`, `IPaymentService`) with SHA-512 cryptographic request signature generation.
- [x] Backend: Integrated PayU Callback verification (`POST /api/subscription/payu-callback`) with reverse SHA-512 hash verification, quota provisioning, audit logging, and redirect return.
- [x] Backend: Persisted workspace billing currency in `TenantPlan.Currency` (defaulting to `"inr"`) supporting domestic UPI and cards, and global credit/debit cards in major currencies.
- [x] Backend: Added BOLA metadata validation and idempotency guards to prevent duplicate mutations or audit logs.
- [x] Frontend: Added `SubscriptionService` with usage, checkout session, and tier update API methods.
- [x] Frontend: Redesigned and modernized the **Subscription & Billing Dashboard** UI/UX matching enterprise SaaS design standards:
  - Top header with notification bell, user avatar initials (`SK`), and multi-tab navigation (`Overview`, `Billing History`, `Payment Methods`, `Invoices`, `Settings`).
  - Active Plan Hero Card with soft lavender gradient, crown watermark, plan tier highlights, live billing cycle, real-time price in local currency, next renewal date, and quick action shortcuts.
  - Resource Utilization section with high-precision percentage pills (`0.06%`, `< 0.01%`), remaining quota counters, and "View Details" modal for deep quota breakdowns.
  - Workspace Tier Comparison cards with Monthly/Annual segmented switch (`Save 20%`), feature checkmarks, and dynamic upgrade/downgrade flows.
  - Sticky right sidebar with dynamic Currency Selector (8 currencies with flags & instant price updates), Payment Method preview card, Quick Actions list, and Need Help support drawer.
  - Complete sub-views for Billing History table, Payment Methods management, Tax Invoices with PDF downloads, and Invoicing Settings / Cancellation safety workflows.
- [x] Frontend: Implemented **Tier Hierarchy Action Locking**: when on a higher tier (e.g. Enterprise), previous tiers are locked and disabled with `"Included in {Plan}"` or offer guided downgrade confirmation.
- [x] Frontend: Created `submitPayUForm` helper for seamless browser hand-off to hosted checkout.
- [x] Frontend: Added "Subscription & Plans" navigation link to employer layout and registered routes in `app.routes.ts`.

## ✅ Completed Email Notifications (Phase 23)
- [x] Backend: Created `IEmailSender` transport abstraction in `Normora.Shared.Interfaces`.
- [x] Backend: Implemented `ResendEmailSender` utilizing Resend's REST API via `HttpClient` (https://resend.com).
- [x] Backend: Removed `mailpit` container from `docker-compose.yml`, switching completely to cloud-native Resend.
- [x] Backend: Implemented `NullEmailSender` for headless test runs and graceful local suppression when `RESEND_API_KEY` is not provided.
- [x] Backend: Added `EmailOptions` configuration section supporting Resend and Null selection.
- [x] Backend: Implemented `SendEmailJob` Hangfire background worker with exponential retry policy (10s, 30s, 60s).
- [x] Backend: Implemented `BackgroundEmailService` implementing `IEmailService`, ensuring email dispatch never blocks HTTP request threads.
- [x] Backend: Created responsive, branded HTML templates in `EmailTemplates`:
  - `InvitationEmail`: Branded invitation with direct acceptance CTA and expiration notice.
  - `DocumentProcessingFailedEmail`: Alert notification to workspace admins with error diagnostics.
  - `DocumentReadyEmail`: Notification alerting members that a new document has completed extraction and indexing.
- [x] Backend: Integrated asynchronous invitation emails into `InviteEmployeeCommandHandler`.
- [x] Backend: Integrated automated failure alerts and document-ready notices into `DocumentProcessingJob`.

## ✅ Completed Redis Application Caching (Phase 26)
- [x] Backend: Created `ICacheService` abstraction in `Normora.Shared.Interfaces` with `GetAsync`, `SetAsync`, `GetOrCreateAsync`, and `RemoveAsync`.
- [x] Backend: Installed `Microsoft.Extensions.Caching.StackExchangeRedis` 10.0.13 and implemented `DistributedCacheService`.
- [x] Backend: Added fault-tolerant resilience: wraps cache operations in safe exception handling to prevent cache failures from breaking user requests.
- [x] Backend: Added in-memory fallback (`AddDistributedMemoryCache`) for local Development when Redis is not configured; non-Development hosts now require Redis.
- [x] Backend: Dockerized Redis (`redis:7-alpine`) on port `6379` in `docker-compose.yml`.
- [x] Backend: Cached tenant branding (`branding:{slug}`) with 5-minute TTL in `GetTenantBrandingQueryHandler`.
- [x] Backend: Implemented instant branding cache eviction upon `UpdateTenantBrandingCommand`.
- [x] Backend: Cached employer dashboard summary metrics (`dashboard:{tenantId}`) with 2-minute TTL in `GetDashboardSummaryQueryHandler`.
- [x] Backend: Implemented dashboard cache eviction on document uploads (`UploadDocumentCommandHandler`), deletions (`DeleteDocumentCommandHandler`), and version state changes (`DocumentProcessingJob`).
- [x] Backend: Cached AI suggested questions (`suggested-questions:{tenantId}:{deptKey}`) with 6-hour TTL in `GetSuggestedQuestionsQueryHandler`, preventing expensive redundant Gemini generation calls.

## ✅ Completed Gemini Tool Calling & Model Context Protocol (MCP)
- [x] Backend: Created `IAgentTool` interface and `ToolExecutionContext` holding workspace tenant metadata, user identity, and scope.
- [x] Backend: Implemented `CalculatePolicyLimitTool` (`calculate_policy_limit`): Deterministically computes corporate expense allowances (hotel caps by tier, per-diem daily allowances, meal itemization, hardware stipends, and wellness subsidies).
- [x] Backend: Implemented `EscalateInquiryTool` (`escalate_hr_inquiry`): Resolves workspace administrators and dispatches transactional escalation emails via `IEmailService` (Resend + Hangfire) when policies do not answer a user's inquiry or human assistance is needed.
- [x] Backend: Implemented `SearchCompanyDocumentsTool` (`search_company_documents`): Performs targeted semantic and keyword document search across company documentation via `IRetrievalService`.
- [x] Backend: Implemented `IAgentToolRegistry` and `AgentToolRegistry`: Aggregates registered tools, compiles OpenAPI / Gemini FunctionDeclaration schema, provides safe tool execution, and exposes MCP tool definitions.
- [x] Backend: Updated `GeminiTextGenerationService` with multi-turn function calling execution loop: passes tool declarations to Gemini, intercepts `functionCall` turns, executes matching agent tools, feeds `functionResponse` back, and synthesizes final natural language answers with up to 3 iterative turns.
- [x] Backend: Updated `AskConversationCommand`: Passes `ToolExecutionContext` to generation and enables tool-backed answering even when zero document chunks matched with high confidence (e.g. for deterministic policy limit calculations or HR escalation).
- [x] Backend: Implemented `McpController` (`/api/mcp`) adhering to JSON-RPC 2.0 and MCP specification (v2024-11-05).
- [x] Backend: Secured with `[RequireTenant(TenantRoles.Admin, TenantRoles.Employee)]` ensuring strict tenant data isolation, authentication, and BOLA/BFLA protection.
- [x] Backend: Implemented standard MCP methods:
  - `initialize`: Returns protocol capabilities (`tools`, `resources`) and server info.
  - `notifications/initialized` and `ping`: Protocol handshake and liveness.
  - `tools/list`: Lists all available tools with JSON schema parameter validation.
  - `tools/call`: Executes workspace tools in the authenticated user's tenant context.
  - `resources/list`: Lists verified corporate documents scoped to the user's effective department permissions.
  - `resources/read`: Reads document chunks via `normora://documents/{id}` with strict BOLA checks.
  - `GET /api/mcp`: Discovery manifest endpoint returning workspace server status and tool inventory.

## ✅ Completed Provider-Agnostic Infrastructure & Identity Decoupling
- [x] Backend: Decoupled transactional email from Resend via `IEmailSender` abstraction (`ResendEmailSender`, `NullEmailSender`) and provider-agnostic `EmailOptions` (`Provider`, `ApiKey`, `FromEmail`, `FromName`) (`1cfec0c`).
- [x] Backend: Decoupled payment gateway via `IPaymentService` abstraction (`PayUPaymentService`) and database schema migration `RenamePayUColumnsToPaymentColumns` (`PaymentTransactionId`, `PaymentReferenceId`) (`8e1e9cf`).
- [x] Backend: Decoupled Keycloak OIDC identity from domain entities and cross-module queries via database migration `RenameKeycloakUserIdToExternalUserId` and mapped property `ExternalUserId` (`7fc8c03`, `eeb7eaf`).
- [x] Backend: Decoupled object storage vendor naming via database migration `RenameMinioObjectNameToStorageObjectName` (`ad0562e`).
- [x] Backend: Standardized AI error constants in `ApiMessages` to be vendor-neutral (`5d6578d`) and removed vendor naming from `IAgentToolRegistry` (`7bfba4a`).

## ✅ Completed Strict Modular Monolith Refactoring & 100% DbContext Encapsulation (Phase 27)
- [x] Backend: Enforced 100% DbContext encapsulation across all modules. Eliminated all direct references to `TenantsDbContext`, `DocumentsDbContext`, and `ConversationsDbContext` from middleware, hubs, and controllers.
- [x] Backend: Created `ITenantResolutionService` in `Normora.Shared.Interfaces` and implemented it in `Normora.Modules.Tenants.Persistence`, decoupling `TenantResolutionMiddleware`, `DocumentHub`, and `McpController`. The current implementation uses the module-owned scoped `TenantsDbContext` and resolves authorization state on each request.
- [x] Backend: Refactored legacy God Aggregator `GetDashboardSummary` (which previously injected 3 DbContexts simultaneously) into a clean MediatR orchestrator querying decoupled cross-module contracts: `GetTenantDashboardMetricsQuery`, `GetDocumentDashboardMetricsQuery`, and `GetConversationDashboardMetricsQuery`.
- [x] Backend: Decoupled real-time WebSocket notifications from Documents module via `IDocumentNotificationService` interface and `SignalRDocumentNotificationService` in API host, eliminating direct SignalR hub couplings from background jobs.
- [x] Backend: Decoupled `McpController` document queries via `GetMcpResourceDocumentsQuery` and `GetMcpDocumentContentQuery` MediatR contracts.
- [x] Backend: Re-homed Documents feature vertical slices to `server/Modules/Documents/Application/`:
  - Commands: `UploadDocumentCommand`, `DeleteDocumentCommand`
  - Queries: `GetEmployerDocumentsQuery`, `SearchDocumentsQuery`, `GetDocumentChunkQuery`, `GetAccessibleDocumentFileNamesQuery`, `GetOutdatedChunkIdsQuery`, `GetTenantDocumentUsageQuery`
  - Jobs: `DocumentProcessingJob`, `PurgeDeletedDocumentsJob`
  - Services: `RetrievalService`, `GeminiEmbeddingService`
  - DTOs: `DocumentDto`
- [x] Backend: Re-homed Conversations feature vertical slices to `server/Modules/Conversations/Application/` and `Infrastructure/`:
  - Commands: `AskConversationCommand`, `AskConversationStreamCommand`, `UpdateConversationTitleCommand`
  - Services: `AskHelpers`, `AutoTitleService`, `ConversationMetrics`, `ITextGenerationService`, `IAutoTitleService`
  - Infrastructure LLM: `GeminiTextGenerationService`
  - Infrastructure Tools: `AgentToolRegistry`, `CalculatePolicyLimitTool`, `EscalateInquiryTool`, `SearchCompanyDocumentsTool`
- [x] Backend: Standardized shared agent tool contracts in `Normora.Shared.Interfaces` (`IAgentTool`, `IAgentToolRegistry`, `AgentToolResult`, `ToolExecutionContext`, `McpToolDefinition`).
- [x] Backend: Cleaned up legacy directories `server/Normora.Api/Features/Documents/` and `server/Normora.Api/Features/Ask/`.
- [x] Backend: Validated solution build with `dotnet build server/Normora.slnx` — 0 warnings, 0 errors.

## ✅ Completed Modular Monolith Tight Coupling Mitigations & Decoupling (Phase 28)
- [x] Backend: Decoupled 10 EF Core entity configurations in `Documents` and `Conversations` by removing the scoped `ITenantContext` constructor parameter, enabling parameterless auto-discovery via `ApplyConfigurationsFromAssembly` (`9c50604`).
- [x] Backend: Bound multitenant global query filters dynamically to the DbContext instance property (`_tenantContext.TenantId`), ensuring dynamic evaluation on every query without constructor injection into configuration classes (`9c50604`).
- [x] Backend: Decoupled `McpController` in `Documents` from `IAgentToolRegistry` in `Conversations` by creating `GetMcpToolsQuery` and `ExecuteMcpToolCommand` in `Normora.Shared.Contracts.Conversations` and implementing their handlers in `Conversations` (`3684729`).
- [x] Backend: Eliminated direct project reference and type leakage between `Documents` and `Conversations` (`3684729`).
- [x] Backend: Enforced MediatR boundary for cross-module hybrid document retrieval by introducing `PerformHybridRetrievalQuery` in `Normora.Shared.Contracts.Documents`, implemented in `Documents`, and refactoring `ConversationTurnPreparer` and `SearchCompanyDocumentsTool` to dispatch via `IMediator` instead of injecting `IRetrievalService` (`c411a05`).
- [x] Backend: Added distributed caching (`ICacheService`) with a 30-second sliding expiration to `TenantResolutionService`, eliminating redundant 3-table split queries across middleware, SignalR hubs, and controllers while preserving near-instant membership revocation (`1eedda8`).
- [x] Backend: Standardized on `currentUser.ExternalUserId` across 13 command/query handlers and `AuditBehavior`, eliminating active references to vendor-specific `KeycloakUserId` (`4286918`).
- [x] Backend: Relocated module-internal artifacts from `Normora.Shared`: moved `ITextEmbeddingService` to `Documents/Application/Services/`, and moved `RagConstants` and `ConversationConstants` to `Conversations/Domain/` (`15b852e`).
- [x] Backend: Added automated architecture fitness unit tests (`ModularMonolithArchitectureTests` in `Normora.Architecture.Tests`) asserting parameterless entity configurations, zero DbContext injection in controllers, and zero cross-module type leaks between `Documents` and `Conversations` (`293037c`).

## 📋 Planned: Third-Party Integrations (ClickUp, Jira, Microsoft Teams) (Phase 30)
- [ ] Backend: Scaffold `Normora.Modules.Integrations` module with isolated `integrations` PostgreSQL schema and `IntegrationsDbContext`.
- [ ] Backend: Implement `IDatabaseMigrator` for `Normora.Modules.Integrations` in `--migrate` pipeline.
- [ ] Backend: Create `TenantIntegration` entity (`Id`, `TenantId`, `Provider`, `EncryptedAccessToken`, `EncryptedRefreshToken`, `Status`, `SettingsJson`) with AES-256 / Data Protection encryption.
- [ ] Backend: Implement OAuth 2.0 3LO authorization code exchange for Atlassian Jira and ClickUp.
- [ ] Backend: Implement `CreateJiraIssueTool` (`create_jira_issue`) and `SearchJiraIssuesTool` (`search_jira_issues`) conforming to `IAgentTool`.
- [ ] Backend: Implement `CreateClickUpTaskTool` (`create_clickup_task`) conforming to `IAgentTool`.
- [ ] Backend: Register new tools in `IAgentToolRegistry` for Gemini Function Calling and `/api/mcp`.
- [ ] Backend: Implement Microsoft Teams inbound webhook / bot controller (`/api/integrations/teams/messages`) with Adaptive Cards RAG formatting and citations.
- [ ] Backend: Implement outbound Teams notification dispatcher for HR escalations and document processing alerts.
- [ ] Backend: Implement Hangfire background sync jobs in `Normora.Worker` (`ClickUpDocSyncJob`, `JiraKnowledgeSyncJob`) dispatching to `Documents` module for ingestion.
- [ ] Frontend: Create Employer Settings Integrations page (`/app/workspaces/:slug/settings/integrations`) with provider connection cards, OAuth popup triggers, and project/space mapping modals.

## 📋 Planned: Mobile Application & Dedicated Mobile BFF Architecture (Phase 31)
- [ ] Backend: Extract reusable HTTP middleware (`TenantResolutionMiddleware`, `GlobalExceptionHandler`, rate limit partitioners) into `Normora.Infrastructure` for shared consumption across BFFs.
- [ ] Backend: Scaffold `Normora.Mobile.Api` (.NET 10 Web API) project referencing `Normora.Infrastructure`, `Normora.Shared`, and module markers.
- [ ] Backend: Configure Keycloak JWT Bearer authentication (`AddJwtBearer`) with zero cookie or anti-forgery requirements for mobile native clients.
- [ ] Backend: Wire ambient multi-tenancy resolution via `TenantResolutionMiddleware` reading `X-Tenant-Id` header.
- [ ] Backend: Implement mobile client version verification endpoint (`GET /api/v1/app/version-check`) for minimum supported build enforcement.
- [ ] Backend: Create composite Mobile Dashboard API (`GET /api/v1/mobile/dashboard`) orchestrating parallel MediatR queries for single-roundtrip home feed.
- [ ] Backend: Add `DeviceTokens` entity, migration, and registration endpoints in `Tenants` module for iOS/Android device push tokens.
- [ ] Backend: Implement `IPushNotificationService` and FCM/APNs provider adapters in `Normora.Infrastructure/Providers/PushNotifications/`.
- [ ] Backend: Connect worker background jobs to dispatch push notifications on asynchronous document ingestion and HR escalation triggers.
- [ ] Backend: Add architecture fitness tests in `server/Normora.Architecture.Tests` enforcing decoupling between Web BFF, Mobile BFF, and core business modules.
- [ ] Client (Mobile): Scaffold cross-platform mobile application (Flutter / React Native) with AppAuth OAuth2 PKCE login against Keycloak.
- [ ] Client (Mobile): Implement secure hardware token storage (Keychain / KeyStore) with automatic refresh token rotation.
- [ ] Client (Mobile): Implement mobile conversational RAG interface with SSE real-time token streaming and interactive citation previews.
- [ ] Client (Mobile): Implement workspace switcher, document list, and push notification listener.

## ✅ Completed Ingestion & AI Core Modernization (Phase 33)
- [x] **Markdown & Table-Aware Document Chunker (`DocumentChunker.cs`)**: Upgraded chunking engine to track Markdown heading hierarchy (`#`, `##`, `###`), inject section breadcrumb context into chunks, preserve Markdown tables atomically without mid-table slicing, and split oversized tables row-by-row while preserving column headers on every chunk slice.
- [x] **High-Throughput Batch Embeddings (`GeminiEmbeddingService.cs` & `ITextEmbeddingService`)**: Added `CreateBatchEmbeddingsAsync` leveraging Google Gemini's `batchEmbedContents` API (up to 100 texts/call) in `Normora.Infrastructure/Providers/Gemini/`.
- [x] **Optimized Background Ingestion Job (`DocumentProcessingJob.cs`)**: Replaced `Parallel.ForEachAsync` single-chunk loop with atomic batch embedding generation, slashing document ingestion latency and eliminating Gemini API rate-limiting spikes.
- [x] **Standardized `Microsoft.Extensions.AI` Foundation (`GeminiChatClient.cs` & `GeminiEmbeddingService.cs`)**: Registered official .NET AI abstractions `IChatClient` and `IEmbeddingGenerator<string, Embedding<float>>` in `ProviderServiceExtensions.cs`, establishing the provider-agnostic foundation for streaming, middleware pipelines, and multi-agent coordination.
- [x] **Eliminated Redundant Provider Plumbing & Unified AI Dispatching**:
  - Refactored `GeminiQueryRewriterService` and `GeminiSuggestionsService` to delegate directly to `IChatClient.GetResponseAsync`, deleting duplicate `HttpClient` instances, authorization header setups, and bespoke JSON DTOs.
  - Refactored `GeminiTextGenerationService` (`CallGeminiAsync` and `StreamGeminiAsync`) to delegate to `IChatClient.GetResponseAsync` and `IChatClient.GetStreamingResponseAsync`, eliminating custom SSE line parsing and manual streaming loops.
  - Simplified `ProviderServiceExtensions.cs` by removing redundant typed `HttpClient` registrations and standardizing on the unified `IChatClient` singleton pipeline.
- [x] **Comprehensive Architecture Unit Tests (`DocumentChunkerTests.cs`)**: Verified heading hierarchy preservation, table atomicity, oversized row-by-row table splitting, and character boundary invariants.
- [x] **Verified Full Solution Build**: Verified clean compilation across all 8 projects in `server/Normora.slnx` with 0 warnings and 0 errors.

## 📋 Planned: Agentic Workplace Intelligence (MCP, A2A, AG-UI, A2UI & CopilotKit) (Phase 32)
- [x] Architecture: Produce Comprehensive Architectural Blueprint & .NET 10 Research Specification ([docs/agentic_ai_architecture.md](file:///c:/Users/Sanjeev%20Kumar/Codes/Normora/docs/agentic_ai_architecture.md)).
- [x] Backend (.NET 10): Install `Microsoft.Agents.AI.Hosting.AGUI.AspNetCore` into `Normora.Infrastructure` and register AG-UI hosting services (`services.AddAGUIServer()`).
- [x] Backend (.NET 10): Implement `NormoraWorkplaceAgent` (`AIAgent`) bridging AG-UI request runs to Normora's conversational RAG pipeline (`AskConversationStreamCommand` / `CreateConversationCommand`).
- [x] Backend (.NET 10): Implement `NormoraAgentIsolationKeyProvider` (`AgentIsolationKeyProvider`) partitioning AG-UI sessions by `{TenantId}:{ExternalUserId}` to strictly prevent cross-tenant/user BOLA thread access.
- [x] Backend (.NET 10): Map protected AG-UI endpoint (`app.MapNormoraAguiServer("/api/copilotkit")`) in `Normora.Api/Program.cs` secured with Duende BFF authentication and anti-forgery guards.
- [x] Frontend (Angular 22): Install `@copilotkit/angular` package and configure `provideCopilotKit({ runtimeUrl: '/api/copilotkit', credentials: 'same-origin', headers: ... })` in `app.config.ts`.
- [x] Frontend (Angular 22): Synchronize active workspace identity (`normora_tenant_id`) in `tenant.interceptor.ts` for dynamic AG-UI header resolution.
- [ ] Backend: Add `McpApiKey` entity and EF migration in `Tenants` module with SHA-256 hash storage and tenant boundary validation.
- [ ] Backend: Extend `McpController` (`/api/mcp`) to support API key authentication for external IDEs/assistants (Cursor, Claude Desktop, Antigravity) with department clearance filtering.
- [ ] Backend: Implement outbound MCP client adapter in `Normora.Infrastructure/Providers/Mcp/` for consuming external MCP servers (Jira, Slack, Google Drive).
- [ ] Backend: Implement A2A multi-agent coordination pipeline in `Normora.Modules.Conversations` with specialized agents (`HrPolicyAgent`, `FinanceAgent`, `LegalComplianceAgent`, `ItSecurityAgent`).
- [ ] Backend: Implement master orchestrator query decomposition and parallel MediatR sub-task dispatching.
- [ ] Backend: Implement `AuditorAgent` dual-verification pipeline for claim-to-chunk factual consistency and hallucination retraction.
- [ ] Backend: Define declarative A2UI JSON schema contracts in `Normora.Shared.Contracts.Conversations` (`PolicyCalculatorCard`, `EscalationReviewCard`, `GenerativeAnalyticsChart`).
- [x] Backend: Enhance SSE real-time streaming in `ConversationsController` & `AskConversationStreamCommandHandler` to multiplex structured A2UI widget events (`tool_started`, `tool_finished`, `action_card`) alongside textual token buffers.
- [x] Frontend (Angular): Scaffold omnipresent Copilot slide-out sidebar (`CopilotSidebarComponent`) accessible across all employer and employee layouts with floating launcher and header integration.
- [x] Frontend (Angular): Implement `CopilotService` with AG-UI context perception binding active route, active workspace, and contextual prompt recommendations into real-time SSE streaming.
- [x] Frontend (Angular): Implement keyboard shortcuts (`Ctrl+J` / `Cmd+J` toggle, `Esc` dismiss), mobile backdrop, and auto-focus for omnipresent Copilot.
- [x] Frontend (Angular): Implement live autonomous agent tool execution chips (`ToolStartedEvent`, `ToolFinishedEvent`) and interactive A2UI Action Cards (`ActionCardEvent`) across both the Copilot sidebar and the full conversational chat view.
- [x] Frontend (Angular): Unified Dual Chat Interfaces via Dock & Expand Copilot Workstation: Replaced duplicate separate chat interfaces with the unified omnipresent Copilot workstation featuring instant Dock / Expand full-screen toggling, threaded conversation drawer, search history filter, and seamless layout navigation integration across employer and employee views.
- [x] Frontend (Angular): Implement AG-UI citation jumping and highlight synchronization inside the document previewer: Clicking citations opens the slide-over ChunkPreviewDrawer with full markdown rendering and a direct 'Locate in Documents' action that navigates to the document with query-based filter and chunk focus.
- [x] Frontend (Angular): Implement AG-UI client action listeners (router navigation, form pre-filling, dialog triggers) via CopilotService (`modalActuation`, `navigateActuation`) allowing the agent and action cards to smoothly drive navigation and open modals.

## ✅ Completed Agentic AI Action Coverage: Phase 1 — Tool Infrastructure & Typed Output Architecture
- [x] **Operational Tool Categorization (`ToolCategory.cs`)**: Introduced `ToolCategory` enum (`ReadOnly`, `Mutation`, `Destructive`) in `Normora.Shared.Interfaces` to classify agent tools by risk and state alteration behavior.
- [x] **Streaming Tool Chip Descriptors (`ToolChipDescriptor.cs`)**: Added localized display labels (`StartLabel`, `CompletedLabel`, `FailedLabel`) to `IAgentTool` for real-time progress chips during autonomous execution.
- [x] **Structured Tool Execution Results (`AgentToolResult.cs`)**: Extended `AgentToolResult` with `StructuredData` (typed DTO payload for UI cards) and `ChangedData` (state mutation indicator for reactive cache invalidation).
- [x] **Extended `IAgentTool` & `IAgentToolRegistry` Interfaces**:
  - Added `Category`, `RequiresApproval`, `OutputSchema`, and `ChipDescriptor` properties with safe default interface implementations.
  - Added `GetChipDescriptor(name)` helper on `IAgentToolRegistry` and `AgentToolRegistry`.
- [x] **Decoupled Action Card Generation Architecture (`IActionCardFactory` & `IActionCardBuilder`)**:
  - Created `IActionCardFactory` and `IActionCardBuilder` contracts in `Normora.Modules.Conversations.Application.Services`.
  - Implemented `ActionCardFactory`, `CalculatePolicyLimitCardBuilder`, and `EscalateInquiryCardBuilder` in `Normora.Modules.Conversations.Infrastructure.Cards`.
  - Registered all card builders and factory in `ConversationsModuleExtensions.cs`.
- [x] **Refactored `GeminiTextGenerationService.cs`**:
  - Injected `IActionCardFactory` via C# primary constructor.
  - Eliminated hardcoded `TryCreateActionCard` `if-else` blocks from provider code, upholding the Open-Closed Principle.
  - Leveraged `ToolChipDescriptor` for streaming `ToolFinishedItem` summaries.
- [x] **Updated Existing Tools (`CalculatePolicyLimitTool`, `EscalateInquiryTool`, `SearchCompanyDocumentsTool`)**:
  - Assigned operational categories, descriptors, and structured payload returns.
- [x] **Unit Testing (`AgentToolInfrastructureTests.cs`)**: Added xUnit tests in `Normora.Architecture.Tests` verifying tool metadata, deterministic calculation outputs, card builders, and factory delegation.
- [x] **Clean Solution Compilation**: Verified 0 warnings and 0 errors across all 8 projects in `server/Normora.slnx`.
- [x] Frontend (Angular): Interactive A2UI Expense Simulator & HR Escalation Stepper: Created `ExpenseSimulatorCardComponent` with dynamic hotel nights counters, location tier selectors, and instant allowance recalculation; created `HrEscalationCardComponent` with visual 3-stage progress timeline (Dispatched -> Review -> Resolution), reference hashing, and one-click clipboard copying.
- [x] Frontend (Angular): Multi-Agent Mesh Persona Switching: Integrated dynamic persona switcher strip in Copilot header with distinct personas (`All-Rounder`, `HR & People Ops`, `Finance & Travel`, `IT & Security`) adapting contextual prompts and injecting specialized persona framing into conversation generation.

## ✅ Completed Agentic AI Action Coverage: Phase 2 — Comprehensive Domain Action Tool Inventory (100% Coverage)
- [x] **Tenants Workspace Domain Tools (8 Tools)**:
  - `WorkspaceListDepartmentsTool` (`workspace_list_departments`, ReadOnly)
  - `WorkspaceCreateDepartmentTool` (`workspace_create_department`, Mutation, `ChangedData = true`)
  - `WorkspaceListEmployeesTool` (`workspace_list_employees`, ReadOnly)
  - `WorkspaceInviteEmployeeTool` (`workspace_invite_employee`, Mutation, `ChangedData = true`)
  - `WorkspaceListUserGroupsTool` (`workspace_list_user_groups`, ReadOnly)
  - `WorkspaceCreateUserGroupTool` (`workspace_create_user_group`, Mutation, `ChangedData = true`)
  - `WorkspaceGetDashboardSummaryTool` (`workspace_get_dashboard_summary`, ReadOnly)
  - `WorkspaceGetAuditLogsTool` (`workspace_get_audit_logs`, ReadOnly)
- [x] **Documents Domain Tools (4 Tools)**:
  - `DocumentsSearchTool` (`documents_search`, ReadOnly)
  - `DocumentsListTool` (`documents_list`, ReadOnly)
  - `DocumentsGetMetricsTool` (`documents_get_metrics`, ReadOnly)
  - `DocumentsDeleteTool` (`documents_delete`, Destructive, `RequiresApproval = true`, `ChangedData = true`)
- [x] **Conversations Domain Tools (4 Tools)**:
  - `SavedAnswersListTool` (`saved_answers_list`, ReadOnly)
  - `SavedAnswersSaveTool` (`saved_answers_save`, Mutation, `ChangedData = true`)
  - `ConversationsListTool` (`conversations_list`, ReadOnly)
  - `SuggestionsGetPopularTool` (`suggestions_get_popular`, ReadOnly)
- [x] **A2UI Action Card Builders (11 Builders)**:
  - Implemented and registered dedicated card builders in `server/Modules/Conversations/Infrastructure/Cards/`:
    `WorkspaceDepartmentsCardBuilder`, `WorkspaceEmployeesCardBuilder`, `WorkspaceInvitationsCardBuilder`, `WorkspaceUserGroupsCardBuilder`, `WorkspaceDashboardSummaryCardBuilder`, `WorkspaceAuditLogsCardBuilder`, `DocumentsSearchCardBuilder`, `DocumentsListCardBuilder`, `DocumentsMetricsCardBuilder`, `SavedAnswersCardBuilder`, `ConversationsCardBuilder`.
- [x] **Architecture Tests**: Extended `AgentToolInfrastructureTests.cs` to test metadata, categories, approval flags, and card factory delegation.

## ✅ Completed Agentic AI Action Coverage: Phase 3 — Server-Enforced Human-In-The-Loop (HITL) Approvals
- [x] **Durable `PendingApproval` Domain Entity & Schema**:
  - Created `PendingApproval` entity implementing `ITenantEntity` with `ApprovalStatus` enum (`Pending`, `Approved`, `Dismissed`, `Expired`), arguments payload, snapshot JSON, and 24-hour expiration TTL.
  - Added parameterless `PendingApprovalConfiguration.cs` with B-Tree indexes on `TenantId`, `(TenantId, UserId, Status)`, and `ExpiresAt`.
  - Created EF Core migration `20261114220000_AddPendingApprovals` in `conversations` schema and updated `ConversationsDbContextModelSnapshot.cs`.
- [x] **CQRS Commands, Handlers & Validators**:
  - `CreatePendingApprovalCommand`, Handler, and Validator.
  - `ConfirmPendingApprovalCommand`, Handler (validates BOLA/BFLA, enforces status/TTL, sets confirmed flag, executes tool safely, updates status, and logs audit record), and Validator.
  - `DismissPendingApprovalCommand`, Handler, and Validator.
  - `GetPendingApprovalsQuery`, Handler (returns unexpired pending approvals for the current user).
- [x] **Decentralized API Controller (`ApprovalsController.cs`)**:
  - `POST /api/conversations/approvals/{approvalId}/confirm`
  - `POST /api/conversations/approvals/{approvalId}/dismiss`
  - `GET /api/conversations/approvals/pending`
- [x] **Agent Generation Loop HITL Interceptor**:
  - Updated `GeminiTextGenerationService.cs` so high-risk/destructive tools (`RequiresApproval = true`) pause autonomous execution, persist a `PendingApproval`, stream an interactive confirmation card carrying `approvalId`, and prompt user for explicit approval.
- [x] **Frontend Server-Enforced Approval Integration**:
  - Added `confirmApproval(id)` and `dismissApproval(id)` to `ConversationService`.
  - Updated `chat-message-bubble.component.ts` and `copilot-sidebar.component.ts` to call backend approval endpoints on user confirmation, displaying live loading spinners and execution errors.

## ✅ Completed Agentic AI Action Coverage: Phase 4 — Dynamic Missing-Parameter Forms (Interactive Chat Intake)
- [x] **`workspace_request_form` Agent Tool**:
  - Implemented `WorkspaceRequestFormTool` enabling the agent to surface structured intake forms whenever required arguments are missing from the prompt.
- [x] **`IntakeFormCardBuilder`**:
  - Created card builder mapping form fields and target action to `intake_form_card`.
- [x] **Frontend Reactive Form Component (`IntakeFormCardComponent`)**:
  - Created standalone Angular component (`intake-form-card.component.ts`) with typed controls (`text`, `number`, `email`, `select`, `textarea`), validation, dark mode support, and submission emission.
  - Wired into `chat-message-bubble.component.ts` and `copilot-sidebar.component.ts`.

## ✅ Completed Agentic AI Action Coverage: Phase 5 — Reactive State Synchronization (`dataVersion`)
- [x] **Workspace State Synchronization Service (`IWorkspaceStateSynchronizer`)**:
  - Created `IWorkspaceStateSynchronizer` and `WorkspaceStateSynchronizer` in `Normora.Infrastructure` backed by distributed cache and SignalR `DocumentHub` broadcasting (`WorkspaceStateUpdated`).
- [x] **SSE Streaming State Snapshot Event**:
  - Added `StateSnapshotEvent(long DataVersion)` to `AskConversationStreamEvent` and `StateSnapshotItem` to `ITextGenerationService`.
  - When mutating tools complete (`ChangedData = true`), the version is incremented and streamed down the SSE channel.
- [x] **Frontend Realtime State Synchronization (`RealtimeStateService`)**:
  - Created `RealtimeStateService` listening to SignalR `WorkspaceStateUpdated` and SSE `state_snapshot` events, exposing a reactive `dataVersion = signal<number>(1)`.
  - Connected `DocumentRealtimeService`, `CopilotService`, and `ConversationsComponent`.
  - Updated employer feature views (`Departments`, `Employees`, `UserGroups`, `Documents`) with Angular `effect()` to automatically reload data in-place when agent mutations occur.

## ✅ Completed Agentic AI Stabilization & Chatbot Document Ingestion Guidance
- [x] **Gemini REST API Function Calling Protocol Correction**:
  - Fixed `role: "function"` to `role: "user"` in `GeminiTextGenerationService.cs`. In Google Gemini REST API specification, multi-turn tool response turns must have `role: "user"`. This permanently resolves the HTTP 400 Bad Request error and the `"The AI service is temporarily unavailable"` message.
- [x] **Intake Form Short-Circuit**:
  - Bypassed redundant Turn 2 LLM invocations when `workspace_request_form` is executed, immediately delivering the intake form card to the user without calling Gemini again.
- [x] **Zero-Candidate Query Tool Execution in SSE Streaming**:
  - Refactored `AskConversationStreamCommandHandler.cs` to pass empty sources `[]` into `generationService.StreamConversationalEventsAsync` when no document chunks match the query, allowing autonomous agent tools (e.g. workspace creation, department listing, document upload navigation) to trigger seamlessly during streaming.
- [x] **Document Ingestion Guidance Tool & Navigation Actuation**:
  - Created `DocumentsUploadGuideTool` in `Normora.Modules.Documents` and `DocumentsUploadGuideCardBuilder` in `Normora.Modules.Conversations`.
  - Configured 1-click UI actuation via `route: "/employer/documents"` so users inquiring about uploading documents receive clear specifications (PDF, DOCX, TXT, images up to 50MB, department clearances, background OCR/embedding) along with a 1-click `[Go to Document Upload]` button.

## ✅ Completed Agentic AI Action Coverage: Phase 6 — 100% Platform Coverage Across All Commands, Queries & Pages
- [x] **Comprehensive 34-Tool Domain Action Inventory**:
  - *Tenants Domain Tools (18 tools)*:
    - `workspace_list_departments`: List departments with active member and group counts.
    - `workspace_create_department`: Create new organizational department.
    - `workspace_update_department`: Rename department and edit description.
    - `workspace_delete_department`: Soft-delete department with server-enforced HITL approval.
    - `workspace_list_employees`: Search and filter employee roster with roles.
    - `workspace_invite_employee`: Send email invitations with department/group scopes.
    - `workspace_remove_employee`: Revoke workspace access with server-enforced HITL approval.
    - `workspace_update_employee_assignments`: Configure direct department clearances and security groups.
    - `workspace_list_user_groups`: List security groups with clearance counts.
    - `workspace_create_user_group`: Create security groups with department clearances.
    - `workspace_update_user_group`: Rename security groups and edit description.
    - `workspace_delete_user_group`: Delete security groups with server-enforced HITL approval.
    - `workspace_update_group_members`: Synchronize employee members and department scopes.
    - `workspace_get_dashboard_summary`: Aggregate tenant health metrics and quick links.
    - `workspace_get_audit_logs`: Query administrative and security change trails.
    - `workspace_get_subscription_usage`: Inspect tier quotas, document limits, storage volume, and billing details with 1-click navigation actuation to `/employer/settings/subscription`.
    - `workspace_get_branding`: Inspect workspace white-label branding, logo URLs, and primary/secondary hex themes with 1-click navigation actuation to `/employer/settings/branding`.
    - `user_get_profile`: Inspect authenticated profile, active roles, and tenant memberships with 1-click navigation actuation to `/employer/profile`.
  - *Documents Domain Tools (5 tools)*:
    - `documents_search`: Hybrid RAG search across organization documents.
    - `documents_list`: List active knowledge base documents with statuses.
    - `documents_get_metrics`: Aggregate catalog volume, storage consumption, and OCR counts.
    - `documents_delete`: Soft-delete document with server-enforced HITL approval.
    - `documents_upload_guide`: Ingestion guidance with 1-click navigation actuation to `/employer/documents`.
  - *Conversations Domain Tools (11 tools)*:
    - `saved_answers_list`: List bookmarked policy answers in notebook.
    - `saved_answers_save`: Bookmark assistant answers to notebook.
    - `saved_answers_unsave`: Remove bookmarked answers from notebook.
    - `conversations_list`: List past conversation threads.
    - `conversations_share`: Generate secure shareable link and token with 1-click shared view actuation.
    - `conversations_delete`: Permanently delete conversation thread with server-enforced HITL approval.
    - `suggestions_get_popular`: Retrieve trending starter queries.
    - `calculate_policy_limit`: Interactive expense and travel calculator.
    - `escalate_hr_inquiry`: Dispatch formal escalation to workspace administrators.
    - `workspace_request_form`: Surface dynamic reactive intake forms for missing parameters.
    - `workspace_navigate`: Universal 1-click client navigation across all app pages (`dashboard`, `documents`, `employees`, `departments`, `user_groups`, `branding`, `audit_logs`, `subscription`, `conversations`, `saved_answers`, `profile`).
- [x] **Full A2UI Action Card Builders**:
  - Registered 17 specialized `IActionCardBuilder` instances routing structured results to rich client cards with instant 1-click UI actuation buttons.

## ✅ Completed Modern SaaS UI/UX Overhaul & Full Backend Integration
- [x] **Eliminated Redundant Outer View Margins & Padding**:
  - Streamlined container layouts across `/settings/subscription`, `/settings/audit-logs`, `/settings/branding`, `/departments`, and `/user-groups` to `<div class="w-full space-y-6">`, removing nested double-padding against outer layout `<main class="p-4 md:p-6">`.
- [x] **Itemized Invoices & Billing Persistence Pipeline**:
  - Created `TenantInvoice` and `TenantBillingDetail` domain entities with dedicated EF Core configuration mappings (`TenantInvoiceConfiguration`, `TenantBillingDetailConfiguration`) and database migration.
  - Implemented CQRS operations for itemized tax invoices (`GetTenantInvoicesQuery`, `DownloadInvoiceQuery`) generating branded HTML/PDF documents.
  - Implemented CQRS operations for workspace billing contact details and tax IDs (`GetTenantBillingDetailsQuery`, `UpdateTenantBillingDetailsCommand`).
  - Wired frontend `SubscriptionService` with `getInvoices()`, `downloadInvoiceFile()`, `getBillingDetails()`, and `updateBillingDetails()`.
- [x] **Real Document Ingestion in Conversation Chat**:
  - Replaced `showComingSoon()` placeholder on conversation file attachment button with an end-to-end multipart document upload pipeline using `DocumentService.uploadDocument`.
  - Added real-time upload progress indicators, automatic Hangfire ingestion trigger, and contextual pre-filling in the chat input bar.
- [x] **Zero Hardcoded Data Across Workspace Features**:
  - **Departments**: Connected real dynamic statistics for assigned employees and scoped documents via `TenantService` and `DocumentService`.
  - **User Groups**: Added dynamic signal computations for total members (`totalMembersCount`) and assigned departments (`totalDepartmentsAssignedCount`).
  - **Branding**: Wired live workspace dashboard analytics (`DashboardService.getSummary()`) and authenticated user initials (`userInitials`) into the live theme preview card.
  - **Employees**: Replaced placeholder toast with real browser CSV export and direct routing to User Groups for employee assignments.
  - **Dashboard**: Replaced hardcoded quality trend with real rolling calculations and added search and audit log routing.

## ✅ Completed Live Tool-Aware Status Streaming & Intelligent Route Actuation
- [x] **Polymorphic SSE Agent Status Event Protocol**:
  - Introduced `AgentStatusEvent` (`"status"`) to `AskConversationStreamEvent` polymorphic discriminator with stages: `thinking`, `retrieval`, `reasoning`, `tool_calling`, `tool_evaluating`, and `answering`.
  - Added initial `"thinking"` status event immediately upon request submission, resolving static spinner feedback.
  - Added enriched `ToolStartedEvent` and `ToolStartedItem` with human-friendly `Label` derived from `ToolChipDescriptor.StartLabel`.
- [x] **End-to-End Dynamic Status Streaming in Gemini Tool Calling Loop**:
  - Emits real-time lifecycle status updates during Gemini reasoning, tool invocation, and tool output evaluation.
  - Dynamically synthesizes findings labels upon tool completion before generating conversational replies.
- [x] **Omnipresent Copilot & Full Chat View Indicators**:
  - Replaced hardcoded `"Consulting company documents..."` in `CopilotSidebarComponent` with a dynamic, animated status pill.
  - Replaced generic bouncing dots in `ConversationChatComponent` with a real-time status banner displaying live agent thinking, retrieval, and tool execution stages.
  - Expanded `getToolLabel()` across all 34 domain tools with comprehensive user-friendly names.
- [x] **Universal Workspace Route Actuation Service (`WorkspaceRouteService`)**:
  - Built centralized route resolver injecting active workspace slug (`/app/workspaces/:slug/...`) into all tool actuation buttons.
  - Enforced role-sensitive route normalization (BFLA defense) preventing unauthorized employee access to administrator routes and gracefully redirecting shared features (`conversations`, `profile`, `saved-answers`).
  - Added `saved-answers` route under employer layout for complete workspace parity.
  - Wired navigation actuation in `ChatMessageBubbleComponent` so action card buttons in the main chat view trigger immediate, accurate routing.

## ✅ Completed Subscription & Billing Lifecycle & Action Button Remediation
- [x] **Dedicated Subscription Cancellation CQRS Operation**:
  - Implemented `CancelSubscriptionCommand` and `CancelSubscriptionCommandHandler` in `server/Modules/Tenants/Application/Subscription/Commands/CancelSubscription/` implementing `IAuditableRequest`.
  - Exposed `POST /api/subscription/cancel` in `SubscriptionController.cs` protected by `[RequireTenant(TenantRoles.Admin)]`.
  - Sets `CancelAtPeriodEnd = true` and `SubscriptionStatus = "canceled"` so workspaces maintain benefits until current billing period expiration.
  - Added optional immediate downgrade support to `PlanTier.Free` resetting quotas to Starter thresholds.
- [x] **Subscription Reactivation / Resume Pipeline**:
  - Implemented `ReactivateSubscriptionCommand` and `ReactivateSubscriptionCommandHandler` in `server/Modules/Tenants/Application/Subscription/Commands/ReactivateSubscription/`.
  - Exposed `POST /api/subscription/reactivate` allowing tenants to resume recurring renewals at any point before period end.
- [x] **Fixed BFLA Downgrade Self-Escalation Logic**:
  - Refined `UpdateTenantPlanTierCommandHandler` to permit downgrades from `Enterprise` to `Pro` or `Free`, and from `Pro` to `Free`, while strictly blocking unpaid upgrades to higher tiers.
- [x] **PayU-Native Billing Architecture & Complete Mock/Dead-Code Removal**:
  - Completely purged obsolete `CreateCustomerPortalSessionCommand`, `CreateCustomerPortalSessionCommandHandler`, `CustomerPortalResultDto`, and `POST /api/subscription/portal` from backend.
  - Removed dummy `SubscriptionPaymentMethodsComponent`, mock "Visa •••• 4242" cards, and fake "Add Payment Method" vault modal from client.
  - Replaced sidebar with authentic **PayU India Gateway & Processing** status card (PCI-DSS Level 1, 256-bit TLS, UPI, Netbanking, Cards, Zero-Card Storage per RBI guidelines).
  - Streamlined UI down to 4 focused, high-utility tabs: `Overview`, `Billing History`, `Invoices`, and `Settings`.
  - Modernized cancellation dialog with voluntary churn reason selectors ("Pricing / Budget", "Missing Features", "Temporary Pause", "Other") and zero data loss guarantees.
- [x] **Subscription Page Smooth Scrolling & Layout Stabilization**:
  - Eliminated component shaking and scroll stuttering caused by unbounded `transition-all` properties on cards and grid elements by adopting targeted `transition-colors` and `transition-[box-shadow,border-color]`.
  - Promoted cards, gradients, and watermark SVGs to GPU composite layers using `transform-gpu` and `isolate`, preventing CPU re-rasterization of shadows and blur filters during scroll ticks.
  - Standardized plan tier card borders to 1px across all tiers (replacing `border-2` on active plan with `ring-2 ring-purple-500/25`) to eliminate 1px subpixel box model layout shifts.
  - Configured native smooth scrolling and overscroll containment (`scroll-smooth overscroll-y-contain`) on the `<main>` scroll container and enhanced `.custom-scrollbar` with momentum scrolling and dark-mode track styling.
  - Migrated all five subscription components (`SubscriptionComponent`, `SubscriptionOverviewComponent`, `SubscriptionInvoicesComponent`, `SubscriptionSettingsComponent`, `SubscriptionModalsComponent`) to `ChangeDetectionStrategy.OnPush` to halt unnecessary Zone.js change detection sweeps on mouse and scroll events.

## ✅ Completed Multi-Currency Pricing Parity, Billing Cycle & PayU Gateway Alignment
- [x] **Authoritative Centralized Pricing Catalog (`TenantPlanPricingCatalog`)**:
  - Created centralized catalog in `server/Modules/Tenants/Domain/TenantPlanPricingCatalog.cs` governing 8 supported currencies (`INR`, `USD`, `EUR`, `GBP`, `CAD`, `AUD`, `JPY`, `SGD`).
  - Defined canonical monthly prices and automated 20% annual discount totals across all tiers and currencies.
  - Eliminated fragmented hardcoded price switches across `PayUPaymentService`, `GetTenantInvoicesQueryHandler`, and `DownloadInvoiceQueryHandler`.
- [x] **Persistent Workspace Currency Switching (`PUT /api/subscription/currency`)**:
  - Implemented `UpdateTenantCurrencyCommand`, `UpdateTenantCurrencyCommandHandler`, and `UpdateTenantCurrencyCommandValidator` in `server/Modules/Tenants/Application/Subscription/Commands/UpdateTenantCurrency/` implementing `IAuditableRequest`.
  - Added `[HttpPut("currency")]` endpoint in `SubscriptionController.cs` protected by `[RequireTenant(TenantRoles.Admin)]` and BFLA authorization.
  - Wired frontend `SubscriptionService.updateCurrency(code)` with toast alerts and usage re-evaluation, preventing UI currency resets on page reload.
- [x] **PayU Gateway International Currency Contract Alignment**:
  - Resolved critical gap where PayU defaulted to `INR` by explicitly injecting `["currency"] = normalizedCurrency.ToUpperInvariant()` into the hosted checkout form parameter dictionary.
  - Extended `CreateCheckoutSessionCommand` to accept `billingCycle` (`monthly` vs `annual`).
  - Encoded billing interval into transaction metadata `udf3` (`$"{normalizedCurrency}:{normalizedCycle}"`).
  - In payment callback verification, dynamically verified paid amount against the catalog and allocated `CurrentPeriodEndUtc = +1 Year` for annual plans and `+1 Month` for monthly plans.
- [x] **Invoicing & Downgrade Integrity Remediation**:
  - Fixed `GetTenantInvoicesQueryHandler` which generated synthetic paid invoices for `PlanTier.Free` tenants; Free tier now returns an empty invoice list (`[]`) with an elegant empty-state UI.
  - Fixed `DownloadInvoiceQueryHandler` fallback that previously forced non-EUR/GBP/USD currencies to INR.
  - Fixed `UpdateTenantPlanTierCommandHandler` to retain existing `plan.Currency` when calculating new templates and cleanly reset payment transaction IDs upon downgrade to Free.
- [x] **Frontend Transparent Pricing & Signal Alignment**:
  - Extended `CurrencyConfig` and `PlanTierDefinition` with annual billing totals, savings labels, and checkout amounts.
  - Upgraded `SubscriptionOverviewComponent` tier cards to show both monthly rates and total annual charges (e.g. `Billed annually at $468 / year (Save 20%)`).
  - Removed mock usage data overrides in `SubscriptionComponent.loadUsage()` that forced hardcoded document counts and active subscription flags.
  - Added comprehensive unit tests in `server/Normora.Architecture.Tests/SubscriptionPricingAndCurrencyTests.cs` verifying pricing matrix, symbol formatting, and command validation.
- [x] **Free Plan Invariants & Cancellation Prevention Remediation**:
  - Guarded backend `CancelSubscriptionCommandHandler` and `ReactivateSubscriptionCommandHandler` to reject cancellation/reactivation attempts on Free tier plans with `CannotCancelFreePlan` and `CannotReactivateFreePlan` exceptions.
  - Sanitized `GetTenantSubscriptionUsageQueryHandler` to guarantee `cancelAtPeriodEnd = false`, `subscriptionStatus = "free"`, and `currentPeriodEndUtc = null` for all Free tier workspaces.
  - Added centralized constants `CannotCancelFreePlan` and `CannotReactivateFreePlan` to `Normora.Shared.Constants.ApiMessages` and client `api-messages.ts`.
  - Conditionalized UI in `SubscriptionOverviewComponent`, `SubscriptionSettingsComponent`, and `SubscriptionModalsComponent` to eliminate all cancel buttons, danger zones, cancellation confirmation modals, and renewal countdowns when `isFreePlan()` evaluates to true.

## ✅ Completed Automated Recurring Billing, Standing Instructions (SI) & UPI AutoPay Integration
- [x] **PayU Standing Instructions & Mandate Generation**:
  - Extended `PayUPaymentService.CreatePaymentSessionAsync` to generate RBI-compliant Standing Instructions parameters (`si="1"`, `api_version="7"`, and serialized `si_details` JSON defining billing amount, currency, and cycle intervals).
  - Calculated cryptographic SHA-512 payment hash incorporating `si_details` into the request signature sequence.
- [x] **Mandate Token Capture & Database Persistence**:
  - Added `MandateToken` (`varchar(150)`) and `AutoRenewEnabled` (`boolean`) to `TenantPlan` entity, EF Core mapping (`TenantPlanConfiguration`), and database migration `20261117212000_AddMandateTokenAndAutoRenewToTenantPlans`.
  - In `PayUPaymentService.ProcessCallbackAsync`, extracted `authpayuid` and `mihpayid` on verified callback, persisted mandate tokens, and activated `AutoRenewEnabled = true`.
- [x] **Admin Auto-Renewal Management CQRS Operation**:
  - Implemented `ToggleAutoRenewCommand` and `ToggleAutoRenewCommandHandler` in `server/Modules/Tenants/Application/Subscription/Commands/ToggleAutoRenew/` implementing `IAuditableRequest`.
  - Exposed `POST /api/subscription/auto-renew` endpoint in `SubscriptionController.cs` protected by `[RequireTenant(TenantRoles.Admin)]` and BFLA authorization.
  - Guarded against enabling auto-renew without an active mandate token (`ApiMessages.AutoRenewNotAvailable`).
  - Updated cancellation and reactivation handlers: cancellation disables `AutoRenewEnabled = false`; reactivation restores auto-renew if a mandate token exists.
- [x] **Background Automated Renewal Pipeline (`Normora.Worker`)**:
  - Implemented `ProcessSubscriptionRenewalsCommand` and handler in `server/Modules/Tenants/Application/Subscription/Commands/ProcessSubscriptionRenewals/` querying due subscriptions with active mandates.
  - Implemented server-to-server recurring debit execution via PayU Post-Service API (`command: "si_transaction"`, `authpayuid`, and SHA-512 command hash) in `PayUPaymentService.ExecuteRecurringPaymentAsync`.
  - Registered hourly Hangfire recurring job `HangfireSubscriptionAutoRenewJob` in `Normora.Infrastructure` and scheduled on `Normora.Worker`.
  - On payment success: automatically extends `CurrentPeriodEndUtc`, generates official paid `TenantInvoice`, and logs audit trail.
  - On failure: sets `SubscriptionStatus = "past_due"`, records error metadata, and logs audit trail.
- [x] **Frontend Status & Control Integration**:
  - Added `autoRenewEnabled` and `hasMandate` to `SubscriptionUsageDto` and created `SubscriptionService.toggleAutoRenew(enabled)`.
  - Added live "Auto-Pay: On" / "Auto-Pay: Off" badge to `SubscriptionOverviewComponent` plan hero card.
  - Added dedicated "Auto-Renewal & Payment Mandate" management section with toggle controls and RBI e-mandate protection badge in `SubscriptionSettingsComponent`.

## ✅ Completed Migration to Fast UI (`@primecoderin/fast-ui-angular`)
- [x] **Removed Custom Legacy `@design-system` & External Primitives**:
  - Uninstalled `@radix-ng/primitives`, `@floating-ui/dom`, and `chart.js`; deleted `client/src/design-system/` and `@design-system` TypeScript path mappings.
  - Installed `@primecoderin/fast-ui-angular@^1.0.0` and `lucide` via npm with lockfile fidelity for containerized Docker builds.
- [x] **Global Provider, Dark Mode, Compact Density & Multi-Tenant Branding Integration**:
  - Configured `provideFastUi({ density: 'compact', ... })` in `app.config.ts`, imported `@primecoderin/fast-ui-angular/styles.css` in `styles.css` (with an integer `14px` desktop `html` base font size at `min-width: 768px`), and wrapped `app.html` in `<fast-design-system-provider [themeMode]="themeService.themeMode()" [theme]="brandingService.fastTheme()">`.
  - Eliminated Subscription page scroll shaking/jitter by removing split `transform-gpu` compositor promotion on individual overview cards, removing global `scroll-behavior: smooth` from `<main>` and `.custom-scrollbar` (retaining explicit smooth scrolling only for programmatic jumps), adding `overflow-x-hidden` + `[scrollbar-gutter:stable]` on workspace `<main>` scrollers, fixing the hero watermark `<fast-icon>` host positioning, and removing redundant `backdrop-blur-md` on flex-sibling desktop headers.
  - Synchronized `ThemeService` (`FastUiThemeService.setThemeMode`) and `TenantBrandingService` (luminance-aware `onPrimary` + `createTheme(...)` typography/sidenav token overrides alongside live `fastBranding` updates).
  - Replaced `DsToastService` with `FastUiToastService` across `App`, `apiInterceptor`, `WorkspaceRouteService`, layouts, and all feature components.
- [x] **Comprehensive Fast UI UX Elevation Across Shell, Auth, Billing, Employer & AI Chat**:
  - **Global Command Palette & Shell Polish**: Added `<fast-command-palette>` (`CommandPaletteComponent` + `CommandPaletteService`, bound to `Ctrl/Cmd + K` via `injectHotkeys`), `<fast-avatar>`, `<fast-tooltip>` collapsed rail hints, `<fast-kbd>` shortcuts, and Lucide SVG icons across `EmployerLayout` and `EmployeeLayout`.
  - **Untouched Views Migrated**: Converted `Login`, `OnboardingComponent`, `AcceptInviteComponent`, `AccessDeniedComponent`, and `ProfileComponent` to `<fast-result>`, `<fast-card>`, `<fast-form-text-field>`, `<fast-description-list>`, `<fast-icon-tile>`, `<fast-skeleton-card>`, and Lucide icons with unified light/dark theme parity.
  - **Employer Workflows**: Upgraded `DocumentListComponent` (`<fast-data-table>`, `<fast-timeline>` version history, `<fast-popconfirm>` delete), `Employees` (`<fast-data-table>`, `<fast-avatar>`, `<fast-dialog>`), `DepartmentListComponent` & `UserGroupListComponent` (`<fast-data-table>`, `<fast-avatar>`), `UserGroupAssignmentsComponent` (`<fast-transfer-list>`), `Dashboard` Answer Quality (`<fast-gauge-chart>`), `AuditLogsComponent` (`<fast-data-table>` + `<fast-description-list>` detail modal), `ChunkPreviewDrawerComponent` (`<fast-description-list>` metadata), and `SubscriptionOverviewComponent` / `SubscriptionInvoicesComponent` / `SubscriptionSettingsComponent` (`<fast-data-table>`, `<fast-switch-field>`, `<fast-text-field>`, `<fast-segmented-control>`).
  - **Conversations Workspace & A2UI Cards**: Upgraded `Conversations` to responsive `<fast-resizable-panels>`, `ConversationSidebarComponent` to `<fast-context-menu>` & `<fast-popconfirm>`, `ConversationChatComponent` to `<fast-progress-bar>` & `<fast-skeleton-card>`, `ChatInputBarComponent` / `CopilotInputComponent` to Lucide `<fast-button>` + `<fast-kbd>`, and all 3 A2UI cards (`HrEscalationCardComponent` -> `<fast-stepper>` + `<fast-description-list>`, `IntakeFormCardComponent` -> `@primecoderin/fast-ui-angular/forms`, `ExpenseSimulatorCardComponent` -> `<fast-segmented-control>` + `<fast-number-field>` + `<fast-slider>`, plus `createClipboard()` copy states).
- [x] **Enterprise SSR Public Marketing & Legal Site (`features/public/`)**:
  - Built shared `BrandMarkComponent` (`<app-brand-mark>`), replaced legacy Angular `client/public/favicon.ico` with a multi-size Normora `.ico`, added `client/public/favicon.svg` + theme-aware inline SVG `<link rel="icon">` in `client/src/index.html`, and introduced `FaviconService` to dynamically update the browser tab favicon on Light/Dark theme toggles and workspace primary color changes (while preserving explicit custom tenant favicon uploads).
  - Built shared `PublicFrameComponent` (sticky frosted header, light/dark toggle, session-aware `PublicSessionActionComponent`, slide-out `<fast-drawer>` mobile navigation, 4-column semantic footer) and interactive 5-chapter `HeroWalkthroughComponent` mirroring Normora's real dark-slate workspace shell, role-switched portals, and continuous business flow (`Upload & OCR`, `Scope RBAC`, `Cited RAG`, `Copilot A2UI`, `Versions & Audit`).
  - Added 7 dedicated server-rendered (`RenderMode.Server`) public routes with `PublicSeoService` meta tags and JSON-LD (`SoftwareApplication`, `HowTo`, `FAQPage`): `/` (`PublicLandingComponent`), `/how-it-works` (`PublicHowItWorksComponent`), `/features` (`PublicFeaturesComponent` with 6 tailored interactive preview cards and role capability matrix), `/faq` (`PublicFaqComponent`), `/contact` (`PublicContactComponent`), `/privacy-policy`, and `/terms-of-service` (`PublicLegalComponent`).
  - Updated `App` bootstrap so SSR and public marketing routes render immediately without blocking behind the client auth-check spinner while keeping BFF post-login workspace redirection intact.
- [x] **Component & UI/UX Upgrades Across Shared, Employer, and Employee Views**:
  - **Navigation & Shared UI**: Upgraded workspace switchers to declarative `<fast-menu>`, drawers/confirmations/alerts to `<fast-drawer>`, `<fast-dialog>`, `<fast-alert>`, KPI cards to `<fast-stat>`, empty states to `<fast-empty-state>`, and tooltips/badges/tags across chat bubbles, document lists, and Copilot panes.
  - **Employer Features**: Upgraded Dashboard analytics to pure-SVG `<fast-donut-chart>` and `<fast-line-chart>`, Documents & Upload modal to `<fast-segmented-control>`, `<fast-multi-select>`, `<fast-file-upload>` with live progress tracking, Department/User Group modals to `@primecoderin/fast-ui-angular/forms` + filterable assignment checklists (`<fast-checkbox-box>`), Employees & Audit Logs to 1-based `<fast-pagination>`, `<fast-select-field>`, and `<fast-code-snippet>`, Branding to `<fast-color-picker>` swatches & `<fast-breadcrumbs>`, and Subscription billing modals/quotas to `<fast-dialog>` & `<fast-progress-bar>`.
  - **Employee Features**: Upgraded conversations sidebar, chat header, shared snapshot view, and saved answers export dropdowns (`<fast-menu>`) to Fast UI components.

## ✅ Completed Full Angular Client Code Review, SOLID/SRP Refactoring & Security/UX Hardening
- [x] **Eliminated God Files & Enforced SRP/DRY Across the Client**:
  - Split `public-content.ts` (684 lines) into typed domain modules (`public-content.types.ts`, `landing-content.ts`, `product-pages-content.ts`, `support-legal-content.ts`) and split `HeroWalkthroughComponent` (793 lines) into `HeroWalkthroughScenesComponent` + `HeroWalkthroughComponent`.
  - Decomposed `SubscriptionComponent` (621 lines) + `SubscriptionOverviewComponent` (590 lines) by introducing `SubscriptionFacadeService`, `SubscriptionTierGridComponent`, and `SubscriptionSidebarComponent`.
  - Split `ChatMessageBubbleComponent` (465 lines) by extracting `ChatActionCardComponent` for A2UI & human-in-the-loop approval handling.
  - Extracted shared DRY layout components (`WorkspaceSwitcherComponent`, `WorkspaceTopbarComponent`, `PendingInvitationsBannerComponent`) used by both `EmployerLayout` and `EmployeeLayout`.
  - Extracted pure shared utilities (`core/utils/format.utils.ts`, `download.utils.ts`, `workspace-navigation.utils.ts`, `conversation-stream.reducer.ts`) eliminating duplicate SSE reducers between `CopilotService` and `Conversations`, duplicate byte/percent/initials formatters, and duplicate blob downloads; removed dead files (`root.guard.ts`, `ask.service.ts`, unrouted `features/auth/login/`, empty `.css` stubs).
- [x] **Zero PrimeIcons, Zero Explicit `any`, Zero Magic Strings**:
  - Migrated every remaining legacy `<i class="pi pi-*">` icon across Branding, Dashboard, ChatMessageBubble, CopilotSidebar, CopilotContextService, Conversations, SharedConversation, SavedAnswers, and SubscriptionRedirect to Lucide SVG `<fast-icon>` / `<fast-spinner>`, and removed `@import "primeicons/primeicons.css";` from `styles.css`.
  - Eliminated all explicit `any` types across non-spec client TypeScript files and centralized all user-facing toasts/errors (`ApiMessages`) and storage keys (`StorageKeys`).
- [x] **Critical Security, Reliability, SSR & UX Bug Fixes**:
  - **Security & BFLA/XSS Hardening**: Hardened `MarkdownSanitizerService` (SSR-safe fallback, blocked `img/iframe/form/svg/math` tags, forced `rel="noopener noreferrer"` on external links), neutralized spreadsheet formula injection (`escapeCsvCell`), validated HTTPS/localhost payment form URLs in `SubscriptionService`, gated chat document attachments to workspace admins (`isAdminRole`), and prevented admin route leaks on personal workspaces.
  - **Streaming & Realtime Reliability**: Added `AbortController` cancellation and active-thread guards in `ConversationStreamService`, `CopilotService`, and `Conversations`; fixed duplicate assistant bubble creation on `onCitations`; wired `state_snapshot` syncing and SignalR `onreconnected` tenant re-joins with `X-CSRF: 1`.
  - **UI/UX & Fast UI Contract Fixes**: Fixed Conversations opening a fullscreen Copilot overlay on init and wired `?conversationId` deep-linking from Saved Answers; moved `ChunkPreviewDrawerComponent` outside Copilot's transformed `<aside>`; converted `ConversationSidebarComponent` inputs to signals and fixed `FastPopconfirmComponent` click propagation; fixed `aria-label`/`aria-expanded` Fast UI aliases; fixed over-quota storage formatting (`Math.max(0, ...)`), Branding ObjectURL leaks & Light/Dark preview isolation, reactive form validation on Billing Settings, and dark-mode `.prose-normora` contrast.
  - **Testing**: Added Vitest suites (`format.utils.spec.ts`, `conversation-stream.reducer.spec.ts`) alongside existing specs.

## ✅ Completed Upgrade to `@primecoderin/fast-ui-angular` v1.2.1
- [x] **Package Upgrade**: Upgraded `@primecoderin/fast-ui-angular` from `^1.0.0` to `^1.2.1` in `client/package.json` and `client/package-lock.json` (15 granular APF entries, WCAG AA hardening, and opt-in icon registry).
- [x] **Canonical v1.1/v1.2 API Migration**:
  - Registered `icons: FAST_ICONS` inside `provideFastUi(...)` in `client/src/app/app.config.ts` so all string shorthand icons (`icon="check"`, `icon="delete"`, `icon="filter"`, etc.) resolve seamlessly under the new opt-in `FAST_ICON_REGISTRY`.
  - Migrated all 15 `FastUiToastService` imports and injections to `FastToastService`.
  - Migrated all 29 `<fast-button>` and `<fast-data-table>` `[isLoading]` bindings across employer, employee, auth, onboarding, and shared components to the canonical `[loading]` input.
- [x] **Fast UI v1.2.1 UX Upgrades Across AI Chat, Data Tables, Directives & Public Shell**:
  - **AI Chat & Audit Inspection (`/ai`)**: Upgraded autonomous tool execution chips in `ChatMessageBubbleComponent` to collapsible `<fast-trace>` accordions with native streaming pulse caret; upgraded `SharedConversationComponent` to `<fast-message-bubble>`; upgraded Audit Logs metadata inspection from `<fast-code-snippet>` to `<fast-code-block>` (line numbers, wrap toggle, filename header, accessible copy).
  - **Enterprise DLP Watermarking & Public Navigation (`/data`)**: Added subtle `<fast-watermark>` overlays to `ChunkPreviewDrawerComponent` (workspace + user email) and `SharedConversationComponent` (workspace + `"Read-Only Snapshot"`), and added `<fast-back-to-top>` to `PublicFrameComponent`.
  - **Enterprise Data Tables (`/data`)**: Enabled Shift+Click `multiSort`, formula-safe built-in `exportable` CSV export (`sanitizeCsvValue`), and sticky `pinned: 'end'` action columns across `DocumentListComponent`, `DepartmentListComponent`, `UserGroupListComponent`, `SubscriptionInvoicesComponent`, `Employees`, and `AuditLogsComponent`.
  - **Zero-Bloat Directives (`/directives`)**: Added XSS-safe `[fastHighlight]` search match highlighting across Conversations sidebar, Copilot history, Documents, Employees, Departments, User Groups, and Audit Logs; added `[fastAutoFocus]` to modal primary inputs and `[fastKeyFilter]` (`/[a-z0-9-]/`) to the onboarding workspace slug input.
