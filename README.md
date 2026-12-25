# 🚀 Normora

<div align="center">
  <img src="https://img.shields.io/badge/.NET-10.0-512BD4?logo=dotnet&logoColor=white" alt=".NET 10" />
  <img src="https://img.shields.io/badge/Angular-22.1-DD0031?logo=angular&logoColor=white" alt="Angular" />
  <img src="https://img.shields.io/badge/CopilotKit-Angular_22-6366F1?logo=angular&logoColor=white" alt="CopilotKit" />
  <img src="https://img.shields.io/badge/PostgreSQL-15_+_pgvector-336791?logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Keycloak-24.0-0096D6?logo=keycloak&logoColor=white" alt="Keycloak" />
  <img src="https://img.shields.io/badge/MinIO-S3_Storage-C72C48?logo=minio&logoColor=white" alt="MinIO" />
  <img src="https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white" alt="Docker" />
  <img src="https://img.shields.io/badge/Google_Gemini-Flash-8E75B2?logo=google-gemini&logoColor=white" alt="Google Gemini" />
  <img src="https://img.shields.io/badge/Duende_BFF-Cookie_Session-000000?logo=csharp&logoColor=white" alt="Duende BFF" />
  <img src="https://img.shields.io/badge/EF_Core-10.0-512BD4?logo=nuget&logoColor=white" alt="Entity Framework Core" />
  <img src="https://img.shields.io/badge/OpenTelemetry-Tracing_&_Metrics-000000?logo=opentelemetry&logoColor=white" alt="OpenTelemetry" />
  <img src="https://img.shields.io/badge/License-Proprietary_&_Source--Available-red" alt="License: Proprietary" />
</div>
<br>

<div align="center">
  <img src="./docs/hero.png" alt="Normora Dashboard Highlight" width="100%" style="border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);" />
</div>
<br>

> [!IMPORTANT]
> **Proprietary & Source-Available Codebase (All Rights Reserved)**
> Normora is published publicly strictly for educational review, architectural assessment, and portfolio evaluation. 
> **Commercial exploitation, SaaS hosting, unauthorized redistribution, white-labeling, or public duplicate cloning is strictly prohibited.** 
> For full legal terms, see the [LICENSE](./LICENSE) file.

**Normora** is an enterprise-grade, multi-tenant knowledge management and conversational AI platform. Architected as a **.NET 10 Modular Monolith** coupled with an **Angular 22 SPA**, Normora enables organizations to securely ingest company policies, compartmentalize access via departmental RBAC, and converse with grounded AI agents using hybrid semantic retrieval and autonomous tool calling.

---

## 🏗️ System Architecture

Normora enforces a strict **Modular Monolith** boundary on the backend, complete **DbContext encapsulation**, and the **Backend-For-Frontend (BFF)** pattern for browser token immunity.

```mermaid
flowchart TD
    subgraph Client ["Client Tier (Browser)"]
        SPA["Angular 22 SPA<br/>(Signals, Fast UI, Tailwind v4)"]
    end

    subgraph Host ["API & BFF Host (Normora.Api)"]
        BFF["Duende BFF Middleware<br/>(HttpOnly, SameSite=Strict Cookies)"]
        TRM["TenantResolutionMiddleware<br/>(Cached Slug & RBAC Resolution)"]
        Scalar["Scalar API Documentation<br/>(/scalar or /scalar/v1)"]
    end

    subgraph Modules ["Modular Monolith Bounded Contexts (server/Modules/)"]
        subgraph TenantsMod ["Tenants Module"]
            T_API["Tenants API"]
            T_CQRS["CQRS: Memberships, Roles,<br/>Branding, Subscriptions (PayU)"]
            T_DB[("TenantsDbContext<br/>schema: tenants")]
        end

        subgraph DocsMod ["Documents Module"]
            D_API["Documents API & McpController"]
            D_CQRS["CQRS: Upload Outbox, Ingestion,<br/>Hybrid Retrieval, Domain Contracts"]
            D_DB[("DocumentsDbContext<br/>schema: documents<br/>pgvector HNSW")]
        end

        subgraph ConvsMod ["Conversations Module"]
            C_API["Conversations API"]
            C_CQRS["CQRS: Multi-Turn RAG,<br/>Agent Tools, SSE Streaming"]
            C_DB[("ConversationsDbContext<br/>schema: conversations")]
        end
    end

    subgraph InfraLib ["Host & Provider Infrastructure (Normora.Infrastructure)"]
        INF_PROV["External Provider Adapters<br/>(MinIO Storage, Gemini AI / Multimodal OCR)"]
        INF_HOST["Shared Host Infrastructure<br/>(Redis Cache, Telemetry, SignalR Hubs, Outbox Dispatcher)"]
    end

    subgraph WorkerHost ["Background Worker (Normora.Worker)"]
        HF["Hangfire Processing Host<br/>(Outbox Ingestion, Chunking, Embeddings, Purge)"]
    end

    subgraph Infrastructure ["External Services"]
        PG[("PostgreSQL 15 + pgvector")]
        KC["Keycloak 24 (OIDC / OAuth2)"]
        S3["MinIO (S3 Object Storage)"]
        RD[("Redis Distributed Cache")]
        GEM["Google Gemini API (Flash Vision, OCR & Embeddings)"]
    end

    SPA <-->|Secure Cookies / SSE / WS| Host
    Host -->|Decentralized Routing| Modules
    Host --> InfraLib
    WorkerHost --> InfraLib
    TenantsMod <-->|MediatR Contracts| DocsMod
    DocsMod <-->|MediatR Contracts| ConvsMod
    T_DB & D_DB & C_DB --> PG
    WorkerHost -->|Background Ingestion| PG
    InfraLib --> S3 & GEM & RD
    Host -->|OIDC Backchannel| KC
```

