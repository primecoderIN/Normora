import { ChangeDetectionStrategy, Component, effect, input, output, signal } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import {
  FastAlertComponent,
  FastButtonComponent,
  FastDialogComponent,
  FastIconComponent,
  FastProgressBarComponent,
  FastTextAreaFieldComponent,
  FastTextFieldComponent,
} from '@primecoderin/fast-ui-angular';
import { FastAutoFocusDirective } from '@primecoderin/fast-ui-angular/directives';
import { Database, FileText } from 'lucide';
import { PlanTierType, SubscriptionUsageDto } from '@core/services/subscription.service';
import { formatBytes, formatPercent } from '@core/utils/format.utils';

@Component({
  selector: 'app-subscription-modals',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    DatePipe,
    DecimalPipe,
    FastAlertComponent,
    FastAutoFocusDirective,
    FastButtonComponent,
    FastDialogComponent,
    FastIconComponent,
    FastProgressBarComponent,
    FastTextAreaFieldComponent,
    FastTextFieldComponent,
  ],
  templateUrl: './subscription-modals.component.html'
})
export class SubscriptionModalsComponent {
  protected readonly fileTextIcon = FileText;
  protected readonly databaseIcon = Database;
  protected readonly formatBytes = formatBytes;
  protected readonly formatPercent = formatPercent;

  showQuotaDetails = input<boolean>(false);
  showDowngradeModal = input<boolean>(false);
  showCancelModal = input<boolean>(false);
  showSupportModal = input<boolean>(false);

  usage = input<SubscriptionUsageDto | null>(null);
  currentPlanName = input<string>('');
  pendingDowngradeTier = input<PlanTierType | null>(null);
  renewalDateFormatted = input<string | null>(null);
  isUpdating = input<boolean>(false);
  isSubmittingSupport = input<boolean>(false);
  isFreePlan = input<boolean>(false);

  onCloseQuotaDetails = output<void>();
  onCloseDowngradeModal = output<void>();
  onConfirmDowngrade = output<void>();
  onCloseCancelModal = output<void>();
  onConfirmCancel = output<void>();
  onCloseSupportModal = output<void>();
  onSubmitSupport = output<{ subject: string; message: string }>();

  supportSubject = signal('');
  supportMessage = signal('');
  cancellationReason = signal('cost');

  constructor() {
    effect(() => {
      if (!this.showCancelModal()) {
        this.cancellationReason.set('cost');
      }
    });
  }

  calcPercent(current: number, max: number): number {
    if (!max || max <= 0 || current <= 0) return 0;
    return Math.min(100, (current / max) * 100);
  }

  closeDowngrade(): void {
    if (this.isUpdating()) return;
    this.onCloseDowngradeModal.emit();
  }

  closeCancel(): void {
    if (this.isUpdating()) return;
    this.cancellationReason.set('cost');
    this.onCloseCancelModal.emit();
  }

  closeSupport(): void {
    if (this.isSubmittingSupport()) return;
    this.onCloseSupportModal.emit();
  }

  submitSupport(): void {
    if (!this.supportMessage().trim()) return;
    this.onSubmitSupport.emit({
      subject: this.supportSubject(),
      message: this.supportMessage(),
    });
    this.supportSubject.set('');
    this.supportMessage.set('');
  }
}
