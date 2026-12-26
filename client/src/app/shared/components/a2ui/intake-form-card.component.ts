import { Component, OnInit, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  FastAlertComponent,
  FastButtonComponent,
  FastIconComponent,
  FastTagComponent,
} from '@primecoderin/fast-ui-angular';
import {
  FastFormNumberFieldComponent,
  FastFormSelectFieldComponent,
  FastFormTextAreaFieldComponent,
  FastFormTextFieldComponent,
} from '@primecoderin/fast-ui-angular/forms';
import { FileText } from 'lucide';
import { ActionCardDto } from '@core/services/conversation.service';

export interface FormFieldDefinition {
  fieldId: string;
  label: string;
  type: 'text' | 'number' | 'email' | 'select' | 'textarea';
  required?: boolean;
  placeholder?: string;
  options?: { label: string; value: string }[];
  defaultValue?: string;
}

/**
 * Interactive A2UI Dynamic Intake Form Card.
 * Renders dynamically configured form controls directly inside the conversation feed
 * when missing parameters are needed to execute a workspace action.
 */
@Component({
  selector: 'app-intake-form-card',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FastAlertComponent,
    FastButtonComponent,
    FastFormNumberFieldComponent,
    FastFormSelectFieldComponent,
    FastFormTextAreaFieldComponent,
    FastFormTextFieldComponent,
    FastIconComponent,
    FastTagComponent,
  ],
  template: `
    <div class="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 max-w-[95%] shadow-sm space-y-3">
      <!-- Card Header -->
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          <div class="flex items-center justify-center w-6 h-6 rounded-lg bg-primary-100 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 shrink-0">
            <fast-icon [icon]="fileTextIcon" className="w-3.5 h-3.5" />
          </div>
          <div class="min-w-0">
            <h4 class="text-xs font-bold text-slate-900 dark:text-white m-0 truncate leading-tight">
              {{ card().title || 'Information Required' }}
            </h4>
            <p class="text-[10px] text-slate-500 dark:text-slate-400 m-0">Interactive parameter intake</p>
          </div>
        </div>
        <fast-tag tone="brand" size="small">Intake Form</fast-tag>
      </div>

      <!-- Context description -->
      @if (card().description) {
        <p class="text-xs text-slate-600 dark:text-slate-300 m-0 leading-relaxed">
          {{ card().description }}
        </p>
      }

      <!-- Form Body -->
      @if (card().isConfirmed) {
        <fast-alert tone="success" description="Information submitted successfully" />
      } @else {
        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-2.5">
          @for (field of fields(); track field.fieldId) {
            @switch (field.type) {
              @case ('select') {
                <fast-form-select-field
                  [formControlName]="field.fieldId"
                  [label]="field.label"
                  [required]="!!field.required"
                  [options]="field.options || []"
                  [placeholder]="field.placeholder || 'Select an option'"
                  size="small"
                />
              }
              @case ('textarea') {
                <fast-form-text-area-field
                  [formControlName]="field.fieldId"
                  [label]="field.label"
                  [required]="!!field.required"
                  [placeholder]="field.placeholder || ''"
                  [rows]="2"
                  size="small"
                />
              }
              @case ('number') {
                <fast-form-number-field
                  [formControlName]="field.fieldId"
                  [label]="field.label"
                  [required]="!!field.required"
                  size="small"
                />
              }
              @default {
                <fast-form-text-field
                  [formControlName]="field.fieldId"
                  [type]="field.type === 'email' ? 'email' : 'text'"
                  [label]="field.label"
                  [required]="!!field.required"
                  [placeholder]="field.placeholder || ''"
                  size="small"
                />
              }
            }
          }

          <!-- Submit / Dismiss Buttons -->
          <div class="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <fast-button
              type="submit"
              variant="primary"
              size="small"
              [isLoading]="isSubmitting()"
              [disabled]="form.invalid || isSubmitting()"
            >
              {{ card().confirmButtonText || 'Submit' }}
            </fast-button>

            @if (card().cancelButtonText) {
              <fast-button
                variant="subtle"
                size="small"
                (clicked)="onDismiss()"
              >
                {{ card().cancelButtonText }}
              </fast-button>
            }
          </div>
        </form>
      }
    </div>
  `
})
export class IntakeFormCardComponent implements OnInit {
  protected readonly fileTextIcon = FileText;

  readonly card = input.required<ActionCardDto>();
  readonly submitted = output<{ actionTarget: string; values: Record<string, unknown> }>();

  form = new FormGroup({});
  fields = signal<FormFieldDefinition[]>([]);
  isSubmitting = signal<boolean>(false);

  ngOnInit(): void {
    this.parseFields();
  }

  private parseFields(): void {
    const raw = this.card().parameters?.['fields'];
    if (!raw) return;

    try {
      const parsed: FormFieldDefinition[] = typeof raw === 'string' ? JSON.parse(raw) : raw;
      this.fields.set(parsed);

      for (const f of parsed) {
        const validators = f.required ? [Validators.required] : [];
        if (f.type === 'email') validators.push(Validators.email);
        const initialValue = f.type === 'number'
          ? (f.defaultValue ? Number(f.defaultValue) : null)
          : (f.defaultValue || '');
        this.form.addControl(f.fieldId, new FormControl(initialValue, validators));
      }
    } catch {
      this.fields.set([]);
    }
  }

  onSubmit(): void {
    if (this.form.invalid) return;

    this.isSubmitting.set(true);
    const target = this.card().parameters?.['actionTarget'] || '';
    const values = this.form.value as Record<string, unknown>;

    this.card().isConfirmed = true;
    this.isSubmitting.set(false);
    this.submitted.emit({ actionTarget: target, values });
  }

  onDismiss(): void {
    this.card().isDismissed = true;
  }
}
