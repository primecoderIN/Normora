import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import {
  FastButtonComponent,
  FastIconComponent,
  FastProgressBarComponent,
  FastStatusBadgeComponent,
  FastTagComponent,
} from '@primecoderin/fast-ui-angular';
import {
  ArrowLeftRight,
  ArrowRight,
  Calendar,
  CalendarPlus,
  Crown,
  Database,
  FileText,
  Info,
  RefreshCw,
  Settings,
  Users,
  Wallet,
  Zap,
} from 'lucide';
import { PlanTierType, SubscriptionUsageDto } from '@core/services/subscription.service';
import { formatBytes, formatPercent } from '@core/utils/format.utils';
import { BillingCycle, CurrencyConfig, PlanTierDefinition, SubscriptionTab } from '../../models/subscription.models';
import { SUPPORTED_CURRENCIES } from '../../helpers/subscription-currency.helper';
import { SubscriptionTierGridComponent } from '../subscription-tier-grid/subscription-tier-grid.component';
import { SubscriptionSidebarComponent } from '../subscription-sidebar/subscription-sidebar.component';

@Component({
  selector: 'app-subscription-overview',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    DatePipe,
    DecimalPipe,
    FastButtonComponent,
    FastIconComponent,
    FastProgressBarComponent,
    FastStatusBadgeComponent,
    FastTagComponent,
    SubscriptionTierGridComponent,
    SubscriptionSidebarComponent,
  ],
  templateUrl: './subscription-overview.component.html'
})
export class SubscriptionOverviewComponent {
  protected readonly arrowLeftRightIcon = ArrowLeftRight;
  protected readonly arrowRightIcon = ArrowRight;
  protected readonly calendarIcon = Calendar;
  protected readonly calendarPlusIcon = CalendarPlus;
  protected readonly crownIcon = Crown;
  protected readonly databaseIcon = Database;
  protected readonly fileTextIcon = FileText;
  protected readonly infoIcon = Info;
  protected readonly refreshIcon = RefreshCw;
  protected readonly settingsIcon = Settings;
  protected readonly usersIcon = Users;
  protected readonly walletIcon = Wallet;
  protected readonly zapIcon = Zap;

  protected readonly formatBytes = formatBytes;
  protected readonly formatPercent = formatPercent;

  usage = input<SubscriptionUsageDto | null>(null);
  billingCycle = input<BillingCycle>('monthly');
  selectedCurrency = input<string>('INR');
  currencies = input<CurrencyConfig[]>(SUPPORTED_CURRENCIES);
  planDefinitions = input<PlanTierDefinition[]>([]);
  currentPlanName = input<string>('');
  currentPlanDescription = input<string>('');
  currentPlanPriceFormatted = input<string>('');
  currentPlanBillingLabel = input<string>('Standard');
  renewalDateFormatted = input<string | null>(null);
  isUpdating = input<boolean>(false);
  selectedTierLoading = input<PlanTierType | null>(null);
  docPercent = input<number>(0);
  empPercent = input<number>(0);
  storagePercent = input<number>(0);
  isFreePlan = input<boolean>(true);

  onBillingCycleChange = output<BillingCycle>();
  onCurrencyChange = output<string>();
  onSelectPlan = output<PlanTierType>();
  onScrollToPlanTiers = output<void>();
  onSetTab = output<SubscriptionTab>();
  onOpenQuotaDetails = output<void>();
  onOpenCancelModal = output<void>();
  onReactivateSubscription = output<void>();
  onOpenSupportModal = output<void>();
  onDownloadLatestInvoice = output<void>();

  readonly activePlanTier = computed<PlanTierType>(() => this.usage()?.planTier ?? 'Free');

  readonly remainingDocuments = computed(() => {
    const u = this.usage();
    return u ? Math.max(0, u.maxDocuments - u.currentDocuments) : 0;
  });

  readonly remainingEmployees = computed(() => {
    const u = this.usage();
    return u ? Math.max(0, u.maxEmployees - u.currentEmployees) : 0;
  });

  readonly remainingStorageBytes = computed(() => {
    const u = this.usage();
    return u ? Math.max(0, u.maxStorageBytes - u.currentStorageBytes) : 0;
  });

  getProgressTone(percent: number): 'brand' | 'warning' | 'error' {
    if (percent >= 100) return 'error';
    if (percent >= 80) return 'warning';
    return 'brand';
  }

  getBadgeTone(percent: number): 'success' | 'warning' | 'error' {
    if (percent >= 100) return 'error';
    if (percent >= 80) return 'warning';
    return 'success';
  }
}