---

## 🌟 Core Architectural Principles

- **100% Modular Monolith Encapsulation**: Each module (`Tenants`, `Documents`, `Conversations`) encapsulates its own domain entities, CQRS slices, and private `DbContext`. API controllers, middleware, and other modules never directly reference another module's `DbContext`. Cross-module communication strictly traverses MediatR request/query contracts in `Normora.Shared.Contracts.*`.
- **Decoupled Background Worker (`Normora.Worker`)**: Background Hangfire workloads run in an independent generic host process that references `Normora.Infrastructure` instead of the API BFF host, preventing host coupling and deployment friction.
- **External Provider Pattern & `Microsoft.Extensions.AI`**: Business modules are 100% free of external vendor SDKs (no `Minio` packages or vendor client libraries). Modules declare domain contracts (`IDocumentStorageService`, `ITextGenerationService`, `ITextEmbeddingService`, `IDocumentTextExtractor`), while swappable third-party implementations reside in `server/Normora.Infrastructure/Providers/` (`Storage/`, `Gemini/`, `DocumentExtraction/`) wired via dedicated `ProviderServiceExtensions`. Exposes official `Microsoft.Extensions.AI` abstractions (`IChatClient`, `IEmbeddingGenerator`) for provider-neutral AI orchestration.
- **Transactional Outbox for Document Ingestion**: Document uploads commit file metadata, document version, and a `DocumentProcessingOutboxMessage` within a single database transaction, backed by immediate wakeup and recurring Hangfire recovery dispatch to guarantee zero data loss.
- **Zero-Trust Security (BOLA & BFLA Mitigation)**:
  - **BOLA**: Resource enumeration is prevented by catching missing or unauthorized object access and returning generic 404 responses (`BolaException`).
  - **BFLA**: Unauthorized functional actions are blocked globally with 403 Forbidden envelopes (`BflaException`).
  - **Dynamic Multitenant Query Filters**: All database queries are automatically filtered by `TenantId` via EF Core global query filters dynamically bound to the DbContext's tenant context.
- **Backend-For-Frontend (BFF) Pattern**: Browser clients never receive, handle, or store access/refresh tokens. Sessions are anchored by encrypted `HttpOnly`, `SameSite=Strict`, `Secure` cookies with anti-CSRF protection via Duende BFF.
- **Conversational RAG with 100% Domain Action Tool Coverage & MCP**:
  - **Comprehensive 19-Tool Agentic Inventory**: AI agents can inspect, execute, or escalate actions across all modules via `IAgentToolRegistry`:
    - *Tenants*: `workspace_list_departments`, `workspace_create_department`, `workspace_list_employees`, `workspace_invite_employee`, `workspace_list_user_groups`, `workspace_create_user_group`, `workspace_get_dashboard_summary`, `workspace_get_audit_logs`.
    - *Documents*: `documents_search`, `documents_list`, `documents_get_metrics`, and `documents_delete` (server-enforced HITL approval).
    - *Conversations*: `saved_answers_list`, `saved_answers_save`, `conversations_list`, `suggestions_get_popular`, `calculate_policy_limit`, `escalate_hr_inquiry`, and `workspace_request_form`.
  - **Server-Enforced Human-In-The-Loop (HITL) Approvals**: Two-phase authorization model for destructive actions. Intercepts execution, records `PendingApproval` in PostgreSQL with 15-minute TTL, streams an interactive A2UI confirmation card, and completes execution via `ApprovalsController` upon explicit user consent.
  - **Dynamic Missing-Parameter Intake Forms**: When agent tools require additional inputs, `workspace_request_form` dynamically streams an `intake_form_card` rendered by Angular Reactive Forms to collect missing parameters inline.
  - **Reactive State Synchronization (`dataVersion`)**: Tracks monotonic workspace versions per tenant via `IWorkspaceStateSynchronizer`. State mutations broadcast over SignalR and SSE streams, triggering Angular `effect()` observers to automatically reload employer management tables without page reloads.
  - **Markdown-Aware Chunking & Batch Embeddings**: `DocumentChunker` tracks Markdown heading hierarchy (`#`, `##`, `###`), preserves tables atomically, and prepends section breadcrumbs. Ingestion leverages Gemini's native `batchEmbedContents` API (up to 100 chunks/call) to eliminate single-roundtrip latency.
  - **Hybrid Search**: Combines pgvector cosine similarity (HNSW index) with full-text keyword search using Reciprocal Rank Fusion (RRF).
  - **Model Context Protocol (MCP)**: Implements standard JSON-RPC 2.0 MCP endpoints (`/api/mcp`) exposing corporate knowledge resources and tools to external AI agent frameworks.
