import { Component, input, output, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FastButtonComponent, FastDialogComponent } from '@primecoderin/fast-ui-angular';
import {
  FastFormTextAreaFieldComponent,
  FastFormTextFieldComponent,
} from '@primecoderin/fast-ui-angular/forms';
import { UserGroup } from '@core/services/user-group.service';
import { FormErrorComponent } from '@shared/components/form-error/form-error.component';

/**
 * Modal form component for creating or editing user group metadata.
 */
@Component({
  selector: 'app-user-group-form',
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
      [title]="userGroup() ? 'Edit group' : 'New user group'"
      description="Create cohorts to assign members and department permissions in bulk."
      size="narrow"
    >
      <form [formGroup]="form" (ngSubmit)="onSubmit()" class="flex flex-col gap-4">
        <fast-form-text-field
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
          {{ userGroup() ? 'Save changes' : 'Create group' }}
        </fast-button>
      </div>
    </fast-dialog>
  `
})
export class UserGroupFormComponent implements OnInit {
  private fb = inject(FormBuilder);

  userGroup = input<UserGroup | null>(null);
  isSaving = input<boolean>(false);
  error = input<string | null | undefined>('');

  save = output<{ name: string; description: string }>();
  cancel = output<void>();

  readonly formatNameError = (): string => 'Group name must be at least 2 characters.';

  form: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    description: [''],
  });

  ngOnInit() {
    const group = this.userGroup();
    if (group) {
      this.form.patchValue({ name: group.name, description: group.description ?? '' });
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
