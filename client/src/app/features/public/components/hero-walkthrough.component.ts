import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  PLATFORM_ID,
  computed,
  inject,
  signal,
} from '@angular/core';
import {
  FastButtonComponent,
  FastIconComponent,
  FastProgressBarComponent,
  FastStatusBadgeComponent,
  FastTagComponent,
} from '@primecoderin/fast-ui-angular';
import {
  ArrowRight,
  Bookmark,
  Building2,
  CircleCheck,
  Clock,
  FileText,
  Home,
  Lock,
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
  ScanLine,
  Search,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Upload,
  User,
  Users,
  Wallet,
} from 'lucide';
import { BrandMarkComponent } from '@shared/components/brand-mark/brand-mark.component';
import { PUBLIC_CONTENT, WalkthroughScene } from '../data/public-content';

const SCENE_MS = 5200;
const TICK_MS = 50;

/**
 * Interactive 5-chapter product walkthrough faithfully mirroring Normora's real workspace shell
 * (dark slate-950 sidebar, workspace switcher pill, topbar with Quick jump Ctrl+K & Ask Copilot Ctrl+J)
 * and end-to-end business lifecycle: Upload & OCR -> RBAC Transfer List -> Cited RAG + Preview Drawer
 * -> Copilot Personas + Expense Simulator A2UI -> Document Versioning + Outdated Warning + Audit Log.
 */
