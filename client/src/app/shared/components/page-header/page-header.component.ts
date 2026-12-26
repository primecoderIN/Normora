import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { FastButtonComponent, FastIconName, FastIconNode } from '@primecoderin/fast-ui-angular';
import { Download, Plus, RefreshCw, Send, Upload, UserPlus } from 'lucide';

/**
 * Standardized page header component displaying eyebrow title, main heading, subtitle, and primary call-to-action.
 */
@Component({
  selector: 'app-page-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FastButtonComponent],
  template: `
    <header class="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
      <div>
        @if (eyebrow()) {
          <p class="text-[0.6875rem] font-extrabold uppercase tracking-widest text-primary-600 dark:text-primary-400 m-0 mb-1">{{ eyebrow() }}</p>
        }
        <h1 class="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-tight m-0">{{ title() }}</h1>
        @if (subtitle()) {
          <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 m-0 mt-1 max-w-xl leading-relaxed">{{ subtitle() }}</p>
        }
      </div>
      @if (actionLabel()) {
        <fast-button
          variant="primary"
          size="small"
          [icon]="resolvedActionIcon()"
          className="flex-none whitespace-nowrap shadow-xs"
          (clicked)="action.emit()"
        >
          {{ actionLabel() }}
        </fast-button>
      }
    </header>
  `,
})
export class PageHeaderComponent {
  readonly eyebrow = input<string>('');
  readonly title = input.required<string>();
  readonly subtitle = input<string>('');
  readonly actionLabel = input<string>('');
  readonly actionIcon = input<FastIconNode | FastIconName | string | null>('');
  readonly action = output<void>();

  readonly resolvedActionIcon = computed<FastIconName | FastIconNode | null>(() => {
    const icon = this.actionIcon();
    if (!icon) return null;
    if (typeof icon !== 'string') return icon;
    if (icon.includes('user-plus')) return UserPlus;
    if (icon.includes('plus')) return Plus;
    if (icon.includes('upload')) return Upload;
    if (icon.includes('download')) return Download;
    if (icon.includes('refresh')) return RefreshCw;
    if (icon.includes('send')) return Send;
    return null;
  });
}
