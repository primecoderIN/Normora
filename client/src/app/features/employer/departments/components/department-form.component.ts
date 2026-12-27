import { ChangeDetectionStrategy, Component, OnInit, inject, input, output } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { FastButtonComponent, FastDialogComponent } from '@primecoderin/fast-ui-angular';
import { FastFormTextAreaFieldComponent, FastFormTextFieldComponent } from '@primecoderin/fast-ui-angular/forms';
import { FastAutoFocusDirective } from '@primecoderin/fast-ui-angular/directives';
import { Department } from '@core/services/department.service';
import { FormErrorComponent } from '@shared/components/form-error/form-error.component';

function trimmedMinLength(min: number) {
  return (control: AbstractControl): ValidationErrors | null => {
    const val = String(control.value ?? '').trim();
    return val.length >= min ? null : { minlength: { requiredLength: min, actualLength: val.length } };
  };
}

/**
 * Modal form component for creating or editing department metadata.
 * Preserves existing descriptions on edit when the description field is left untouched.
 */
@Component({
  selector: 'app-department-form',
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
      [title]="department() ? 'Edit department' : 'New department'"
      description="Organize your workspace knowledge base by department."
      size="narrow"
    >
      <form [formGroup]="form" (ngSubmit)="onSubmit()" class="flex flex-col gap-4">
        <fast-form-text-field
          fastAutoFocus
          label="Name"
          [required]="true"
          [control]="form.get('name')"
          placeholder="e.g. Engineering"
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
          {{ department() ? 'Save changes' : 'Create department' }}
        </fast-button>
      </div>
    </fast-dialog>
  `
})
export class DepartmentFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);

  readonly department = input<Department | null>(null);
  readonly isSaving = input<boolean>(false);
  readonly error = input<string | null | undefined>('');

  readonly save = output<{ name: string; description?: string }>();
  readonly cancel = output<void>();

  readonly formatNameError = (): string => 'Department name must be at least 2 non-space characters.';

  readonly form: FormGroup = this.fb.group({
    name: ['', [Validators.required, trimmedMinLength(2)]],
    description: [''],
  });

  ngOnInit(): void {
    const dept = this.department();
    if (dept) {
      this.form.patchValue({ name: dept.name, description: dept.description ?? '' });
    }
  }

  onSubmit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.isSaving()) return;

    const name = String(this.form.value.name ?? '').trim();
    const rawDesc = String(this.form.value.description ?? '').trim();
    const descControl = this.form.get('description');

    // Only include description when creating or explicitly modified on edit,
    // avoiding overwriting a stored description if list DTO omitted it.
    const payload: { name: string; description?: string } = { name };
    if (!this.department() || descControl?.dirty || rawDesc.length > 0) {
      payload.description = rawDesc;
    }

    this.save.emit(payload);
  }

  onCancel(): void {
    if (!this.isSaving()) {
      this.cancel.emit();
    }
  }
}