@Component({
  selector: 'app-hero-walkthrough',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FastButtonComponent,
    FastIconComponent,
    FastProgressBarComponent,
    FastStatusBadgeComponent,
    FastTagComponent,
    BrandMarkComponent,
  ],
  template: `
    <div class="w-full min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 text-left shadow-xl shadow-slate-200/60 dark:shadow-black/40">
      <!-- Browser Frame Bar -->
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-950 px-3 py-2 sm:px-4">
        <div class="flex min-w-0 items-center gap-2">
          <div class="flex shrink-0 items-center gap-1.5" aria-hidden="true">
            <span class="size-2.5 rounded-full bg-rose-400/80"></span>
            <span class="size-2.5 rounded-full bg-amber-400/80"></span>
            <span class="size-2.5 rounded-full bg-emerald-400/80"></span>
          </div>
          <span class="ml-1 truncate font-mono text-[10px] text-slate-500 dark:text-slate-400">
            {{ currentUrl() }}
          </span>
        </div>
        <span class="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-primary-700 dark:text-primary-300">
          <span
            class="size-1.5 rounded-full bg-primary-500"
            [class.animate-pulse]="playing()"
            aria-hidden="true"
          ></span>
          <span>{{ walkthrough.liveBadge }}</span>
        </span>
      </div>

      <!-- Authentic Normora App Shell (Dark Slate-950 Sidebar + Topbar + Live View) -->
      <div class="flex min-h-82 bg-slate-50 dark:bg-slate-950">
        <!-- Real Normora Dark Sidebar -->
        <aside class="hidden w-38 flex-none flex-col border-r border-white/10 bg-slate-950 p-2.5 text-white sm:flex">
          <!-- Brand Logo -->
          <div class="flex items-center gap-2 px-1 py-1">
            <app-brand-mark sizeClass="size-6" />
            <div class="min-w-0">
              <div class="truncate text-[11px] font-extrabold leading-tight text-white">Normora</div>
              <div class="truncate text-[9px] text-slate-400">{{ activeScene().sidebarRole }}</div>
            </div>
          </div>

          <!-- Workspace Switcher Pill -->
          <div class="my-2.5 flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 p-1.5">
            <div class="flex size-6 shrink-0 items-center justify-center rounded-md border border-primary-500/30 bg-primary-500/20 text-primary-400">
              <fast-icon [icon]="buildingIcon" className="w-3 h-3" />
            </div>
            <div class="min-w-0 flex-1">
              <div class="truncate text-[10px] font-semibold text-white">Acme Corp</div>
              <div class="truncate text-[9px] text-slate-400">{{ activeScene().workspaceRole }}</div>
            </div>
          </div>

          <!-- Role-Aware Nav Items -->
          <nav class="flex-1 space-y-0.5" aria-label="Walkthrough workspace navigation">
            @for (item of visibleSidebarItems(); track item.key) {
              <div
                class="flex items-center gap-2 rounded-md border-l-2 px-2 py-1.5 text-[10px] transition-colors"
                [class.border-l-primary-500]="activeScene().sidebarActive === item.key"
                [class.bg-primary-500/15]="activeScene().sidebarActive === item.key"
                [class.font-semibold]="activeScene().sidebarActive === item.key"
                [class.text-white]="activeScene().sidebarActive === item.key"
                [class.border-l-transparent]="activeScene().sidebarActive !== item.key"
                [class.text-slate-400]="activeScene().sidebarActive !== item.key"
              >
                <fast-icon [icon]="item.icon" className="w-3 h-3 shrink-0" />
                <span class="truncate">{{ item.label }}</span>
              </div>
            }
          </nav>

          <!-- Sidebar Bottom User Pill -->
          <div class="mt-2 flex items-center gap-2 border-t border-white/10 pt-2 px-1">
            <span class="flex size-5 shrink-0 items-center justify-center rounded-md bg-primary-600 text-[9px] font-bold text-white">
              {{ activeScene().workspaceRole === 'Admin' ? 'PN' : 'AK' }}
            </span>
            <div class="min-w-0">
              <div class="truncate text-[9px] font-semibold text-white">
                {{ activeScene().workspaceRole === 'Admin' ? 'Priya Nair' : 'Aarav Kumar' }}
              </div>
              <div class="truncate text-[8px] text-slate-400">{{ activeScene().workspaceRole }}</div>
            </div>
          </div>
        </aside>

        <!-- Main Workspace Pane -->
        <div class="flex min-w-0 flex-1 flex-col">
          <!-- Real Normora Top Header Bar -->
          <div class="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 bg-white/85 dark:bg-slate-900/90 px-3 py-2">
            <div class="flex min-w-0 items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400">
              <fast-icon [icon]="buildingIcon" className="w-3 h-3 shrink-0 text-slate-400" />
              <span class="truncate font-bold text-slate-800 dark:text-slate-200">Acme Corp</span>
              <span>/</span>
              <span class="truncate font-semibold text-primary-600 dark:text-primary-400">{{ activeScene().portalLabel }}</span>
            </div>

            <div class="flex shrink-0 items-center gap-1.5">
              <span class="hidden items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800 px-1.5 py-0.5 text-[9px] text-slate-500 dark:text-slate-300 md:inline-flex">
                <fast-icon [icon]="searchIcon" className="w-2.5 h-2.5" />
                <span>Ctrl+K</span>
              </span>
              <span class="inline-flex items-center gap-1 rounded-md bg-linear-to-r from-primary-600 via-indigo-600 to-purple-600 px-2 py-0.5 text-[9px] font-semibold text-white shadow-xs">
                <fast-icon [icon]="sparklesIcon" className="w-2.5 h-2.5" />
                <span>Ask Copilot</span>
              </span>
            </div>
          </div>

          <!-- Scene Content matching REAL Normora feature views -->
          <div class="flex flex-1 flex-col justify-between p-3 sm:p-3.5">
            @switch (activeScene().id) {
              <!-- CHAPTER 01: Real Documents Screen (Upload + SignalR Ingestion) -->
              @case ('upload') {
                <div class="space-y-2.5">
                  <div class="flex items-center justify-between gap-2">
                    <div>
                      <p class="m-0 text-[9px] font-extrabold uppercase tracking-wider text-primary-600 dark:text-primary-400">Knowledge base</p>
                      <h3 class="m-0 text-sm font-bold text-slate-900 dark:text-white">Documents</h3>
                    </div>
                    <span class="inline-flex items-center gap-1 rounded-md bg-primary-600 px-2 py-1 text-[10px] font-semibold text-white">
                      <fast-icon [icon]="uploadIcon" className="w-3 h-3" />
                      <span>Upload</span>
                    </span>
                  </div>

                  <!-- Stat Pills matching documents.html -->
                  <div class="grid grid-cols-3 gap-2">
                    <div class="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1.5">
                      <span class="block text-[9px] font-medium text-slate-400">Total</span>
                      <span class="text-sm font-bold text-slate-900 dark:text-white tabular-nums">42</span>
                    </div>
                    <div class="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1.5">
                      <span class="block text-[9px] font-medium text-slate-400">Ready</span>
                      <span class="text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{{ phase() === 2 ? 42 : 41 }}</span>
                    </div>
                    <div class="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1.5">
                      <span class="block text-[9px] font-medium text-slate-400">Processing</span>
                      <span class="text-sm font-bold text-blue-600 dark:text-blue-400 tabular-nums">{{ phase() === 2 ? 0 : 1 }}</span>
                    </div>
                  </div>

                  <!-- Document Table Rows -->
                  <div class="overflow-hidden rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
                    <!-- Active Uploading / Indexing Row -->
                    <div class="relative p-2.5">
                      @if (phase() === 1) {
                        <div aria-hidden="true" class="pointer-events-none absolute inset-x-0 top-1/2 h-0.5 bg-primary-500/70 shadow-[0_0_10px_rgba(79,70,229,0.6)]"></div>
                      }
                      <div class="flex items-center justify-between gap-2">
                        <div class="flex min-w-0 items-center gap-2">
                          <span class="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400">
                            <fast-icon [icon]="phase() === 1 ? scanLineIcon : fileTextIcon" className="w-3.5 h-3.5" />
                          </span>
                          <div class="min-w-0">
                            <div class="truncate text-xs font-semibold text-slate-900 dark:text-white">Leave_Policy_2026.pdf</div>
                            <div class="mt-0.5 flex items-center gap-1">
                              <fast-tag tone="brand" size="small">People &amp; HR</fast-tag>
                              <span class="text-[9px] text-slate-400">v1 · 12 pages</span>
                            </div>
                          </div>
                        </div>
                        <fast-status-badge
                          size="small"
                          [tone]="phase() === 2 ? 'success' : phase() === 1 ? 'info' : 'neutral'"
                          [label]="phase() === 2 ? 'Ready' : phase() === 1 ? 'Processing' : 'Uploaded'"
                          [dot]="phase() > 0"
                        />
                      </div>

                      <div class="mt-2 space-y-1">
                        <div class="flex items-center justify-between text-[9px] text-slate-500 dark:text-slate-400">
                          <span>
                            @if (phase() === 0) {
                              Outbox committed · Hangfire job dispatched
                            } @else if (phase() === 1) {
                              Gemini OCR extracting tables → pgvector embeddings (38 chunks)
                            } @else {
                              SignalR broadcast: Ready for hybrid RAG search
                            }
                          </span>
                          <span class="font-mono font-semibold tabular-nums">{{ uploadProgress() }}%</span>
                        </div>
                        <fast-progress-bar
                          [value]="uploadProgress()"
                          [tone]="phase() === 2 ? 'success' : 'brand'"
                          size="small"
                        />
                      </div>
                    </div>

                    <!-- Existing Indexed Row -->
                    <div class="flex items-center justify-between gap-2 p-2.5 opacity-80">
                      <div class="flex min-w-0 items-center gap-2">
                        <span class="flex size-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                          <fast-icon [icon]="fileTextIcon" className="w-3.5 h-3.5" />
                        </span>
                        <div class="min-w-0">
                          <div class="truncate text-xs font-medium text-slate-800 dark:text-slate-200">Employee_Handbook_2026.pdf</div>
                          <span class="text-[9px] text-slate-400">Everyone in Acme Corp</span>
                        </div>
                      </div>
                      <fast-status-badge size="small" tone="success" label="Ready" [dot]="true" />
                    </div>
                  </div>
                </div>
              }

              <!-- CHAPTER 02: Real User Groups Transfer List (RBAC Scoping) -->
              @case ('rbac') {
                <div class="space-y-2.5">
                  <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-1.5">
                      <fast-icon [icon]="slidersIcon" className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
                      <h3 class="m-0 text-xs sm:text-sm font-bold text-slate-900 dark:text-white">Manage assignments — Product Team</h3>
                    </div>
                    <fast-tag tone="brand" size="small">{{ phase() === 2 ? '3 granted' : '2 granted' }}</fast-tag>
                  </div>

                  <!-- Dual Transfer List matching user-group-assignments.component.ts -->
                  <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <!-- Available Departments -->
                    <div class="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 space-y-1.5">
                      <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                        <span>Available departments</span>
                        <span class="text-slate-400">{{ phase() === 2 ? '1' : '2' }}</span>
                      </div>
                      <div class="flex items-center justify-between rounded-lg border border-slate-200/70 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 px-2 py-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                        <span class="inline-flex items-center gap-1">
                          <fast-icon [icon]="lockIcon" className="w-3 h-3 text-amber-500" />
                          <span>Finance &amp; Payroll</span>
                        </span>
                        <span class="text-[9px] text-amber-600 dark:text-amber-400">Isolated</span>
                      </div>
                      @if (phase() < 2) {
                        <div
                          class="flex items-center justify-between rounded-lg border px-2 py-1.5 text-[10px] transition-all"
                          [class.border-primary-500]="phase() === 1"
                          [class.bg-primary-50]="phase() === 1"
                          [class.dark:bg-primary-950/50]="phase() === 1"
                          [class.font-semibold]="phase() === 1"
                          [class.text-primary-700]="phase() === 1"
                          [class.dark:text-primary-300]="phase() === 1"
                          [class.border-slate-200/70]="phase() === 0"
                          [class.dark:border-slate-800]="phase() === 0"
                          [class.text-slate-700]="phase() === 0"
                          [class.dark:text-slate-300]="phase() === 0"
                        >
                          <span>People &amp; HR</span>
                          <fast-icon [icon]="arrowRightIcon" className="w-3 h-3 text-primary-500" />
                        </div>
                      }
                    </div>

                    <!-- Accessible Departments -->
                    <div class="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 space-y-1.5">
                      <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                        <span>Accessible departments</span>
                        <span class="text-primary-600 dark:text-primary-400">{{ phase() === 2 ? '3' : '2' }}</span>
                      </div>
                      <div class="rounded-lg border border-slate-200/70 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 px-2 py-1.5 text-[10px] font-medium text-slate-800 dark:text-slate-200">
                        Engineering
                      </div>
                      <div class="rounded-lg border border-slate-200/70 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 px-2 py-1.5 text-[10px] font-medium text-slate-800 dark:text-slate-200">
                        All Company
                      </div>
                      @if (phase() === 2) {
                        <div class="flex items-center justify-between rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 px-2 py-1.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                          <span>People &amp; HR</span>
                          <fast-icon [icon]="circleCheckIcon" className="w-3 h-3" />
                        </div>
                      }
                    </div>
                  </div>

                  <!-- Action Footer matching UserGroupAssignmentsComponent -->
                  <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-[10px]">
                    <span class="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                      <fast-icon [icon]="shieldCheckIcon" className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>
                        @if (phase() === 2) {
                          tenant_access cache evicted · Finance docs stay hidden
                        } @else {
                          EF Core query filters enforce group department scope
                        }
                      </span>
                    </span>
                    <span
                      class="rounded-md px-2 py-0.5 font-semibold"
                      [class.bg-emerald-500/15]="phase() === 2"
                      [class.text-emerald-700]="phase() === 2"
                      [class.dark:text-emerald-400]="phase() === 2"
                      [class.bg-primary-600]="phase() < 2"
                      [class.text-white]="phase() < 2"
                    >
                      {{ phase() === 2 ? 'Saved' : 'Save assignments' }}
                    </span>
                  </div>
                </div>
              }

              <!-- CHAPTER 03: Real Employee Conversations + Slide-Over Chunk Preview Drawer -->
              @case ('rag') {
                <div class="grid h-full grid-cols-1 gap-2.5 lg:grid-cols-12">
                  <!-- Chat Thread Feed matching chat-message-bubble.component.ts -->
                  <div class="flex flex-col justify-between gap-2 lg:col-span-7">
                    <div class="space-y-2">
                      <!-- User Bubble -->
                      <div class="ml-auto max-w-[92%] rounded-2xl rounded-br-sm bg-primary-600 px-3 py-2 text-[11px] text-white shadow-xs">
                        <span>{{ typedRagPrompt() }}</span>
                        @if (localProgress() < 0.42 && playing()) {
                          <span class="ml-0.5 inline-block h-3 w-0.5 animate-pulse bg-white"></span>
                        }
                      </div>

                      <!-- Autonomous Agent Tool Chip -->
                      @if (localProgress() >= 0.25) {
                        <div class="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                          <fast-icon [icon]="circleCheckIcon" className="w-3 h-3 shrink-0" />
                          <span>{{ phase() === 0 ? 'Retrieving Policy Sources…' : 'Retrieved Leave_Policy_2026.pdf' }}</span>
                        </div>
                      }

                      <!-- Assistant Cited Answer Bubble -->
                      @if (localProgress() >= 0.45) {
                        <div class="rounded-2xl rounded-bl-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-[11px] leading-relaxed text-slate-800 dark:text-slate-100 shadow-xs space-y-2">
                          <p class="m-0">
                            Full-time employees receive <strong>16 weeks of 100% paid parental leave</strong> after 6 months tenure, with optional 4-week phased return.
                          </p>
                          <!-- Sources Strip matching chat-message-bubble.component.ts -->
                          <div class="flex flex-wrap items-center gap-1.5 border-t border-slate-100 dark:border-slate-800 pt-1.5">
                            <span class="text-[9px] font-bold uppercase tracking-wider text-slate-400">Sources</span>
                            <span
                              class="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-semibold transition-all"
                              [class.border-primary-400]="phase() === 2"
                              [class.bg-primary-50]="phase() === 2"
                              [class.dark:bg-primary-950/60]="phase() === 2"
                              [class.text-primary-700]="phase() === 2"
                              [class.dark:text-primary-300]="phase() === 2"
                              [class.border-slate-200]="phase() < 2"
                              [class.dark:border-slate-700]="phase() < 2"
                              [class.text-slate-600]="phase() < 2"
                              [class.dark:text-slate-300]="phase() < 2"
                            >
                              <fast-icon [icon]="fileTextIcon" className="w-2.5 h-2.5" />
                              <span>Leave_Policy_2026.pdf</span>
                              <span class="font-bold text-primary-600 dark:text-primary-400">96%</span>
                            </span>
                          </div>
                        </div>
                      }
                    </div>
                  </div>

                  <!-- Slide-Over Chunk Preview Drawer matching chunk-preview-drawer.component.ts -->
                  <div
                    class="flex flex-col justify-between rounded-xl border p-2.5 transition-all duration-300 lg:col-span-5"
                    [class.border-primary-300]="phase() === 2"
                    [class.dark:border-primary-800]="phase() === 2"
                    [class.bg-white]="phase() === 2"
                    [class.dark:bg-slate-900]="phase() === 2"
                    [class.shadow-md]="phase() === 2"
                    [class.border-slate-200/70]="phase() < 2"
                    [class.dark:border-slate-800]="phase() < 2"
                    [class.bg-slate-100/50]="phase() < 2"
                    [class.dark:bg-slate-900/40]="phase() < 2"
                    [class.opacity-55]="phase() < 2"
                  >
                    <div class="space-y-2">
                      <div class="flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-1.5">
                        <fast-icon [icon]="fileTextIcon" className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
                        <span class="text-[11px] font-bold text-slate-900 dark:text-white">Document Preview</span>
                      </div>
                      <div class="grid grid-cols-2 gap-1 text-[9px]">
                        <div>
                          <span class="block text-slate-400">Section</span>
                          <span class="font-semibold text-slate-800 dark:text-slate-200">4.2 Parental Leave</span>
                        </div>
                        <div>
                          <span class="block text-slate-400">Page</span>
                          <span class="font-semibold text-slate-800 dark:text-slate-200">Page 14</span>
                        </div>
                      </div>
                      <div class="rounded-lg border border-slate-200/70 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-2 font-serif text-[10px] leading-relaxed text-slate-700 dark:text-slate-300">
                        “Eligible full-time employees receive 16 weeks of 100% paid parental leave after six months of service…”
                      </div>
                    </div>
                    <div class="mt-2 flex items-center justify-between text-[9px] text-slate-400">
                      <span>Source Passage Citation</span>
                      <span class="font-semibold text-primary-600 dark:text-primary-400">Verified</span>
                    </div>
                  </div>
                </div>
              }

              <!-- CHAPTER 04: Real Omnipresent Copilot + Personas + Expense Simulator A2UI Card -->
              @case ('copilot') {
                <div class="space-y-2.5">
                  <!-- Real Agent Personas Strip from copilot-context.service.ts -->
                  <div class="flex items-center gap-1 overflow-x-auto pb-0.5">
                    @for (persona of personas; track persona.id) {
                      <span
                        class="inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-0.5 text-[9px] font-semibold"
                        [class.border-emerald-300]="persona.id === 'finance'"
                        [class.dark:border-emerald-800]="persona.id === 'finance'"
                        [class.bg-white]="persona.id === 'finance'"
                        [class.dark:bg-slate-900]="persona.id === 'finance'"
                        [class.text-slate-900]="persona.id === 'finance'"
                        [class.dark:text-white]="persona.id === 'finance'"
                        [class.shadow-2xs]="persona.id === 'finance'"
                        [class.border-transparent]="persona.id !== 'finance'"
                        [class.text-slate-500]="persona.id !== 'finance'"
                        [class.dark:text-slate-400]="persona.id !== 'finance'"
                      >
                        <span class="size-1.5 rounded-full" [class]="persona.dotClass"></span>
                        <span>{{ persona.name }}</span>
                      </span>
                    }
                  </div>

                  <!-- Real Tool Chip -->
                  <div class="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                    <fast-icon [icon]="circleCheckIcon" className="w-3 h-3" />
                    <span>Calculating Policy Limit (calculate_policy_limit)</span>
                  </div>

                  <!-- Real ExpenseSimulatorCardComponent UI with Exact Math -->
                  <div class="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 shadow-xs space-y-2.5">
                    <div class="flex items-center justify-between gap-2">
                      <div class="flex items-center gap-2">
                        <span class="flex size-6 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                          <fast-icon [icon]="walletIcon" className="w-3.5 h-3.5" />
                        </span>
                        <div>
                          <div class="text-xs font-bold text-slate-900 dark:text-white leading-tight">Expense &amp; Travel Policy Calculator</div>
                          <div class="text-[9px] text-slate-500 dark:text-slate-400">Interactive A2UI Simulator</div>
                        </div>
                      </div>
                      <fast-tag tone="success" size="small">Simulator</fast-tag>
                    </div>

                    <!-- Segmented Tiers + Animated Nights Slider -->
                    <div class="rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-2 space-y-2">
                      <div class="grid grid-cols-3 gap-1 text-center text-[9px] font-semibold">
                        <span class="rounded-md bg-primary-600 py-1 text-white">Tier 1 (Metro)</span>
                        <span class="rounded-md py-1 text-slate-500 dark:text-slate-400">Tier 2 (Regional)</span>
                        <span class="rounded-md py-1 text-slate-500 dark:text-slate-400">Tier 3 (Standard)</span>
                      </div>

                      <div class="flex items-center justify-between text-[10px]">
                        <span class="text-slate-600 dark:text-slate-300">
                          Hotel Nights: <strong>{{ simulatedNights() }} nights</strong> ({{ simulatedNights() + 1 }} per-diem days)
                        </span>
                        <span class="rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-900 dark:text-white tabular-nums">
                          {{ simulatedNights() }}
                        </span>
                      </div>

                      <fast-progress-bar [value]="simulatedNights() === 4 ? 52 : 36" tone="brand" size="small" />
                    </div>

                    <!-- Exact Real Allowance Output -->
                    <div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200/70 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-2.5 py-2">
                      <div class="text-[10px] text-slate-600 dark:text-slate-300">
                        <div>Total Max Allowance</div>
                        <div class="text-[9px] text-slate-500 dark:text-slate-400">Lodging \$250/night · Per diem \$85/day</div>
                      </div>
                      <div class="flex items-center gap-2">
                        <span class="text-base font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          \${{ simulatedAllowance() }}
                        </span>
                        <span
                          class="rounded-md px-2 py-1 text-[10px] font-semibold transition-colors"
                          [class.bg-emerald-600]="phase() === 2"
                          [class.text-white]="phase() === 2"
                          [class.bg-primary-600]="phase() < 2"
                          [class.text-white]="phase() < 2"
                        >
                          {{ phase() === 2 ? 'Limit Applied' : 'Apply Calculation' }}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              }

              <!-- CHAPTER 05: Real Document Version Timeline + Outdated Warning + Audit Log -->
              @case ('versions') {
                <div class="space-y-2.5">
                  <!-- Document Version History Timeline matching document-list.component.ts -->
                  <div class="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 space-y-2">
                    <div class="flex items-center justify-between">
                      <span class="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-900 dark:text-white">
                        <fast-icon [icon]="clockIcon" className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
                        <span>Version History · Leave_Policy_2026.pdf</span>
                      </span>
                      <fast-status-badge size="small" tone="success" label="v2 Active" [dot]="true" />
                    </div>
                    <div class="space-y-1.5 border-l-2 border-slate-200 dark:border-slate-700 pl-3 text-[10px]">
                      <div class="flex items-center justify-between gap-2">
                        <span class="font-semibold text-slate-900 dark:text-white">Version v2 — Active Version</span>
                        <span class="text-[9px] font-semibold text-emerald-600 dark:text-emerald-400">Ready · Just now</span>
                      </div>
                      <div class="flex items-center justify-between gap-2 text-slate-500 dark:text-slate-400">
                        <span>Version v1 — Superseded</span>
                        <span class="text-[9px]">Archived</span>
                      </div>
                    </div>
                  </div>

                  <!-- Real Outdated Citation Protection Banner matching chat-message-bubble.component.ts -->
                  <div
                    class="rounded-xl border border-amber-200 dark:border-amber-900/70 bg-amber-50/80 dark:bg-amber-950/35 px-3 py-2 text-[10px] text-amber-800 dark:text-amber-300 transition-opacity duration-300"
                    [class.opacity-100]="phase() >= 1"
                    [class.opacity-50]="phase() === 0"
                  >
                    <div class="flex items-center justify-between gap-2">
                      <span class="font-bold">Saved Answer · Outdated Source Protection</span>
                      <span class="rounded-full bg-amber-200/70 dark:bg-amber-900/60 px-2 py-0.5 text-[9px] font-bold">v1 cited</span>
                    </div>
                    <p class="mt-1 mb-0 text-[10px] leading-snug">
                      One or more source documents have been updated. This answer may be outdated.
                    </p>
                  </div>

                  <!-- Real Audit Log Row matching audit-logs.component.html -->
                  <div
                    class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-[10px] transition-all duration-300"
                    [class.ring-2]="phase() === 2"
                    [class.ring-primary-500/30]="phase() === 2"
                  >
                    <div class="flex items-center gap-2 min-w-0">
                      <fast-icon [icon]="shieldIcon" className="w-3.5 h-3.5 shrink-0 text-primary-600 dark:text-primary-400" />
                      <fast-tag tone="info" size="small">Document.VersionCreated</fast-tag>
                      <span class="truncate text-slate-600 dark:text-slate-300">priya@acmecorp.com</span>
                    </div>
                    <span class="font-mono text-[9px] text-slate-400">Audit Log · UTC</span>
                  </div>
                </div>
              }
            }
          </div>
        </div>
      </div>

      <!-- Player Footer Controls & Chapter Scrubber -->
      <div class="border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/70 px-3 py-2.5 sm:px-4">
        <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p class="min-w-0 flex-1 truncate text-xs font-medium text-slate-800 dark:text-slate-200 m-0">
            {{ activeScene().actionCaption }}
          </p>
          <div class="flex shrink-0 items-center gap-1.5">
            <fast-button
              variant="outline"
              size="small"
              [iconOnly]="true"
              [icon]="playing() ? pauseIcon : playIcon"
              [ariaLabel]="playing() ? walkthrough.pauseLabel : walkthrough.playLabel"
              (clicked)="togglePlay()"
            />
            <fast-button
              variant="icon"
              size="small"
              [iconOnly]="true"
              [icon]="restartIcon"
              [ariaLabel]="walkthrough.restartLabel"
              (clicked)="restart()"
            />
            <span class="ms-1 font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              {{ elapsedFormatted() }} / {{ totalFormatted }}
            </span>
          </div>
        </div>

        <!-- Overall Progress Bar -->
        <div class="mb-2.5 h-1 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <progress class="sr-only" [value]="overallPercent()" max="100" [attr.aria-label]="walkthrough.seekLabel"></progress>
          <div
            aria-hidden="true"
            class="h-full rounded-full bg-primary-600 transition-all duration-100"
            [style.width.%]="overallPercent()"
          ></div>
        </div>

        <!-- Chapter Tabs -->
        <div class="grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:grid-cols-5">
          @for (item of walkthrough.scenes; track item.id; let idx = $index) {
            <button
              type="button"
              [attr.aria-pressed]="idx === sceneIndex()"
              (click)="selectChapter(idx)"
              class="overflow-hidden rounded-xl border px-2.5 py-1.5 text-left text-[11px] transition-colors cursor-pointer"
              [class.col-span-2]="idx === sceneCount - 1"
              [class.sm:col-span-1]="idx === sceneCount - 1"
              [class.border-primary-500/45]="idx === sceneIndex()"
              [class.bg-white]="idx === sceneIndex()"
              [class.dark:bg-slate-900]="idx === sceneIndex()"
              [class.font-semibold]="idx === sceneIndex()"
              [class.text-primary-600]="idx === sceneIndex()"
              [class.dark:text-primary-400]="idx === sceneIndex()"
              [class.shadow-2xs]="idx === sceneIndex()"
              [class.border-transparent]="idx !== sceneIndex()"
              [class.bg-white/60]="idx !== sceneIndex()"
              [class.dark:bg-slate-900/40]="idx !== sceneIndex()"
              [class.text-slate-500]="idx !== sceneIndex()"
              [class.dark:text-slate-400]="idx !== sceneIndex()"
              [class.hover:border-slate-200]="idx !== sceneIndex()"
              [class.dark:hover:border-slate-700]="idx !== sceneIndex()"
            >
              <span class="block truncate">
                0{{ idx + 1 }} · {{ item.chapterLabel }}
              </span>
              <span class="mt-1.5 block h-1 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
                <span
                  class="block h-full bg-primary-600 transition-all duration-100"
                  [style.width.%]="chapterFill(idx)"
                ></span>
              </span>
            </button>
          }
        </div>
      </div>
    </div>
  `,
})
export class HeroWalkthroughComponent implements OnInit {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly walkthrough = PUBLIC_CONTENT.landing.walkthrough;
  protected readonly sceneCount = this.walkthrough.scenes.length;
  private readonly totalMs = SCENE_MS * this.sceneCount;
  protected readonly totalFormatted = this.formatSeconds(this.totalMs);

