import { ChangeDetectionStrategy, Component, OnInit, inject, input, output } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { FastButtonComponent, FastDialogComponent } from '@primecoderin/fast-ui-angular';
import { FastFormTextAreaFieldComponent, FastFormTextFieldComponent } from '@primecoderin/fast-ui-angular/forms';
import { FastAutoFocusDirective } from '@primecoderin/fast-ui-angular/directives';
import { UserGroup } from '@core/services/user-group.service';
import { FormErrorComponent } from '@shared/components/form-error/form-error.component';

function trimmedMinLength(min: number) {
  return (control: AbstractControl): ValidationErrors | null => {
    const val = String(control.value ?? '').trim();
    return val.length >= min ? null : { minlength: { requiredLength: min, actualLength: val.length } };
  };
}

/**
 * Modal form component for creating or editing user group metadata.
 */
@Component({
  selector: 'app-user-group-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    FastButtonComponent,
    FastDialogComponent,
    FastAutoFocusDirective,
    FastFormTextFieldComponent,
    FastFormTextAreaFieldComponent,
    FormErrorComponent,
  ],
  template: `
    <fast-dialog
      [open]="true"
      (openChange)="!$event && onCancel()"
      [modalType]="isSaving() ? 'alert' : 'modal'"
      [title]="userGroup() ? 'Edit group' : 'New user group'"
      description="Create cohorts to assign members and department permissions in bulk."
      size="narrow"
    >
      <form [formGroup]="form" (ngSubmit)="onSubmit()" class="flex flex-col gap-4">
        <fast-form-text-field
          fastAutoFocus
          label="Name"
          [required]="true"
          [control]="form.get('name')"
          placeholder="e.g. Engineering Team"
          [formatError]="formatNameError"
        />

        <fast-form-text-area-field
          label="Description"
          [control]="form.get('description')"
          placeholder="Optional description..."
          [rows]="3"
        />

        <app-form-error [error]="error()" />
      </form>

      <div slot="actions" class="flex items-center justify-end gap-2 w-full">
        <fast-button variant="outline" size="medium" [disabled]="isSaving()" (clicked)="onCancel()">Cancel</fast-button>
        <fast-button
          variant="primary"
          size="medium"
          type="submit"
          [disabled]="form.invalid || isSaving()"
          [loading]="isSaving()"
          (clicked)="onSubmit()"
        >
          {{ userGroup() ? 'Save changes' : 'Create group' }}
        </fast-button>
      </div>
    </fast-dialog>
  `
})
export class UserGroupFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);

  readonly userGroup = input<UserGroup | null>(null);
  readonly isSaving = input<boolean>(false);
  readonly error = input<string | null | undefined>('');

  readonly save = output<{ name: string; description: string }>();
  readonly cancel = output<void>();

  readonly formatNameError = (): string => 'Group name must be at least 2 non-space characters.';

  readonly form: FormGroup = this.fb.group({
    name: ['', [Validators.required, trimmedMinLength(2)]],
    description: [''],
  });

  ngOnInit(): void {
    const group = this.userGroup();
    if (group) {
      this.form.patchValue({ name: group.name, description: group.description ?? '' });
    }
  }

  onSubmit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.isSaving()) return;
    this.save.emit({
      name: String(this.form.value.name ?? '').trim(),
      description: String(this.form.value.description ?? '').trim(),
    });
  }

  onCancel(): void {
    if (!this.isSaving()) {
      this.cancel.emit();
    }
  }
}
