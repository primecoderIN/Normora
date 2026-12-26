import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FastUiToastService } from '@primecoderin/fast-ui-angular';
import {
  PlanTierType,
  SubscriptionService,
  SubscriptionUsageDto,
  TenantBillingDetailsDto,
} from '@core/services/subscription.service';
import { UserService } from '@core/services/user.service';
import { ApiMessages } from '@core/constants/api-messages';
import { downloadBlob } from '@core/utils/download.utils';
import {
  BillingCycle,
  BillingInvoiceItem,
  CurrencyConfig,
  PlanTierDefinition,
} from '../models/subscription.models';
import { SUPPORTED_CURRENCIES, detectLocalCurrency } from '../helpers/subscription-currency.helper';
import { createPlanTierDefinitions } from '../helpers/subscription-plans.helper';

/**
 * Component-scoped feature facade owning all subscription signals, quota calculations,
 * billing mutations, invoice downloads, and currency persistence (SRP).
 */
@Injectable()
export class SubscriptionFacadeService {
  private readonly subscriptionService = inject(SubscriptionService);
  private readonly toastService = inject(FastUiToastService);
  private readonly userService = inject(UserService);
  private readonly destroyRef = inject(DestroyRef);

  readonly billingCycle = signal<BillingCycle>('monthly');
  readonly usage = signal<SubscriptionUsageDto | null>(null);
  readonly isLoading = signal(true);
  readonly isUpdating = signal(false);
  readonly selectedTierLoading = signal<PlanTierType | null>(null);
  readonly errorMessage = signal<string | null>(null);

  readonly currencies = SUPPORTED_CURRENCIES;
  readonly selectedCurrency = signal<string>(detectLocalCurrency());
  readonly isDetectedCurrency = signal<boolean>(true);
  readonly isWorkspaceCurrency = signal<boolean>(false);

  readonly billingEmail = signal('');
  readonly companyLegalName = signal('');
  readonly taxId = signal('');
  readonly billingAddress = signal('');
  readonly isSavingSettings = signal(false);
  readonly isTogglingAutoRenew = signal(false);

  readonly invoices = signal<BillingInvoiceItem[]>([]);

  readonly activeCurrencyConfig = computed<CurrencyConfig>(() =>
    this.currencies.find(c => c.code === this.selectedCurrency()) || this.currencies[0]
  );

  readonly activePlanTier = computed<PlanTierType>(() => this.usage()?.planTier ?? 'Free');

  readonly currentPlanName = computed(() => {
    const tier = this.activePlanTier();
    if (tier === 'Enterprise') return 'Enterprise';
    if (tier === 'Pro') return 'Pro Workspace';
    return 'Starter / Free';
  });

  readonly currentPlanDescription = computed(() => {
    const tier = this.activePlanTier();
    if (tier === 'Enterprise') return 'Maximum scale, custom quotas, and enterprise-grade compliance.';
    if (tier === 'Pro') return 'Expanded capacity with department scoping for growing organizations.';
    return 'Essential AI knowledge base for small teams getting started.';
  });

  readonly isFreePlan = computed(() => {
    const tier = this.usage()?.planTier;
    return !tier || tier === 'Free';
  });

  readonly hasActiveSubscription = computed(() => this.usage()?.hasActiveSubscription ?? false);

  readonly activeSubscriptionCycle = computed<BillingCycle | null>(() => {
    if (this.isFreePlan()) return null;
    const latestCycle = this.invoices()[0]?.cycle?.toLowerCase() ?? '';
    return latestCycle.includes('annual') || latestCycle.includes('year') ? 'annual' : 'monthly';
  });

  readonly currentPlanBillingLabel = computed(() => {
    const cycle = this.activeSubscriptionCycle();
    if (!cycle) return 'No recurring billing';
    return cycle === 'annual' ? 'Annual' : 'Monthly';
  });

  readonly currentPlanPriceFormatted = computed(() => {
    const tier = this.activePlanTier();
    const curr = this.activeCurrencyConfig();
    const isAnnual = this.activeSubscriptionCycle() === 'annual';
    if (tier === 'Enterprise') {
      return isAnnual ? `${curr.enterprisePriceAnnual} / month` : `${curr.enterprisePriceMonthly} / month`;
    }
    if (tier === 'Pro') {
      return isAnnual ? `${curr.proPriceAnnual} / month` : `${curr.proPriceMonthly} / month`;
    }
    return `${curr.symbol}0 / month`;
  });

  readonly renewalDateFormatted = computed(() => {
    const u = this.usage();
    if (this.isFreePlan() || !u?.hasActiveSubscription) return null;
    return u.currentPeriodEndUtc || u.validUntil || null;
  });

  readonly planDefinitions = computed<PlanTierDefinition[]>(() =>
    createPlanTierDefinitions(this.activeCurrencyConfig(), this.billingCycle() === 'annual')
  );