  protected readonly arrowRightIcon = ArrowRight;
  protected readonly buildingIcon = Building2;
  protected readonly circleCheckIcon = CircleCheck;
  protected readonly clockIcon = Clock;
  protected readonly fileTextIcon = FileText;
  protected readonly lockIcon = Lock;
  protected readonly pauseIcon = Pause;
  protected readonly playIcon = Play;
  protected readonly restartIcon = RotateCcw;
  protected readonly scanLineIcon = ScanLine;
  protected readonly searchIcon = Search;
  protected readonly shieldIcon = Shield;
  protected readonly shieldCheckIcon = ShieldCheck;
  protected readonly slidersIcon = SlidersHorizontal;
  protected readonly sparklesIcon = Sparkles;
  protected readonly uploadIcon = Upload;
  protected readonly walletIcon = Wallet;

  protected readonly employerNavItems = [
    { key: 'overview', label: 'Overview', icon: Home },
    { key: 'documents', label: 'Documents', icon: FileText },
    { key: 'groups', label: 'User Groups', icon: Users },
    { key: 'audit', label: 'Audit Logs', icon: Shield },
  ] as const;

  protected readonly employeeNavItems = [
    { key: 'copilot', label: 'Copilot', icon: MessageSquare },
    { key: 'saved', label: 'Saved Answers', icon: Bookmark },
    { key: 'profile', label: 'My Profile', icon: User },
  ] as const;