- **Agentic Workplace Intelligence (CopilotKit, Microsoft Agent Framework AG-UI & A2UI)**:
  - **Unified Copilot Workstation**: Dock & Expand architecture unifying the dual chat interfaces into an omnipresent assistant (`Ctrl+J` / `Cmd+J`) featuring threaded conversation history, client-side search, and seamless sidebar integration.
  - **Live Autonomous Tool Lifecycle Chips**: Real-time streaming (`tool_started`, `tool_finished`) displaying active tool execution badges and completion summaries.
  - **Interactive A2UI Action Cards & Simulators**: Dynamic generative UI components in chat:
    - `ExpenseSimulatorCardComponent` (`policy_limit_card`): Interactive trip calculator with location tiers, hotel night steppers, and real-time total allowance estimation.
    - `HrEscalationCardComponent` (`hr_escalation_card`): Interactive 3-stage visual progress timeline (`Dispatched ➔ Under Review ➔ Resolution`), inquiry reference hashing, and one-click clipboard copying.
  - **Agent UI Actuation & Co-Browsing**: Programmatic routing (`navigateActuation`) and modal triggers (`modalActuation`), alongside clickable citation badges opening `ChunkPreviewDrawerComponent` with markdown rendering and one-click `Locate in Documents` co-browsing.
  - **Multi-Agent Mesh Persona Switching**: Dynamically adapts agent personas directly in the Copilot interface (`All-Rounder`, `HR & People Ops`, `Finance & Travel`, `IT & Security`), reconfiguring contextual suggestions and framing conversational prompts with domain-specialized personas.
  - **AG-UI Protocol Hosting**: Native AG-UI endpoint (`/api/copilotkit`) hosted via `Microsoft.Agents.AI.Hosting.AGUI.AspNetCore` with BFF authentication and anti-CSRF protection.
  - **`NormoraWorkplaceAgent`**: Microsoft Agent Framework (`AIAgent`) implementation executing MediatR conversational RAG pipelines with real-time SSE token streaming.
  - **Caller Session Isolation**: `NormoraAgentIsolationKeyProvider` enforces `{TenantId}:{ExternalUserId}` session partitioning, preventing cross-tenant thread leaks.
- **Provider-Neutral Abstractions**: Domain models reference neutral interfaces for payment processing (`IPaymentService`), transactional emails (`IEmailSender`), and external identity (`ExternalUserId` mapping OIDC subjects), completely decoupling business logic from third-party vendors.
- **High-Performance Distributed Caching**: Multi-tenant resolution, role checks, and branding lookups are cached in Redis with short sliding expirations (30s–5m), eliminating redundant database queries per HTTP request while ensuring immediate revocation propagation.

---

## 📚 Documentation Index

