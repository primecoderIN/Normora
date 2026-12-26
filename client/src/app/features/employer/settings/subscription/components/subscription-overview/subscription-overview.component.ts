import { Component, computed, input, output, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import {
  FastButtonComponent,
  FastIconComponent,
  FastProgressBarComponent,
  FastSegmentedControlComponent,
  FastSelectFieldComponent,
  FastStatusBadgeComponent,
  FastTagComponent,
  SegmentedItem,
  SelectOption,
} from '@primecoderin/fast-ui-angular';
import {
  ArrowLeftRight,
  ArrowRight,
  Calendar,
  CalendarPlus,
  ChevronRight,
  CircleCheck,
  CircleMinus,
  CircleX,
  Clock,
  Compass,
  CreditCard,
  Crown,
  Database,
  Download,
  FileText,
  Headphones,
  Info,
  Mail,
  Pencil,
  Receipt,
  RefreshCw,
  Server,
  Settings,
  Shield,
  Users,
  Wallet,
  Zap,
} from 'lucide';
import { PlanTierType, SubscriptionUsageDto } from '@core/services/subscription.service';
import { BillingCycle, CurrencyConfig, PlanTierDefinition, SubscriptionTab } from '../../models/subscription.models';
import { SUPPORTED_CURRENCIES } from '../../helpers/subscription-currency.helper';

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
    FastSegmentedControlComponent,
    FastSelectFieldComponent,
    FastStatusBadgeComponent,
    FastTagComponent,
  ],
  templateUrl: './subscription-overview.component.html'
})
export class SubscriptionOverviewComponent {
  protected readonly arrowLeftRightIcon = ArrowLeftRight;
  protected readonly arrowRightIcon = ArrowRight;
  protected readonly calendarIcon = Calendar;
  protected readonly calendarPlusIcon = CalendarPlus;
  protected readonly chevronRightIcon = ChevronRight;
  protected readonly circleCheckIcon = CircleCheck;
  protected readonly circleMinusIcon = CircleMinus;
  protected readonly circleXIcon = CircleX;
  protected readonly clockIcon = Clock;
  protected readonly compassIcon = Compass;
  protected readonly creditCardIcon = CreditCard;
  protected readonly crownIcon = Crown;
  protected readonly databaseIcon = Database;
  protected readonly downloadIcon = Download;
  protected readonly fileTextIcon = FileText;
  protected readonly headphonesIcon = Headphones;
  protected readonly infoIcon = Info;
  protected readonly mailIcon = Mail;
  protected readonly pencilIcon = Pencil;
  protected readonly receiptIcon = Receipt;
  protected readonly refreshIcon = RefreshCw;
  protected readonly serverIcon = Server;
  protected readonly settingsIcon = Settings;
  protected readonly shieldIcon = Shield;
  protected readonly usersIcon = Users;
  protected readonly walletIcon = Wallet;
  protected readonly zapIcon = Zap;

  readonly billingCycleItems: readonly SegmentedItem[] = [
    { value: 'monthly', label: 'Monthly' },
    { value: 'annual', label: 'Annual (Save 20%)' },
  ];

  usage = input<SubscriptionUsageDto | null>(null);
  billingCycle = input<BillingCycle>('monthly');
  selectedCurrency = input<string>('INR');
  currencies = input<CurrencyConfig[]>(SUPPORTED_CURRENCIES);
  planDefinitions = input<PlanTierDefinition[]>([]);
  currentPlanName = input<string>('');
  currentPlanDescription = input<string>('');
  currentPlanPriceFormatted = input<string>('');
  renewalDateFormatted = input<string | null>(null);
  isUpdating = input<boolean>(false);
  selectedTierLoading = input<PlanTierType | null>(null);
  docPercent = input<number>(0);
  empPercent = input<number>(0);
  storagePercent = input<number>(0);
  isFreePlan = input<boolean>(true);

  readonly currencyOptions = computed<SelectOption[]>(() =>
    this.currencies().map(c => ({
      value: c.code,
      label: `${c.flag} ${c.label}`,
    }))
  );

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

  private readonly tierHierarchy: Record<PlanTierType, number> = {
    Free: 0,
    Pro: 1,
    Enterprise: 2
  };

  onCycleSegmentChange(value: string): void {
    if (value === 'monthly' || value === 'annual') {
      this.onBillingCycleChange.emit(value);
    }
  }

  get activePlanTier(): PlanTierType {
    return this.usage()?.planTier ?? 'Free';
  }

  isTierCurrent(tier: PlanTierType): boolean {
    return this.activePlanTier === tier;
  }

  isTierDowngrade(tier: PlanTierType): boolean {
    return (this.tierHierarchy[tier] ?? 0) < (this.tierHierarchy[this.activePlanTier] ?? 0);
  }

  formatPercent(current: number, max: number): string {
    if (!max || max <= 0 || current <= 0) return '0%';
    const ratio = (current / max) * 100;
    if (ratio < 0.01) return '< 0.01%';
    if (ratio < 1) return ratio.toFixed(2) + '%';
    return Math.round(ratio) + '%';
  }

  formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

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