  protected readonly personas = [
    { id: 'general', name: 'General', dotClass: 'bg-primary-500' },
    { id: 'hr', name: 'People & HR', dotClass: 'bg-purple-500' },
    { id: 'finance', name: 'Finance & Travel', dotClass: 'bg-emerald-500' },
    { id: 'legal', name: 'Legal & Compliance', dotClass: 'bg-amber-500' },
  ] as const;

  private readonly ragQuestion = 'What is our paid parental leave policy?';

  readonly elapsedMs = signal(3400);
  readonly playing = signal(true);

  private timerId: ReturnType<typeof setInterval> | null = null;

  readonly sceneIndex = computed(() =>
    Math.min(this.sceneCount - 1, Math.floor(this.elapsedMs() / SCENE_MS))
  );

  readonly localProgress = computed(() => (this.elapsedMs() % SCENE_MS) / SCENE_MS);

  readonly phase = computed<0 | 1 | 2>(() => {
    const p = this.localProgress();
    return p < 0.28 ? 0 : p < 0.64 ? 1 : 2;
  });

  readonly activeScene = computed<WalkthroughScene>(
    () => this.walkthrough.scenes[this.sceneIndex()] ?? this.walkthrough.scenes[0]
  );

  readonly visibleSidebarItems = computed(() =>
    this.activeScene().workspaceRole === 'Admin' ? this.employerNavItems : this.employeeNavItems
  );

