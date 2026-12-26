import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  PLATFORM_ID,
  inject,
  signal,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { PlanTierType, TenantBillingDetailsDto } from '@core/services/subscription.service';
import { UserService } from '@core/services/user.service';
import { ApiMessages } from '@core/constants/api-messages';
import {
  FastAlertComponent,
  FastAvatarComponent,
  FastIconComponent,
  FastSegmentedControlComponent,
  FastSkeletonCardComponent,
  FastUiToastService,
  SegmentedItem,
} from '@primecoderin/fast-ui-angular';
import { Bell, CreditCard } from 'lucide';
import {
  BillingCycle,
  BillingInvoiceItem,
  SubscriptionTab,
} from './models/subscription.models';
import { SubscriptionFacadeService } from './services/subscription-facade.service';
import { SubscriptionOverviewComponent } from './components/subscription-overview/subscription-overview.component';
import { SubscriptionInvoicesComponent } from './components/subscription-invoices/subscription-invoices.component';
import { SubscriptionSettingsComponent } from './components/subscription-settings/subscription-settings.component';
import { SubscriptionModalsComponent } from './components/subscription-modals/subscription-modals.component';

export type { SubscriptionTab, BillingCycle, PlanTierDefinition, CurrencyConfig, BillingInvoiceItem } from './models/subscription.models';
export { SUPPORTED_CURRENCIES } from './helpers/subscription-currency.helper';

@Component({
  selector: 'app-subscription',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [SubscriptionFacadeService],
  imports: [
    CommonModule,
    FastAlertComponent,
    FastAvatarComponent,
    FastIconComponent,
    FastSegmentedControlComponent,
    FastSkeletonCardComponent,
    SubscriptionOverviewComponent,
    SubscriptionInvoicesComponent,
    SubscriptionSettingsComponent,
    SubscriptionModalsComponent,
  ],
  templateUrl: './subscription.component.html'
})
export class SubscriptionComponent implements OnInit {
  protected readonly bellIcon = Bell;
  protected readonly creditCardIcon = CreditCard;

  protected readonly facade = inject(SubscriptionFacadeService);
  private readonly toastService = inject(FastUiToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);
  public readonly userService = inject(UserService);

  readonly tabItems: readonly SegmentedItem[] = [
    { value: 'overview', label: 'Overview', icon: 'dashboard' },
    { value: 'history', label: 'Billing History', icon: 'billing' },
    { value: 'invoices', label: 'Invoices', icon: 'invoices' },
    { value: 'settings', label: 'Settings', icon: 'settings' },
  ];

  activeTab = signal<SubscriptionTab>('overview');
  showQuotaDetails = signal(false);
  showCancelModal = signal(false);
  showDowngradeModal = signal(false);
  pendingDowngradeTier = signal<PlanTierType | null>(null);
  showSupportModal = signal(false);

  // Delegated facade signals exposed cleanly to template bindings
  readonly billingCycle = this.facade.billingCycle;
  readonly usage = this.facade.usage;
  readonly isLoading = this.facade.isLoading;
  readonly isUpdating = this.facade.isUpdating;
  readonly selectedTierLoading = this.facade.selectedTierLoading;
  readonly errorMessage = this.facade.errorMessage;
  readonly currencies = this.facade.currencies;
  readonly selectedCurrency = this.facade.selectedCurrency;
  readonly billingEmail = this.facade.billingEmail;
  readonly companyLegalName = this.facade.companyLegalName;
  readonly taxId = this.facade.taxId;
  readonly billingAddress = this.facade.billingAddress;
  readonly isSavingSettings = this.facade.isSavingSettings;
  readonly isTogglingAutoRenew = this.facade.isTogglingAutoRenew;
  readonly invoices = this.facade.invoices;
  readonly currentPlanName = this.facade.currentPlanName;
  readonly currentPlanDescription = this.facade.currentPlanDescription;
  readonly currentPlanPriceFormatted = this.facade.currentPlanPriceFormatted;
  readonly currentPlanBillingLabel = this.facade.currentPlanBillingLabel;
  readonly renewalDateFormatted = this.facade.renewalDateFormatted;
  readonly planDefinitions = this.facade.planDefinitions;
  readonly docPercent = this.facade.docPercent;
  readonly empPercent = this.facade.empPercent;
  readonly storagePercent = this.facade.storagePercent;
  readonly isFreePlan = this.facade.isFreePlan;

