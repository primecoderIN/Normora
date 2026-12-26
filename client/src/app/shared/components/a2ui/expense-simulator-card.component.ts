import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FastButtonComponent,
  FastIconComponent,
  FastNumberFieldComponent,
  FastSegmentedControlComponent,
  FastSliderComponent,
  FastTagComponent,
  SegmentedItem,
} from '@primecoderin/fast-ui-angular';
import { createClipboard } from '@primecoderin/fast-ui-angular/signals';
import { Check, CircleCheck, Copy, Wallet } from 'lucide';
import { ActionCardDto } from '@core/services/conversation.service';

type LocationTier = 'Tier 1' | 'Tier 2' | 'Tier 3';

function parseLocationTier(raw?: string): LocationTier {
  const normalized = (raw || '').toLowerCase();
  if (normalized.includes('3') || normalized.includes('standard')) return 'Tier 3';
  if (normalized.includes('2') || normalized.includes('regional')) return 'Tier 2';
  return 'Tier 1';
}

function parsePositiveNumber(raw?: string): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

/**
 * Interactive A2UI Expense & Policy Limit Simulator Card.
 * Hydrates initial tier, nights, and optional custom caps from ActionCardDto.parameters
 * without mutating the input object.
 */
@Component({
  selector: 'app-expense-simulator-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FastButtonComponent,
    FastIconComponent,
    FastNumberFieldComponent,
    FastSegmentedControlComponent,
    FastSliderComponent,
    FastTagComponent,
  ],
  template: `
    <div class="p-3.5 rounded-2xl bg-white dark:bg-slate-800/95 border border-slate-200 dark:border-slate-700 max-w-[95%] shadow-sm space-y-3">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          <div class="flex items-center justify-center w-6 h-6 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 shrink-0">
            <fast-icon [icon]="walletIcon" className="w-3.5 h-3.5" />
          </div>
          <div class="min-w-0">
            <h4 class="text-xs font-bold text-slate-900 dark:text-white m-0 truncate leading-tight">
              {{ card().title || 'Expense & Travel Policy Calculator' }}
            </h4>
            <p class="text-[10px] text-slate-500 dark:text-slate-400 m-0">Interactive corporate allowance estimator</p>
          </div>
        </div>
        <fast-tag tone="success" size="small">Simulator</fast-tag>
      </div>

      <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 space-y-3">
        <div>
          <label class="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
            Destination Location Tier
          </label>
          <fast-segmented-control
            [items]="tierItems"
            [value]="selectedTier()"
            (valueChange)="onTierChange($event)"
            size="small"
            aria-label="Destination location tier"
          />
        </div>

        <div class="space-y-2 pt-1">
          <div class="flex items-center justify-between gap-3">
            <div>
              <span class="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Hotel Nights
              </span>
              <span class="text-xs text-slate-700 dark:text-slate-300 font-medium">
                {{ nights() }} {{ nights() === 1 ? 'night' : 'nights' }} ({{ nights() + 1 }} per-diem days)
              </span>
            </div>
            <div class="w-28 shrink-0">
              <fast-number-field
                [value]="nights()"
                (valueChange)="onNightsChange($event)"
                [min]="1"
                [max]="30"
                [step]="1"
                size="small"
                aria-label="Hotel nights"
              />
            </div>
          </div>
          <fast-slider
            [value]="nights()"
            (valueChange)="onSliderChange($event)"
            [min]="1"
            [max]="30"
            [step]="1"
            aria-label="Hotel nights slider"
          />
        </div>
      </div>

      <div class="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/60">
        <div class="flex items-center justify-between text-xs">
          <span class="font-medium text-slate-600 dark:text-slate-300">Total Max Allowance</span>
          <span class="text-base font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
            \${{ totalAllowance() }}
          </span>
        </div>
        <div class="mt-1.5 pt-1.5 border-t border-emerald-200/50 dark:border-emerald-900/50 grid grid-cols-2 gap-2 text-[10px] text-slate-500 dark:text-slate-400">
          <div>
            <span>Lodging cap:</span>
            <strong class="text-slate-700 dark:text-slate-300 ml-1">\${{ nightlyCap() }}/night</strong>
          </div>
          <div>
            <span>Per diem:</span>
            <strong class="text-slate-700 dark:text-slate-300 ml-1">\${{ dailyPerDiem() }}/day</strong>
          </div>
        </div>
      </div>

      <div class="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-700/60">
        <fast-button
          variant="outline"
          size="small"
          [icon]="clipboard.copied() ? checkIcon : copyIcon"
          (clicked)="copySummary()"
        >
          {{ clipboard.copied() ? 'Summary Copied!' : 'Copy Summary' }}
        </fast-button>

        @if (isApplied()) {
          <span class="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
            <fast-icon [icon]="circleCheckIcon" className="w-3.5 h-3.5" />
            Limit Applied
          </span>
        } @else {
          <fast-button
            variant="primary"
            size="small"
            (clicked)="isApplied.set(true)"
          >
            Apply Calculation
          </fast-button>
        }
      </div>
    </div>
  `
})
export class ExpenseSimulatorCardComponent {
  readonly card = input.required<ActionCardDto>();

