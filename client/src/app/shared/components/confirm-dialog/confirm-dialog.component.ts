import { Component, computed, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FastAlertComponent, FastButtonComponent, FastDialogComponent } from '@primecoderin/fast-ui-angular';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule, FastDialogComponent, FastButtonComponent, FastAlertComponent],
  template: `
    <fast-dialog
      [open]="visible()"
      (openChange)="onOpenChange($event)"
      [title]="title()"
      modalType="alert"
      size="narrow"
    >
      <p class="text-sm text-slate-600 dark:text-slate-300 leading-relaxed m-0">
        <ng-content />
      </p>

      @if (error()) {
        <fast-alert tone="error" [description]="error()!" className="mt-3" />
      }

      <div slot="actions" class="flex items-center justify-end gap-2 w-full">
        <fast-button
          variant="outline"
          size="medium"
          [disabled]="isLoading()"
          (clicked)="onCancel()"
        >
          {{ cancelLabel() }}
        </fast-button>
        <fast-button
          [variant]="confirmVariant()"
          size="medium"
          [isLoading]="isLoading()"
          (clicked)="confirm.emit()"
        >
          {{ confirmLabel() }}
        </fast-button>
      </div>
    </fast-dialog>
  `
})
export class ConfirmDialogComponent {
  visible = input.required<boolean>();
  title = input.required<string>();
  confirmLabel = input<string>('Confirm');
  cancelLabel = input<string>('Cancel');
  isLoading = input<boolean>(false);
  error = input<string | null | undefined>('');

  // By default styling for delete/danger, but can be overridden
  confirmButtonClass = input<string>('bg-red-600 border border-red-600 text-white hover:bg-red-700');

  readonly confirmVariant = computed<'primary' | 'destructive'>(() => {
    const cls = this.confirmButtonClass();
    return cls.includes('primary') || cls.includes('indigo') || cls.includes('emerald')
      ? 'primary'
      : 'destructive';
  });

  confirm = output<void>();
  cancel = output<void>();

  onOpenChange(open: boolean) {
    if (!open && this.visible()) {
      this.cancel.emit();
    }
  }

  onCancel() {
    this.cancel.emit();
  }
}
