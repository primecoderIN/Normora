import { Component, input } from '@angular/core';
import { FastAlertComponent } from '@primecoderin/fast-ui-angular';

/**
 * Reusable alert banner rendering validation and submission errors for reactive forms.
 */
@Component({
  selector: 'app-form-error',
  standalone: true,
  imports: [FastAlertComponent],
  template: `
    @if (error()) {
      <fast-alert tone="error" [description]="error()!" className="mt-3" />
    }
  `
})
export class FormErrorComponent {
  error = input<string | null | undefined>('');
}