  protected readonly walletIcon = Wallet;
  protected readonly copyIcon = Copy;
  protected readonly checkIcon = Check;
  protected readonly circleCheckIcon = CircleCheck;

  readonly clipboard = createClipboard();

  readonly tierItems: readonly SegmentedItem[] = [
    { value: 'Tier 1', label: 'Tier 1 (Metro)' },
    { value: 'Tier 2', label: 'Tier 2 (Regional)' },
    { value: 'Tier 3', label: 'Tier 3 (Standard)' },
  ];

  readonly isApplied = linkedSignal(() => Boolean(this.card().isConfirmed));

  readonly initialTier = computed<LocationTier>(() => {
    const params = this.card().parameters;
    return parseLocationTier(params?.['Location Tier'] || params?.['locationTier'] || params?.['tier']);
  });

  readonly selectedTier = linkedSignal<LocationTier>(() => this.initialTier());

  readonly nights = linkedSignal<number>(() => {
    const params = this.card().parameters;
    const parsed = parsePositiveNumber(params?.['Hotel Nights'] || params?.['nights'] || params?.['duration']);
    return parsed ? Math.min(30, Math.max(1, Math.round(parsed))) : 3;
  });

  readonly nightlyCap = computed(() => {
    const params = this.card().parameters;
    if (this.selectedTier() === this.initialTier()) {
      const override = parsePositiveNumber(params?.['Nightly Cap'] || params?.['hotelCap']);
      if (override) return Math.round(override);
    }
    switch (this.selectedTier()) {
      case 'Tier 1': return 250;
      case 'Tier 2': return 180;
      case 'Tier 3': return 130;
    }
  });

  readonly dailyPerDiem = computed(() => {
    const params = this.card().parameters;
    if (this.selectedTier() === this.initialTier()) {
      const override = parsePositiveNumber(params?.['Per Diem'] || params?.['dailyPerDiem']);
      if (override) return Math.round(override);
    }
    switch (this.selectedTier()) {
      case 'Tier 1': return 85;
      case 'Tier 2': return 65;
      case 'Tier 3': return 50;
    }
  });

  readonly totalAllowance = computed(() => {
    const hotel = this.nights() * this.nightlyCap();
    const meals = (this.nights() + 1) * this.dailyPerDiem();
    return hotel + meals;
  });

  onTierChange(value: string): void {
    if (value === 'Tier 1' || value === 'Tier 2' || value === 'Tier 3') {
      this.selectedTier.set(value);
    }
  }

  onNightsChange(value: number | null): void {
    const clamped = Math.min(30, Math.max(1, Math.round(value ?? 1)));
    this.nights.set(clamped);
  }

  onSliderChange(value: number | readonly number[]): void {
    const num = typeof value === 'number' ? value : (value[0] ?? 1);
    this.onNightsChange(num);
  }

  copySummary(): void {
    const summary = `Expense Policy Pre-Calculation:
Destination: ${this.selectedTier()}
Duration: ${this.nights()} nights (${this.nights() + 1} per-diem days)
Hotel Cap: \$${this.nightlyCap()}/night (\$${this.nights() * this.nightlyCap()} total)
Per Diem: \$${this.dailyPerDiem()}/day (\$${(this.nights() + 1) * this.dailyPerDiem()} total)
Estimated Max Allowance: \$${this.totalAllowance()}`;

    void this.clipboard.copy(summary);
  }
}