  ngOnInit(): void {
    this.handleRouteParams();
    this.facade.loadUsage();
    this.facade.initBillingDetails();
  }

  onTabSegmentChange(value: string): void {
    if (value === 'overview' || value === 'history' || value === 'invoices' || value === 'settings') {
      this.setTab(value);
    }
  }

  setTab(tab: SubscriptionTab): void {
    this.activeTab.set(tab);
    if (!isPlatformBrowser(this.platformId)) return;

    const main = document.querySelector('main');
    if (main) main.scrollTo({ top: 0, behavior: 'auto' });
    else window.scrollTo({ top: 0, behavior: 'auto' });
  }

  setBillingCycle(cycle: BillingCycle): void {
    this.facade.billingCycle.set(cycle);
  }

  setCurrency(code: string): void {
    this.facade.setCurrency(code);
  }

  loadUsage(): void {
    this.facade.loadUsage();
  }

  scrollToPlanTiers(): void {
    this.activeTab.set('overview');
    if (!isPlatformBrowser(this.platformId)) return;
    setTimeout(() => {
      document.getElementById('workspace-tiers')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  }

  selectPlan(tier: PlanTierType): void {
    if (this.facade.activePlanTier() === tier) return;
    if (this.facade.isDowngrade(tier)) {
      this.pendingDowngradeTier.set(tier);
      this.showDowngradeModal.set(true);
      return;
    }
    this.facade.startUpgradeCheckout(tier);
  }

  confirmDowngrade(): void {
    const tier = this.pendingDowngradeTier();
    if (!tier) return;
    this.facade.downgradeTier(tier, () => {
      this.showDowngradeModal.set(false);
      this.pendingDowngradeTier.set(null);
    });
  }

  openCancelModal(): void {
    if (this.facade.isFreePlan() || !this.facade.hasActiveSubscription()) {
      this.toastService.info(
        `${ApiMessages.CannotCancelFreePlan.summary}: ${ApiMessages.CannotCancelFreePlan.detail}`
      );
      return;
    }
    this.showCancelModal.set(true);
  }

  confirmCancelSubscription(): void {
    this.facade.cancelSubscription(() => this.showCancelModal.set(false));
  }

  reactivateSubscription(): void {
    this.facade.reactivateSubscription();
  }

  downloadInvoice(invoice: BillingInvoiceItem): void {
    this.facade.downloadInvoice(invoice);
  }

  downloadLatestInvoice(): void {
    this.facade.downloadInvoice(this.invoices()[0]);
  }

  saveBillingSettings(details: TenantBillingDetailsDto): void {
    this.facade.saveBillingSettings(details);
  }

  toggleAutoRenew(enabled: boolean): void {
    this.facade.toggleAutoRenew(enabled);
  }

  submitSupportRequest(req: { subject: string; message: string }): void {
    const trimmedMessage = req.message.trim();
    if (!trimmedMessage) return;

    const workspace = this.userService.activeTenantName() || 'Normora Workspace';
    const subject = encodeURIComponent(
      `[Billing Support - ${workspace}] ${req.subject.trim() || 'Subscription Inquiry'}`
    );
    const body = encodeURIComponent(
      `${trimmedMessage}\n\n---\nWorkspace: ${workspace}\nCurrent Plan: ${this.currentPlanName()}`
    );

    if (isPlatformBrowser(this.platformId)) {
      window.location.href = `mailto:support@normora.io?subject=${subject}&body=${body}`;
    }

    this.showSupportModal.set(false);
    this.toastService.info(
      `${ApiMessages.SupportEmailDraftOpened.summary}: ${ApiMessages.SupportEmailDraftOpened.detail}`
    );
  }

  private handleRouteParams(): void {
    const status = this.route.snapshot.queryParamMap.get('status');
    const error = this.route.snapshot.queryParamMap.get('error');

    if (status === 'success') {
      this.toastService.success(
        `${ApiMessages.CheckoutSuccess.summary}: ${ApiMessages.CheckoutSuccess.detail}`
      );
      this.clearQueryParams();
    } else if (status === 'cancelled' || status === 'failed') {
      let decodedError: string = ApiMessages.CheckoutCancelled.detail;
      if (error) {
        try {
          decodedError = decodeURIComponent(error);
        } catch {
          decodedError = error;
        }
      }
      this.toastService.error(`${ApiMessages.CheckoutFailed.summary}: ${decodedError}`);
      this.clearQueryParams();
    }
  }

  private clearQueryParams(): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {},
      replaceUrl: true,
    });
  }
}
