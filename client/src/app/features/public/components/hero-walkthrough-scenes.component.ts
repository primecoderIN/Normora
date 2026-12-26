import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  FastIconComponent,
  FastProgressBarComponent,
  FastStatusBadgeComponent,
  FastTagComponent,
} from '@primecoderin/fast-ui-angular';
import {
  ArrowRight,
  CircleCheck,
  Clock,
  FileText,
  Lock,
  ScanLine,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Upload,
  Wallet,
} from 'lucide';
import { WalkthroughScene } from '../data/public-content';

/**
 * Pure presentation component rendering the active Normora business-workflow scene
 * inside the interactive hero walkthrough frame (SRP split from playback controls).
 */
@Component({
  selector: 'app-hero-walkthrough-scenes',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FastIconComponent, FastProgressBarComponent, FastStatusBadgeComponent, FastTagComponent],
  template: `
    @switch (scene().id) {
      @case ('upload') {
        <div class="space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <div>
              <p class="m-0 text-[9px] font-extrabold uppercase tracking-wider text-primary-600 dark:text-primary-400">Knowledge base</p>
              <p class="m-0 text-sm font-bold text-slate-900 dark:text-white">Documents</p>
            </div>
            <span class="inline-flex items-center gap-1 rounded-md bg-primary-600 px-2 py-1 text-[10px] font-semibold text-white">
              <fast-icon [icon]="uploadIcon" className="w-3 h-3" />
              <span>Upload</span>
            </span>
          </div>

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

          <div class="overflow-hidden rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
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

      @case ('rbac') {
        <div class="space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-1.5">
              <fast-icon [icon]="slidersIcon" className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
              <p class="m-0 text-xs sm:text-sm font-bold text-slate-900 dark:text-white">Manage assignments — Product Team</p>
            </div>
            <fast-tag tone="brand" size="small">{{ phase() === 2 ? '3 granted' : '2 granted' }}</fast-tag>
          </div>

          <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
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

      @case ('rag') {
        <div class="grid h-full grid-cols-1 gap-2.5 lg:grid-cols-12">
          <div class="flex flex-col justify-between gap-2 lg:col-span-7">
            <div class="space-y-2">
              <div class="ml-auto max-w-[92%] rounded-2xl rounded-br-sm bg-primary-600 px-3 py-2 text-[11px] text-white shadow-xs">
                <span>{{ typedRagPrompt() }}</span>
                @if (localProgress() < 0.42 && playing()) {
                  <span class="ml-0.5 inline-block h-3 w-0.5 animate-pulse bg-white"></span>
                }
              </div>

              @if (localProgress() >= 0.25) {
                <div class="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                  <fast-icon [icon]="circleCheckIcon" className="w-3 h-3 shrink-0" />
                  <span>{{ phase() === 0 ? 'Retrieving Policy Sources…' : 'Retrieved Leave_Policy_2026.pdf' }}</span>
                </div>
              }

              @if (localProgress() >= 0.45) {
                <div class="rounded-2xl rounded-bl-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-[11px] leading-relaxed text-slate-800 dark:text-slate-100 shadow-xs space-y-2">
                  <p class="m-0">
                    Full-time employees receive <strong>16 weeks of 100% paid parental leave</strong> after 6 months tenure, with optional 4-week phased return.
                  </p>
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

      @case ('copilot') {
        <div class="space-y-2.5">
          <div class="flex items-center gap-1 overflow-x-auto pb-0.5 custom-scrollbar">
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

          <div class="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
            <fast-icon [icon]="circleCheckIcon" className="w-3 h-3" />
            <span>Calculating Policy Limit (calculate_policy_limit)</span>
          </div>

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

      @case ('versions') {
        <div class="space-y-2.5">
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
  `,
})
export class HeroWalkthroughScenesComponent {
  readonly scene = input.required<WalkthroughScene>();
  readonly phase = input<0 | 1 | 2>(2);
  readonly localProgress = input<number>(0);
  readonly playing = input<boolean>(false);

  protected readonly arrowRightIcon = ArrowRight;
  protected readonly circleCheckIcon = CircleCheck;
  protected readonly clockIcon = Clock;
  protected readonly fileTextIcon = FileText;
  protected readonly lockIcon = Lock;
  protected readonly scanLineIcon = ScanLine;
  protected readonly shieldIcon = Shield;
  protected readonly shieldCheckIcon = ShieldCheck;
  protected readonly slidersIcon = SlidersHorizontal;
  protected readonly uploadIcon = Upload;
  protected readonly walletIcon = Wallet;

  protected readonly personas = [
    { id: 'general', name: 'General', dotClass: 'bg-primary-500' },
    { id: 'hr', name: 'People & HR', dotClass: 'bg-purple-500' },
    { id: 'finance', name: 'Finance & Travel', dotClass: 'bg-emerald-500' },
    { id: 'legal', name: 'Legal & Compliance', dotClass: 'bg-amber-500' },
  ] as const;

  private readonly ragQuestion = 'What is our paid parental leave policy?';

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
    const n = this.simulatedNights();
    return (n * 250 + (n + 1) * 85).toLocaleString('en-US');
  });
}
