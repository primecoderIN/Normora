import { ChangeDetectionStrategy, Component, effect, inject, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  FastAlertComponent,
  FastButtonComponent,
  FastCardComponent,
  FastIconComponent,
  FastStatusBadgeComponent,
  FastSwitchFieldComponent,
} from '@primecoderin/fast-ui-angular';
import { FastFormTextFieldComponent } from '@primecoderin/fast-ui-angular/forms';
import { ArrowLeft, Check, Shield, Zap } from 'lucide';

@Component({
  selector: 'app-subscription-settings',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FastAlertComponent,
    FastButtonComponent,
    FastCardComponent,
    FastFormTextFieldComponent,
    FastIconComponent,
    FastStatusBadgeComponent,
    FastSwitchFieldComponent,
  ],
  templateUrl: './subscription-settings.component.html'
})
export class SubscriptionSettingsComponent {
  private readonly fb = inject(FormBuilder);

  protected readonly arrowLeftIcon = ArrowLeft;
  protected readonly checkIcon = Check;
  protected readonly shieldIcon = Shield;
  protected readonly zapIcon = Zap;

  billingEmail = input<string>('');
  companyLegalName = input<string>('');
  taxId = input<string>('');
  billingAddress = input<string>('');
  isSavingSettings = input<boolean>(false);
  isUpdating = input<boolean>(false);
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

  readonly billingForm = this.fb.nonNullable.group({
    billingEmail: ['', [Validators.required, Validators.email]],
    companyLegalName: ['', [Validators.required, Validators.maxLength(200)]],
    taxId: ['', [Validators.maxLength(64)]],
    billingAddress: ['', [Validators.maxLength(400)]],
  });

  constructor() {
    effect(() => {
      this.billingForm.patchValue(
        {
          billingEmail: this.billingEmail(),
          companyLegalName: this.companyLegalName(),
          taxId: this.taxId(),
          billingAddress: this.billingAddress(),
        },
        { emitEvent: false }
      );
    });
  }

  save(): void {
    if (this.billingForm.invalid) {
      this.billingForm.markAllAsTouched();
      return;
    }

    const value = this.billingForm.getRawValue();
    this.onSaveBillingSettings.emit({
      billingEmail: value.billingEmail.trim(),
      companyLegalName: value.companyLegalName.trim(),
      taxId: value.taxId.trim(),
      billingAddress: value.billingAddress.trim(),
    });
  }
}
