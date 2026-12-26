import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FastIconComponent, FastProgressBarComponent, FastStatusBadgeComponent, FastTagComponent } from '@primecoderin/fast-ui-angular';
import {
  Bot,
  CircleCheck,
  Command,
  Download,
  FileCheck,
  FileText,
  Palette,
  Shield,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide';
import { FeaturePreviewKind } from '../data/public-content';

/**
 * Tailored interactive-style preview cards illustrating Normora's 6 core platform domains on `/features`.
 */
@Component({
  selector: 'app-feature-previews',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FastIconComponent, FastProgressBarComponent, FastStatusBadgeComponent, FastTagComponent],
  template: `
    @switch (kind()) {
      @case ('copilot') {
        <div class="flex min-w-0 flex-col gap-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-md ring-1 ring-slate-200/40 dark:ring-slate-800/50 sm:p-5">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5 text-xs font-semibold text-slate-900 dark:text-white">
            <span class="inline-flex items-center gap-1.5">
              <fast-icon [icon]="botIcon" className="w-4 h-4 shrink-0 text-primary-600 dark:text-primary-400" />
              <span>Normora Copilot · People &amp; HR</span>
            </span>
            <fast-status-badge size="small" tone="success" label="Knowledge base online" [dot]="true" />
          </div>

          <div class="self-end rounded-2xl rounded-br-sm bg-primary-600 px-3 py-2 text-xs text-white shadow-xs">
            What is our paid parental leave policy?
          </div>

          <div class="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
            <fast-icon [icon]="circleCheckIcon" className="w-3 h-3 shrink-0" />
            <span>Retrieving Policy Sources · 2 chunks</span>
          </div>

          <div class="rounded-2xl rounded-bl-sm border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5 space-y-2.5">
            <p class="text-xs leading-relaxed text-slate-700 dark:text-slate-200 m-0">
              Full-time employees receive <strong>16 weeks of 100% paid parental leave</strong> after 6 months tenure, with an optional 4-week phased return schedule.
            </p>
            <div class="flex flex-wrap items-center gap-1.5 pt-1">
              <fast-tag tone="brand" size="small">Leave_Policy_2026.pdf · p.14 · 96%</fast-tag>
              <fast-tag tone="neutral" size="small">Employee_Handbook_2026.pdf · p.8 · 89%</fast-tag>
            </div>
          </div>
        </div>
      }

      @case ('ingestion') {
        <div class="flex min-w-0 flex-col gap-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-md ring-1 ring-slate-200/40 dark:ring-slate-800/50 sm:p-5">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5 text-xs font-semibold text-slate-900 dark:text-white">
            <span class="inline-flex items-center gap-1.5">
              <fast-icon [icon]="fileCheckIcon" className="w-4 h-4 shrink-0 text-primary-600 dark:text-primary-400" />
              <span>Multimodal OCR & Version Pipeline</span>
            </span>
            <fast-status-badge size="small" tone="success" label="Ready" [dot]="true" />
          </div>

          <div class="grid gap-2 text-xs sm:grid-cols-2">
            <div class="rounded-lg border border-slate-200/70 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 px-3 py-2 font-medium text-slate-900 dark:text-white">
              Security_Controls_v3.pdf
            </div>
            <div class="rounded-lg border border-slate-200/70 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 px-3 py-2 text-slate-600 dark:text-slate-300 tabular-nums">
              42 semantic chunks · 200ch overlap
            </div>
            <div class="rounded-lg border border-slate-200/70 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 px-3 py-2 text-slate-600 dark:text-slate-300">
              Gemini Vision OCR · Tables intact
            </div>
            <div class="rounded-lg border border-slate-200/70 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 px-3 py-2 text-emerald-700 dark:text-emerald-400 font-medium">
              v2 superseded · SignalR synced
            </div>
          </div>

          <fast-progress-bar [value]="100" tone="brand" size="small" />
        </div>
      }

      @case ('governance') {
        <div class="flex min-w-0 flex-col gap-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-md ring-1 ring-slate-200/40 dark:ring-slate-800/50 sm:p-5">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5 text-xs font-semibold text-slate-900 dark:text-white">
            <span class="inline-flex items-center gap-1.5">
              <fast-icon [icon]="usersIcon" className="w-4 h-4 shrink-0 text-primary-600 dark:text-primary-400" />
              <span>User Group Assignments</span>
            </span>
            <fast-tag tone="brand" size="small">3 departments granted</fast-tag>
          </div>

          <div class="grid gap-2.5 sm:grid-cols-2 text-xs">
            <div class="rounded-xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 p-3 space-y-1.5">
              <p class="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider m-0">Assigned Members</p>
              <div class="font-medium text-slate-800 dark:text-slate-200">Priya Nair (Finance Admin)</div>
              <div class="font-medium text-slate-800 dark:text-slate-200">Daniel Park (Controller)</div>
            </div>
            <div class="rounded-xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 p-3 space-y-1.5">
              <p class="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider m-0">Scoped Knowledge</p>
              <div class="flex flex-wrap gap-1">
                <fast-tag tone="info" size="small">Finance</fast-tag>
                <fast-tag tone="brand" size="small">Procurement</fast-tag>
                <fast-tag tone="neutral" size="small">All Company</fast-tag>
              </div>
            </div>
          </div>

          <div class="flex items-center gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
            <fast-icon [icon]="shieldCheckIcon" className="w-3.5 h-3.5 shrink-0" />
            <span>Redis tenant_access cache evicted instantly across all API replicas</span>
          </div>
        </div>
      }

      @case ('a2ui') {
        <div class="flex min-w-0 flex-col gap-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-md ring-1 ring-slate-200/40 dark:ring-slate-800/50 sm:p-5">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5 text-xs font-semibold text-slate-900 dark:text-white">
            <span class="inline-flex items-center gap-1.5">
              <fast-icon [icon]="walletIcon" className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>Expense & Travel Policy Simulator</span>
            </span>
            <fast-tag tone="success" size="small">Interactive A2UI</fast-tag>
          </div>

          <div class="rounded-xl border border-emerald-200/70 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/30 p-3 space-y-2">
            <div class="flex items-center justify-between text-xs">
              <span class="font-medium text-slate-600 dark:text-slate-300">Tier 1 Metro · 4 nights (5 per-diem days)</span>
              <span class="text-base font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">\$1,425</span>
            </div>
            <div class="flex flex-wrap justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 border-t border-emerald-200/50 dark:border-emerald-900/50 pt-2">
              <span>Lodging cap: \$250/night</span>
              <span>Per diem: \$85/day</span>
            </div>
          </div>

          <div class="flex items-center justify-between gap-2 text-xs">
            <span class="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
              <fast-icon [icon]="circleCheckIcon" className="w-3.5 h-3.5" />
              <span>Explicit confirmation required before execution</span>
            </span>
          </div>
        </div>
      }

      @case ('analytics') {
        <div class="flex min-w-0 flex-col gap-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-md ring-1 ring-slate-200/40 dark:ring-slate-800/50 sm:p-5">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5 text-xs font-semibold text-slate-900 dark:text-white">
            <span class="inline-flex items-center gap-1.5">
              <fast-icon [icon]="shieldIcon" className="w-4 h-4 shrink-0 text-primary-600 dark:text-primary-400" />
              <span>Telemetry & Immutable Audit Trail</span>
            </span>
            <span class="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
              94% Answer Quality
            </span>
          </div>

          <div class="space-y-2 text-xs">
            <div class="flex items-center justify-between gap-2 rounded-lg border border-slate-200/70 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 px-3 py-2">
              <fast-tag tone="success" size="small">Document.Uploaded</fast-tag>
              <span class="truncate text-slate-600 dark:text-slate-300">priya@acmecorp.com</span>
              <span class="font-mono text-[11px] text-slate-400">10:14 UTC</span>
            </div>
            <div class="flex items-center justify-between gap-2 rounded-lg border border-slate-200/70 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 px-3 py-2">
              <fast-tag tone="info" size="small">UserGroup.Updated</fast-tag>
              <span class="truncate text-slate-600 dark:text-slate-300">alex@acmecorp.com</span>
              <span class="font-mono text-[11px] text-slate-400">09:48 UTC</span>
            </div>
          </div>

          <div class="flex flex-wrap gap-2 pt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            <span class="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-800 px-2.5 py-1">
              <fast-icon [icon]="downloadIcon" className="w-3 h-3 text-primary-600 dark:text-primary-400" />
              <span>JSON Payload Inspector</span>
            </span>
            <span class="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-800 px-2.5 py-1">
              <fast-icon [icon]="fileTextIcon" className="w-3 h-3 text-primary-600 dark:text-primary-400" />
              <span>PDF / DOCX Answer Export</span>
            </span>
          </div>
        </div>
      }

      @case ('workspace') {
        <div class="flex min-w-0 flex-col gap-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-md ring-1 ring-slate-200/40 dark:ring-slate-800/50 sm:p-5">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5 text-xs font-semibold text-slate-900 dark:text-white">
            <span class="inline-flex items-center gap-1.5">
              <fast-icon [icon]="paletteIcon" className="w-4 h-4 shrink-0 text-primary-600 dark:text-primary-400" />
              <span>White-Label & Global Navigation</span>
            </span>
            <span class="inline-flex items-center gap-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
              <fast-icon [icon]="commandIcon" className="w-3 h-3" />
              <span>Ctrl + K</span>
            </span>
          </div>

          <div class="rounded-lg border border-slate-200/70 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 px-3 py-2 text-xs text-slate-600 dark:text-slate-300">
            Instant runtime brand palette, light & dark logos, compact density, and 8-currency billing (INR · USD · EUR · GBP · CAD · AUD · JPY · SGD).
          </div>

          <div class="flex flex-wrap gap-1.5">
            <fast-tag tone="brand" size="small">Custom Hex Palette</fast-tag>
            <fast-tag tone="info" size="small">Dark & Light Logos</fast-tag>
            <fast-tag tone="success" size="small">Annual Save 20%</fast-tag>
          </div>
        </div>
      }
    }
  `,
})
export class FeaturePreviewsComponent {
  kind = input.required<FeaturePreviewKind>();

  protected readonly botIcon = Bot;
  protected readonly circleCheckIcon = CircleCheck;
  protected readonly commandIcon = Command;
  protected readonly downloadIcon = Download;
  protected readonly fileCheckIcon = FileCheck;
  protected readonly fileTextIcon = FileText;
  protected readonly paletteIcon = Palette;
  protected readonly shieldIcon = Shield;
  protected readonly shieldCheckIcon = ShieldCheck;
  protected readonly usersIcon = Users;
  protected readonly walletIcon = Wallet;
}