  readonly currentUrl = computed(() => {
    const base = this.walkthrough.windowTitle;
    switch (this.activeScene().id) {
      case 'upload': return `${base}/employer/documents`;
      case 'rbac': return `${base}/employer/settings/user-groups`;
      case 'rag': return `${base}/employee/conversations`;
      case 'copilot': return `${base}/employee/conversations (Ctrl+J)`;
      case 'versions': return `${base}/employer/settings/audit-logs`;
    }
  });

  readonly uploadProgress = computed(() => {
    if (this.phase() === 0) return 20;
    if (this.phase() === 1) return Math.min(92, Math.round(35 + this.localProgress() * 75));
    return 100;
  });

  readonly typedRagPrompt = computed(() => {
    const count = Math.max(8, Math.round(this.ragQuestion.length * Math.min(1, this.localProgress() * 2.4)));
    return this.ragQuestion.slice(0, count);
  });

  readonly simulatedNights = computed(() => (this.phase() === 0 ? 3 : 4));

  readonly simulatedAllowance = computed(() => {
    // Matches ExpenseSimulatorCardComponent Tier 1 math: nights * $250 + (nights + 1) * $85
    const n = this.simulatedNights();
    return (n * 250 + (n + 1) * 85).toLocaleString('en-US');
  });

  readonly overallPercent = computed(() => Math.round((this.elapsedMs() / this.totalMs) * 100));

