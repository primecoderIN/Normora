import { Component, computed, input, output } from '@angular/core';
import { FastButtonComponent, FastIconName, FastIconNode } from '@primecoderin/fast-ui-angular';
import { Download, Plus, RefreshCw, Send, Upload, UserPlus } from 'lucide';

/**
 * Standardized page header component displaying eyebrow title, main heading, subtitle, and primary call-to-action.
 */
@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [FastButtonComponent],
  template: `
    <header class="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-8">
      <div>
        @if (eyebrow()) {
          <p class="text-[0.7rem] font-extrabold uppercase tracking-widest text-primary-600 m-0 mb-1.5">{{ eyebrow() }}</p>
        }
        <h1 class="text-[1.75rem] font-bold text-slate-900 dark:text-white leading-[1.15] m-0">{{ title() }}</h1>
        @if (subtitle()) {
          <p class="text-[0.9rem] text-slate-500 dark:text-slate-400 m-0 mt-1.5 max-w-xl leading-relaxed">{{ subtitle() }}</p>
        }
      </div>
      @if (actionLabel()) {
        <fast-button
          variant="primary"
          size="medium"
          [icon]="resolvedActionIcon()"
          className="flex-none whitespace-nowrap shadow-sm"
          (clicked)="action.emit()"
        >
          {{ actionLabel() }}
        </fast-button>
      }
    </header>
  `,
})
export class PageHeaderComponent {
  eyebrow = input<string>('');
  title = input.required<string>();
  subtitle = input<string>('');
  actionLabel = input<string>('');
  actionIcon = input<string>('');
  action = output<void>();

  readonly resolvedActionIcon = computed<FastIconName | FastIconNode | null>(() => {
    const icon = this.actionIcon();
    if (!icon) return null;
    if (icon.includes('user-plus')) return UserPlus;
    if (icon.includes('plus')) return Plus;
    if (icon.includes('upload')) return Upload;
    if (icon.includes('download')) return Download;
    if (icon.includes('refresh')) return RefreshCw;
    if (icon.includes('send')) return Send;
    return null;
  });
}
