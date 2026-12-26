import { Component, input, output, linkedSignal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FastAlertComponent,
  FastButtonComponent,
  FastCardComponent,
  FastIconComponent,
  FastStatusBadgeComponent,
  FastSwitchFieldComponent,
  FastTextFieldComponent,
} from '@primecoderin/fast-ui-angular';
import { ArrowLeft, Check, Shield, Zap } from 'lucide';

@Component({
  selector: 'app-subscription-settings',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FastAlertComponent,
    FastButtonComponent,
    FastCardComponent,
    FastIconComponent,
    FastStatusBadgeComponent,
    FastSwitchFieldComponent,
    FastTextFieldComponent,
  ],
  templateUrl: './subscription-settings.component.html'
})
export class SubscriptionSettingsComponent {
  protected readonly arrowLeftIcon = ArrowLeft;
  protected readonly checkIcon = Check;
  protected readonly shieldIcon = Shield;
  protected readonly zapIcon = Zap;

  billingEmail = input<string>('');
  companyLegalName = input<string>('');
  taxId = input<string>('');
  billingAddress = input<string>('');
  isSavingSettings = input<boolean>(false);
  cancelAtPeriodEnd = input<boolean>(false);
  autoRenewEnabled = input<boolean>(false);
  hasMandate = input<boolean>(false);
  isTogglingAutoRenew = input<boolean>(false);
  isFreePlan = input<boolean>(true);

  onSaveBillingSettings = output<{
    billingEmail: string;
    companyLegalName: string;
    taxId: string;
    billingAddress: string;
  }>();
  onToggleAutoRenew = output<boolean>();
  onOpenCancelModal = output<void>();
  onReactivateSubscription = output<void>();
  onBackToOverview = output<void>();

  // Local editable form fields cleanly linked to parent input signals
  emailField = linkedSignal(() => this.billingEmail());
  nameField = linkedSignal(() => this.companyLegalName());
  taxIdField = linkedSignal(() => this.taxId());
  addressField = linkedSignal(() => this.billingAddress());

  save(): void {
    this.onSaveBillingSettings.emit({
      billingEmail: this.emailField(),
      companyLegalName: this.nameField(),
      taxId: this.taxIdField(),
      billingAddress: this.addressField()
    });
  }
}