  readonly elapsedFormatted = computed(() => this.formatSeconds(this.elapsedMs()));

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      this.playing.set(false);
      return;
    }

    this.elapsedMs.set(0);
    this.startTimer();

    this.destroyRef.onDestroy(() => this.stopTimer());
  }

  togglePlay(): void {
    const next = !this.playing();
    this.playing.set(next);
    if (next) {
      this.startTimer();
    } else {
      this.stopTimer();
    }
  }

  restart(): void {
    this.elapsedMs.set(0);
    this.playing.set(true);
    this.startTimer();
  }

  selectChapter(index: number): void {
    this.elapsedMs.set(index * SCENE_MS + 100);
    this.playing.set(true);
    this.startTimer();
  }

  chapterFill(idx: number): number {
    const current = this.sceneIndex();
    if (idx < current) return 100;
    if (idx === current) return Math.round(this.localProgress() * 100);
    return 0;
  }

  private startTimer(): void {
    if (!isPlatformBrowser(this.platformId) || this.timerId !== null) return;
    this.timerId = setInterval(() => {
      if (!this.playing()) return;
      this.elapsedMs.update(prev => (prev + TICK_MS) % this.totalMs);
    }, TICK_MS);
  }

  private stopTimer(): void {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private formatSeconds(ms: number): string {
    const sec = Math.floor(ms / 1000);
    return `0:${String(sec).padStart(2, '0')}`;
  }
}
