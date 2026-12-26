import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FastButtonComponent,
  FastIconComponent,
  FastSelectFieldComponent,
  FastStatusBadgeComponent,
  SelectOption,
} from '@primecoderin/fast-ui-angular';
import {
  ArrowRight,
  ChevronRight,
  CircleX,
  CreditCard,
  Download,
  Headphones,
  Mail,
  Pencil,
  Receipt,
  RefreshCw,
  Shield,
  Zap,
} from 'lucide';
import { SubscriptionUsageDto } from '@core/services/subscription.service';
import { CurrencyConfig, SubscriptionTab } from '../../models/subscription.models';
import { SUPPORTED_CURRENCIES } from '../../helpers/subscription-currency.helper';

/**
 * Right-hand billing sidebar: currency preference, PayU trust card, quick actions, and support link.
 */
@Component({
  selector: 'app-subscription-sidebar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FastButtonComponent,
    FastIconComponent,
    FastSelectFieldComponent,
    FastStatusBadgeComponent,
  ],
  template: `
    <div class="space-y-5">
      <!-- Card 1: Billing & Payment -->
      <div class="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-4">
        <div class="flex items-center gap-2.5">
          <div class="w-8 h-8 rounded-lg bg-purple-500/10 text-primary-600 dark:text-primary-400 flex items-center justify-center">
            <fast-icon [icon]="creditCardIcon" className="w-4 h-4" />
          </div>
          <h3 class="text-sm font-bold text-slate-900 dark:text-white m-0">Billing &amp; Payment</h3>
        </div>

        <fast-select-field
          label="Default Currency"
          [options]="currencyOptions()"
          [value]="selectedCurrency()"
          (valueChange)="onCurrencyChange.emit($event)"
          size="small"
        />

        <div class="space-y-2">
          <span class="text-xs font-bold text-slate-700 dark:text-slate-300 block">
            Payment Processing
          </span>
          <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2.5">
                <div class="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <fast-icon [icon]="shieldIcon" className="w-4 h-4" />
                </div>
                <div>
                  <div class="text-xs font-bold text-slate-900 dark:text-white">PayU India Gateway</div>
                  <div class="text-[10px] text-slate-500 dark:text-slate-400">PCI-DSS Level 1 &bull; 256-bit TLS</div>
                </div>
              </div>
              <fast-status-badge size="small" tone="success" label="Active" [dot]="true" />
            </div>

            <div class="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
              <div class="flex items-center justify-between">
                <span class="text-slate-400">Supported Rails</span>
                <span class="font-semibold text-slate-700 dark:text-slate-200">UPI, NetBanking, Cards</span>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-slate-400">Card Vaulting</span>
                <span class="font-semibold text-slate-700 dark:text-slate-200">Zero-Card Storage (RBI Compliant)</span>
              </div>
            </div>
          </div>

          <p class="text-[11px] text-slate-400 dark:text-slate-500 m-0 leading-relaxed">
            Payment methods are chosen securely on PayU at checkout. Normora never stores raw card or banking credentials.
          </p>
        </div>
      </div>

      <!-- Card 2: Quick Actions -->
      <div class="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-3">
        <div class="flex items-center gap-2.5">
          <div class="w-8 h-8 rounded-lg bg-purple-500/10 text-primary-600 dark:text-primary-400 flex items-center justify-center">
            <fast-icon [icon]="zapIcon" className="w-4 h-4" />
          </div>
          <h3 class="text-sm font-bold text-slate-900 dark:text-white m-0">Quick Actions</h3>
        </div>

        <div class="space-y-1">
          <button
            type="button"
            (click)="onDownloadLatestInvoice.emit()"
            class="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/80 text-left text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer group"
          >
            <div class="flex items-center gap-2.5">
              <fast-icon [icon]="downloadIcon" className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
              <span>Download Latest Invoice</span>
            </div>
            <fast-icon [icon]="chevronRightIcon" className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
          </button>

          <button
            type="button"
            (click)="onSetTab.emit('history')"
            class="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/80 text-left text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer group"
          >
            <div class="flex items-center gap-2.5">
              <fast-icon [icon]="receiptIcon" className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
              <span>View Billing History</span>
            </div>
            <fast-icon [icon]="chevronRightIcon" className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
          </button>

          <button
            type="button"
            (click)="onSetTab.emit('settings')"
            class="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/80 text-left text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer group"
          >
            <div class="flex items-center gap-2.5">
              <fast-icon [icon]="pencilIcon" className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
              <span>Update Billing Information</span>
            </div>
            <fast-icon [icon]="chevronRightIcon" className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
          </button>

          @if (!isFreePlan() && usage()?.hasActiveSubscription) {
            @if (usage()?.cancelAtPeriodEnd) {
              <button
                type="button"
                [disabled]="isUpdating()"
                (click)="onReactivateSubscription.emit()"
                class="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-emerald-50 dark:hover:bg-emerald-950/20 text-left text-xs font-semibold text-emerald-600 dark:text-emerald-400 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group"
              >
                <div class="flex items-center gap-2.5">
                  <fast-icon [icon]="refreshIcon" className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Resume Subscription</span>
                </div>
                <fast-icon [icon]="chevronRightIcon" className="w-3.5 h-3.5 text-emerald-400 group-hover:translate-x-0.5 transition-transform" />
              </button>
            } @else {
              <button
                type="button"
                [disabled]="isUpdating()"
                (click)="onOpenCancelModal.emit()"
                class="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/20 text-left text-xs font-semibold text-rose-600 dark:text-rose-400 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group"
              >
                <div class="flex items-center gap-2.5">
                  <fast-icon [icon]="circleXIcon" className="w-3.5 h-3.5 text-rose-500" />
                  <span>Cancel Subscription</span>
                </div>
                <fast-icon [icon]="chevronRightIcon" className="w-3.5 h-3.5 text-rose-400 group-hover:translate-x-0.5 transition-transform" />
              </button>
            }
          } @else {
            <button
              type="button"
              (click)="onScrollToPlanTiers.emit()"
              class="w-full flex items-center justify-between p-2.5 rounded-xl bg-primary-50/70 dark:bg-primary-950/30 hover:bg-primary-100/80 dark:hover:bg-primary-900/40 text-left text-xs font-bold text-primary-600 dark:text-primary-400 transition-colors cursor-pointer group border border-primary-200/60 dark:border-primary-800/60"
            >
              <div class="flex items-center gap-2.5">
                <fast-icon [icon]="zapIcon" className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
                <span>Subscribe to Pro / Upgrade</span>
              </div>
              <fast-icon [icon]="arrowRightIcon" className="w-3.5 h-3.5 text-primary-500 group-hover:translate-x-0.5 transition-transform" />
            </button>
          }
        </div>
      </div>

      <!-- Card 3: Need Help? -->
      <div class="relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-3">
        <div class="flex items-center gap-2.5">
          <div class="w-8 h-8 rounded-lg bg-purple-500/10 text-primary-600 dark:text-primary-400 flex items-center justify-center">
            <fast-icon [icon]="headphonesIcon" className="w-4 h-4" />
          </div>
          <h3 class="text-sm font-bold text-slate-900 dark:text-white m-0">Need Help?</h3>
        </div>

        <p class="text-xs text-slate-500 dark:text-slate-400 m-0 leading-relaxed">
          Contact our support team for any subscription or billing queries.
        </p>

        <fast-button
          variant="outline"
          size="small"
          [icon]="mailIcon"
          (clicked)="onOpenSupportModal.emit()"
        >
          Contact Support
        </fast-button>
      </div>
    </div>
  `
})
export class SubscriptionSidebarComponent {
  protected readonly arrowRightIcon = ArrowRight;
  protected readonly chevronRightIcon = ChevronRight;
  protected readonly circleXIcon = CircleX;
  protected readonly creditCardIcon = CreditCard;
  protected readonly downloadIcon = Download;
  protected readonly headphonesIcon = Headphones;
  protected readonly mailIcon = Mail;
  protected readonly pencilIcon = Pencil;
  protected readonly receiptIcon = Receipt;
  protected readonly refreshIcon = RefreshCw;
  protected readonly shieldIcon = Shield;
  protected readonly zapIcon = Zap;

  usage = input<SubscriptionUsageDto | null>(null);
  selectedCurrency = input<string>('INR');
  currencies = input<CurrencyConfig[]>(SUPPORTED_CURRENCIES);
  isFreePlan = input<boolean>(true);
  isUpdating = input<boolean>(false);

  onCurrencyChange = output<string>();
  onSetTab = output<SubscriptionTab>();
  onDownloadLatestInvoice = output<void>();
  onOpenCancelModal = output<void>();
  onReactivateSubscription = output<void>();
  onScrollToPlanTiers = output<void>();
  onOpenSupportModal = output<void>();

  readonly currencyOptions = computed<SelectOption[]>(() =>
    this.currencies().map(c => ({
      value: c.code,
      label: `${c.flag} ${c.label}`,
    }))
  );
}