| Category | Guide | Description |
|---|---|---|
| **Architecture & System Design** | [**Backend Architecture**](./docs/architecture.md) | Deep dive into modular boundaries, CQRS folder-per-operation rules, MediatR pipeline behaviors, and parameterless entity configs. |
| | [**Conversational RAG Architecture**](./docs/conversational_rag_architecture.md) | Technical blueprint for query rewriting, token budgeting, candidate reranking, SSE streaming, and MCP tool execution. |
| | [**How Normora Works**](./docs/how_normora_works.md) | Visual explanation of document sharing, User Group isolation, and departmental RAG security boundaries. |
| **Developer Onboarding** | [**Getting Started & Setup**](./docs/getting_started.md) | Zero-friction local setup guide, Docker Compose topology, environment variables, and pre-seeded test accounts. |
| | [**Backend Onboarding & .NET Course**](./docs/backend_onboarding.md) | Crash course for engineers transitioning from Node.js, Go, or Python to modern .NET 10 CQRS development. |
| | [**Frontend Onboarding Guide**](./docs/frontend_onboarding.md) | Angular 22 architecture, reactive Signals state management, path-based routing, and `@primecoderin/fast-ui-angular` / Tailwind v4 styling. |
| | [**Frontend Client README**](./client/README.md) | Client-specific setup, Vitest test execution, and directory breakdown. |
| **Contracts, Schema & Security** | [**API Endpoints Catalog**](./docs/api_endpoints.md) | Complete REST & RPC catalog, envelope formats, MCP methods, and authorization rules. |
| | [**Database Schema & Relationships**](./docs/database_schema.md) | PostgreSQL schemas (`tenants`, `documents`, `conversations`), pgvector HNSW indexes, and soft-delete filters. |
| | [**Security Headers & Hardening**](./docs/security_headers.md) | Defense-in-depth specifications: CSP, HSTS, frame protection, anti-CSRF, and cookie session security. |
| | [**Configuration Reference**](./docs/configuration.md) | Strongly-typed Options pattern, startup validation (`ValidateOnStart`), and environment variable overrides. |
| **Governance & Security** | [**Progress Tracker**](./progress_tracker.md) | Authoritative roadmap and changelog tracking completed phases (Phases 1–28) and upcoming milestones. |
| | [**Agent Coding Guidelines**](./AGENTS.md) | Strict engineering rules, architectural conventions, and coding patterns enforced across the repository. |
| | [**Security Policy**](./SECURITY.md) | Responsible vulnerability disclosure program, reporting channels, and research boundaries. |
| | [**Legal & DMCA Guide**](./docs/LEGAL_AND_DMCA.md) | Copyright protection, commercial restrictions, and ready-to-use DMCA takedown notice template. |

---

## ⚡ Quick Start

### 1. Launch Stack via Docker Compose
Starting the complete ecosystem locally is fully automated:

```powershell
.\start.ps1
```
*(The script provisions `.env` with secure defaults, pulls container images, runs database migrations, and boots the API, worker, and Angular client).*

> [!IMPORTANT]
> **API Keys Required for AI & Notifications:**
> - **Google Gemini API Key**: Set `GEMINI_API_KEY` in `.env` to enable Conversational AI, RAG embeddings, and tool calling.
> - **Resend Email API Key**: Set `RESEND_API_KEY` in `.env` to send invitation and escalation emails.

### 2. Graceful Shutdown
To stop all containers without losing data volumes:
```powershell
.\stop.ps1
```

---

## 🌐 Local Access Points

| Service | Local URL | Default Credentials / Purpose |
|---|---|---|
| **Client Application (Angular)** | `http://localhost:4200` | Main user and employer web portal |
| **Backend API (.NET 10)** | `http://localhost:5000` | REST API, BFF endpoints, SignalR hubs |
| **API Documentation (Scalar)** | `http://localhost:5000/scalar/v1` (or `/scalar`) | Interactive OpenAPI / Scalar documentation |
| **Keycloak Admin Console** | `http://localhost:8080` | `admin` / `admin` (IAM realm management) |
| **MinIO Console** | `http://localhost:9001` | `minioadmin` / `minioadmin` (S3 object browser) |
| **pgAdmin (PostgreSQL UI)** | `http://localhost:5050` | `admin@normora.local` / `admin` |
| **Hangfire Dashboard** | `http://localhost:5000/hangfire` | Background job execution and retry monitor |

---

## ⚖️ Intellectual Property & Licensing

Copyright © 2026 **Sanjeev Kumar**. All rights reserved.

This codebase is **proprietary and source-available**. It is published publicly on GitHub strictly for educational review, architectural assessment, and portfolio evaluation.

- 🚫 **No Commercial Use:** Running, deploying, or monetizing this codebase or its architectural design in any commercial or revenue-generating capacity without a commercial license is strictly prohibited.
- 🚫 **No SaaS or Managed Service Hosting:** Hosting this platform or any derivative work as a multi-tenant or single-tenant cloud service is not permitted.
- 🚫 **No Unauthorized Duplication or Cloning:** Mirroring, white-labeling, redistributing, or publishing duplicate forks/clones for non-contributory or competing purposes constitutes copyright infringement.

For commercial licensing, enterprise deployment rights, or partnership inquiries, please refer to the [LICENSE](./LICENSE) or contact **Sanjeev Kumar** directly at `sanjeev2856@gmail.com`.

