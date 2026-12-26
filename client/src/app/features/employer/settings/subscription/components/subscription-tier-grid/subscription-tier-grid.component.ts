import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FastButtonComponent,
  FastIconComponent,
  FastSegmentedControlComponent,
  FastTagComponent,
  SegmentedItem,
} from '@primecoderin/fast-ui-angular';
import { CircleCheck, Compass, Crown, Server } from 'lucide';
import { PlanTierType } from '@core/services/subscription.service';
import { BillingCycle, PlanTierDefinition } from '../../models/subscription.models';

/**
 * Displays the Monthly/Annual billing cycle switch and workspace plan tier comparison cards.
 */
@Component({
  selector: 'app-subscription-tier-grid',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FastButtonComponent,
    FastIconComponent,
    FastSegmentedControlComponent,
    FastTagComponent,
  ],
  template: `
    <div id="workspace-tiers" class="space-y-4 pt-1">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="text-base sm:text-lg font-bold text-slate-900 dark:text-white m-0">
            Choose Your Workspace Tier
          </h2>
          <p class="text-xs text-slate-500 dark:text-slate-400 m-0 mt-0.5">
            Upgrade or downgrade your plan based on your organization's needs.
          </p>
        </div>

        <fast-segmented-control
          [items]="billingCycleItems"
          [value]="billingCycle()"
          (valueChange)="onCycleSegmentChange($event)"
          size="small"
          aria-label="Billing cycle"
          className="self-start sm:self-auto"
        />
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        @for (plan of planDefinitions(); track plan.tier) {
          <div
            class="rounded-2xl p-5 flex flex-col justify-between border transition-colors duration-200 relative bg-white dark:bg-slate-900"
            [ngClass]="[
              isTierCurrent(plan.tier)
                ? 'border-purple-500 dark:border-purple-500 ring-2 ring-purple-500/25 shadow-md'
                : plan.isPopular
                  ? 'border-slate-300 dark:border-slate-700 shadow-sm hover:border-primary-400 dark:hover:border-primary-500'
                  : 'border-slate-200 dark:border-slate-800 shadow-xs hover:border-slate-300 dark:hover:border-slate-700'
            ]"
          >
            @if (plan.isPopular) {
              <div class="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-linear-to-r from-primary-600 to-indigo-600 text-white text-[10px] font-extrabold uppercase tracking-widest py-0.5 px-3 rounded-full shadow-xs">
                Most Popular
              </div>
            }

            <div class="space-y-4">
              <div class="flex items-start justify-between gap-2.5">
                <div class="flex items-center gap-2.5">
                  <div
                    class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                    [ngClass]="{
                      'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400': plan.tier === 'Free',
                      'bg-blue-500/10 text-blue-600 dark:text-blue-400': plan.tier === 'Pro',
                      'bg-pink-500/10 text-pink-600 dark:text-pink-400': plan.tier === 'Enterprise'
                    }"
                  >
                    @if (plan.tier === 'Free') {
                      <fast-icon [icon]="compassIcon" className="w-4 h-4" />
                    } @else if (plan.tier === 'Pro') {
                      <fast-icon [icon]="serverIcon" className="w-4 h-4" />
                    } @else {
                      <fast-icon [icon]="crownIcon" className="w-4 h-4" />
                    }
                  </div>
                  <h3 class="text-sm font-extrabold text-slate-900 dark:text-white m-0">
                    {{ plan.name }}
                  </h3>
                </div>

                @if (isTierCurrent(plan.tier)) {
                  <fast-tag tone="success" size="small" icon="check">Current</fast-tag>
                }
              </div>

              <p class="text-xs text-slate-500 dark:text-slate-400 min-h-8 leading-relaxed m-0">
                {{ plan.description }}
              </p>

              <div class="space-y-1 pb-2 border-b border-slate-100 dark:border-slate-800">
                <div class="flex items-baseline gap-1.5">
                  <span class="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                    {{ plan.price }}
                  </span>
                  <span class="text-xs text-slate-500 dark:text-slate-400 font-medium">
                    / month
                  </span>
                </div>
                @if (plan.billedTotalFormatted && plan.tier !== 'Free') {
                  <div class="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {{ plan.billedTotalFormatted }}
                  </div>
                }
              </div>

              <div class="space-y-2">
                <div class="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <fast-icon [icon]="circleCheckIcon" className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span>{{ plan.maxDocs }}</span>
                </div>
                <div class="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <fast-icon [icon]="circleCheckIcon" className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span>{{ plan.maxMembers }}</span>
                </div>
                <div class="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <fast-icon [icon]="circleCheckIcon" className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span>{{ plan.maxStorage }}</span>
                </div>
              </div>
            </div>

            <div class="pt-5">
              @if (isTierCurrent(plan.tier)) {
                <fast-button variant="secondary" size="small" [fullWidth]="true" [disabled]="true">
                  Current Plan
                </fast-button>
              } @else if (isTierDowngrade(plan.tier)) {
                <fast-button
                  variant="outline"
                  size="small"
                  [fullWidth]="true"
                  [disabled]="isUpdating()"
                  (clicked)="onSelectPlan.emit(plan.tier)"
                >
                  Downgrade
                </fast-button>
              } @else {
                <fast-button
                  variant="primary"
                  size="small"
                  [fullWidth]="true"
                  [isLoading]="selectedTierLoading() === plan.tier"
                  [disabled]="isUpdating()"
                  (clicked)="onSelectPlan.emit(plan.tier)"
                >
                  @if (isFreePlan()) {
                    Subscribe • {{ plan.priceLabel }}
                  } @else {
                    Upgrade • {{ plan.priceLabel }}
                  }
                </fast-button>
              }
            </div>
          </div>
        }
      </div>
    </div>
  `
})
export class SubscriptionTierGridComponent {
  protected readonly circleCheckIcon = CircleCheck;
  protected readonly compassIcon = Compass;
  protected readonly crownIcon = Crown;
  protected readonly serverIcon = Server;

  readonly billingCycleItems: readonly SegmentedItem[] = [
    { value: 'monthly', label: 'Monthly' },
    { value: 'annual', label: 'Annual (Save 20%)' },
  ];

  activePlanTier = input<PlanTierType>('Free');
  billingCycle = input<BillingCycle>('monthly');
  planDefinitions = input<PlanTierDefinition[]>([]);
  isFreePlan = input<boolean>(true);
  isUpdating = input<boolean>(false);
  selectedTierLoading = input<PlanTierType | null>(null);

  onBillingCycleChange = output<BillingCycle>();
  onSelectPlan = output<PlanTierType>();

  private readonly tierHierarchy: Record<PlanTierType, number> = {
    Free: 0,
    Pro: 1,
    Enterprise: 2,
  };

  onCycleSegmentChange(value: string): void {
    if (value === 'monthly' || value === 'annual') {
      this.onBillingCycleChange.emit(value);
    }
  }

  isTierCurrent(tier: PlanTierType): boolean {
    return this.activePlanTier() === tier;
  }

  isTierDowngrade(tier: PlanTierType): boolean {
    return (this.tierHierarchy[tier] ?? 0) < (this.tierHierarchy[this.activePlanTier()] ?? 0);
  }
}
