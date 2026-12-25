import { Component, input, output, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FastButtonComponent, FastDialogComponent } from '@primecoderin/fast-ui-angular';
import {
  FastFormTextAreaFieldComponent,
  FastFormTextFieldComponent,
} from '@primecoderin/fast-ui-angular/forms';
import { Department } from '@core/services/department.service';
import { FormErrorComponent } from '@shared/components/form-error/form-error.component';

/**
 * Modal form component for creating or editing department metadata.
 */
@Component({
  selector: 'app-department-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FastButtonComponent,
    FastDialogComponent,
    FastFormTextFieldComponent,
    FastFormTextAreaFieldComponent,
    FormErrorComponent,
  ],
  template: `
    <fast-dialog
      [open]="true"
      (openChange)="!$event && onCancel()"
      [title]="department() ? 'Edit department' : 'New department'"
      description="Organize your workspace knowledge base by department."
      size="narrow"
    >
      <form [formGroup]="form" (ngSubmit)="onSubmit()" class="flex flex-col gap-4">
        <fast-form-text-field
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

        <app-form-error [error]="error()"></app-form-error>
      </form>

      <div slot="actions" class="flex items-center justify-end gap-2 w-full">
        <fast-button variant="outline" size="medium" [disabled]="isSaving()" (clicked)="onCancel()">Cancel</fast-button>
        <fast-button
          variant="primary"
          size="medium"
          type="submit"
          [disabled]="form.invalid || isSaving()"
          [isLoading]="isSaving()"
          (clicked)="onSubmit()"
        >
          {{ department() ? 'Save changes' : 'Create department' }}
        </fast-button>
      </div>
    </fast-dialog>
  `
})
export class DepartmentFormComponent implements OnInit {
  private fb = inject(FormBuilder);

  department = input<Department | null>(null);
  isSaving = input<boolean>(false);
  error = input<string | null | undefined>('');

  save = output<{ name: string; description: string }>();
  cancel = output<void>();

  readonly formatNameError = (): string => 'Department name must be at least 2 characters.';

  form: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    description: [''],
  });

  ngOnInit() {
    const dept = this.department();
    if (dept) {
      this.form.patchValue({ name: dept.name, description: dept.description ?? '' });
    }
  }

  onSubmit() {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.isSaving()) return;
    this.save.emit(this.form.value);
  }

  onCancel() {
    this.cancel.emit();
  }
}