  readonly docPercent = computed(() => {
    const u = this.usage();
    if (!u || !u.maxDocuments) return 0;
    return Math.min(100, (u.currentDocuments / u.maxDocuments) * 100);
  });

  readonly empPercent = computed(() => {
    const u = this.usage();
    if (!u || !u.maxEmployees) return 0;
    return Math.min(100, (u.currentEmployees / u.maxEmployees) * 100);
  });

  readonly storagePercent = computed(() => {
    const u = this.usage();
    if (!u || !u.maxStorageBytes) return 0;
    return Math.min(100, (u.currentStorageBytes / u.maxStorageBytes) * 100);
  });

  private readonly tierHierarchy: Record<PlanTierType, number> = {
    Free: 0,
    Pro: 1,
    Enterprise: 2,
  };

  isDowngrade(tier: PlanTierType): boolean {
    return (this.tierHierarchy[tier] ?? 0) < (this.tierHierarchy[this.activePlanTier()] ?? 0);
  }

  initBillingDetails(): void {
    const user = this.userService.currentUser();
    if (user) {
      this.billingEmail.set(user.email || '');
      this.companyLegalName.set(this.userService.activeTenantName() || '');
    }

    this.subscriptionService
      .getBillingDetails()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (details) => {
          if (!details) return;
          if (details.billingEmail) this.billingEmail.set(details.billingEmail);
          if (details.companyLegalName) this.companyLegalName.set(details.companyLegalName);
          if (details.taxId) this.taxId.set(details.taxId);
          if (details.billingAddress) this.billingAddress.set(details.billingAddress);
        },
        error: () => {
          // Leave fields at authentic workspace/user defaults.
        },
      });
  }

  loadUsage(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.subscriptionService
      .getUsage()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.usage.set(data);
          if (data.currency) {
            const upper = data.currency.toUpperCase();
            if (this.currencies.some(c => c.code === upper)) {
              this.selectedCurrency.set(upper);
              this.isWorkspaceCurrency.set(true);
              this.isDetectedCurrency.set(false);
            }
          }
          this.isLoading.set(false);
        },
        error: () => {
          this.errorMessage.set(ApiMessages.BillingUsageLoadFailed);
          this.isLoading.set(false);
        },
      });

    this.loadInvoices();
  }

  loadInvoices(): void {
    this.subscriptionService
      .getInvoices()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (invoiceList) => {
          if (!invoiceList) return;
          this.invoices.set(
            invoiceList.map(inv => ({
              id: inv.id,
              invoiceNumber: inv.invoiceNumber,
              date: new Date(inv.date),
              tier: inv.tier,
              amount: inv.amount,
              currency: inv.currency,
              cycle: inv.cycle,
              status: inv.status,
            }))
          );
        },
        error: () => {
          // Retain current invoices on background refresh failure.
        },
      });
  }

  setCurrency(code: string): void {
    const previousCode = this.selectedCurrency();
    const previousDetected = this.isDetectedCurrency();
    const previousWorkspace = this.isWorkspaceCurrency();
    if (previousCode === code) return;

    this.selectedCurrency.set(code);
    this.isDetectedCurrency.set(false);
    this.isWorkspaceCurrency.set(true);

    this.subscriptionService
      .updateCurrency(code)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          if (updated) this.usage.set(updated);
          this.toastService.success(
            `${ApiMessages.CurrencyUpdated.summary}: ${ApiMessages.CurrencyUpdated.detail(code)}`
          );
        },
        error: () => {
          this.selectedCurrency.set(previousCode);
          this.isDetectedCurrency.set(previousDetected);
          this.isWorkspaceCurrency.set(previousWorkspace);
          this.toastService.error(
            `${ApiMessages.CurrencyUpdateFailed.summary}: ${ApiMessages.CurrencyUpdateFailed.detail}`
          );
        },
      });
  }

  startUpgradeCheckout(tier: PlanTierType): void {
    this.isUpdating.set(true);
    this.selectedTierLoading.set(tier);

    this.subscriptionService
      .createCheckoutSession(tier, this.selectedCurrency().toLowerCase(), this.billingCycle())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (session) => {
          if (session?.actionUrl) {
            this.subscriptionService.submitPaymentForm(session);
          } else {
            this.isUpdating.set(false);
            this.selectedTierLoading.set(null);
          }
        },
        error: () => {
          this.isUpdating.set(false);
          this.selectedTierLoading.set(null);
          this.toastService.error(
            `${ApiMessages.CheckoutFailed.summary}: ${ApiMessages.CheckoutFailed.detail}`
          );
        },
      });
  }

  downgradeTier(tier: PlanTierType, onComplete: () => void): void {
    this.isUpdating.set(true);
    this.subscriptionService
      .updateTier(tier)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.usage.set(updated);
          this.isUpdating.set(false);
          onComplete();
          this.toastService.success(
            `${ApiMessages.SubscriptionDowngradeSuccess.summary}: ${ApiMessages.SubscriptionDowngradeSuccess.detail(tier)}`
          );
        },
        error: () => {
          this.isUpdating.set(false);
          onComplete();
          this.toastService.error(
            `${ApiMessages.SubscriptionDowngradeFailed.summary}: ${ApiMessages.SubscriptionDowngradeFailed.detail}`
          );
        },
      });
  }

  cancelSubscription(onComplete: () => void): void {
    if (this.isFreePlan() || !this.hasActiveSubscription()) {
      onComplete();
      this.toastService.info(
        `${ApiMessages.CannotCancelFreePlan.summary}: ${ApiMessages.CannotCancelFreePlan.detail}`
      );
      return;
    }

    this.isUpdating.set(true);
    this.subscriptionService
      .cancelSubscription()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.usage.set(updated);
          this.isUpdating.set(false);
          onComplete();
          this.toastService.success(
            `${ApiMessages.SubscriptionCancelled.summary}: ${ApiMessages.SubscriptionCancelled.detail}`
          );
        },
        error: () => {
          this.isUpdating.set(false);
          onComplete();
          this.toastService.error(
            `${ApiMessages.SubscriptionCancelFailed.summary}: ${ApiMessages.SubscriptionCancelFailed.detail}`
          );
        },
      });
  }

  reactivateSubscription(): void {
    if (this.isFreePlan() || !this.hasActiveSubscription()) {
      this.toastService.info(
        `${ApiMessages.CannotReactivateFreePlan.summary}: ${ApiMessages.CannotReactivateFreePlan.detail}`
      );
      return;
    }

    this.isUpdating.set(true);
    this.subscriptionService
      .reactivateSubscription()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.usage.set(updated);
          this.isUpdating.set(false);
          this.toastService.success(
            `${ApiMessages.SubscriptionReactivated.summary}: ${ApiMessages.SubscriptionReactivated.detail}`
          );
        },
        error: () => {
          this.isUpdating.set(false);
          this.toastService.error(
            `${ApiMessages.SubscriptionReactivateFailed.summary}: ${ApiMessages.SubscriptionReactivateFailed.detail}`
          );
        },
      });
  }

  downloadInvoice(invoice?: BillingInvoiceItem): void {
    const targetId = invoice?.id || 'latest';
    const invoiceNum = invoice?.invoiceNumber || 'tax-invoice-latest';

    if (invoice) {
      this.toastService.info(
        `${ApiMessages.InvoicePreparing.summary}: ${ApiMessages.InvoicePreparing.detail(invoiceNum)}`
      );
    }

    this.subscriptionService
      .downloadInvoiceFile(targetId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (blob) => {
          downloadBlob(blob, `${invoiceNum}.html`);
          this.toastService.success(
            `${ApiMessages.InvoiceDownloaded.summary}: ${ApiMessages.InvoiceDownloaded.detail(invoiceNum)}`
          );
        },
        error: () => {
          this.toastService.error(
            `${ApiMessages.InvoiceDownloadFailed.summary}: ${ApiMessages.InvoiceDownloadFailed.detail}`
          );
        },
      });
  }

  saveBillingSettings(details: TenantBillingDetailsDto): void {
    this.isSavingSettings.set(true);
    this.subscriptionService
      .updateBillingDetails(details)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.isSavingSettings.set(false);
          if (updated) {
            this.billingEmail.set(updated.billingEmail);
            this.companyLegalName.set(updated.companyLegalName);
            this.taxId.set(updated.taxId);
            this.billingAddress.set(updated.billingAddress);
          }
          this.toastService.success(
            `${ApiMessages.BillingSettingsSaved.summary}: ${ApiMessages.BillingSettingsSaved.detail}`
          );
        },
        error: () => {
          this.isSavingSettings.set(false);
          this.toastService.error(
            `${ApiMessages.BillingSettingsSaveFailed.summary}: ${ApiMessages.BillingSettingsSaveFailed.detail}`
          );
        },
      });
  }

  toggleAutoRenew(enabled: boolean): void {
    this.isTogglingAutoRenew.set(true);
    this.subscriptionService
      .toggleAutoRenew(enabled)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.isTogglingAutoRenew.set(false);
          if (updated) this.usage.set(updated);
          this.toastService.success(
            `${ApiMessages.AutoRenewUpdated.summary}: ${ApiMessages.AutoRenewUpdated.detail}`
          );
        },
        error: () => {
          this.isTogglingAutoRenew.set(false);
          this.toastService.error(
            `${ApiMessages.AutoRenewFailed.summary}: ${ApiMessages.AutoRenewFailed.detail}`
          );
        },
      });
  }
}
