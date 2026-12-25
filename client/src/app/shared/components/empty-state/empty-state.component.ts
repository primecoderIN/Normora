import { Component, computed, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FastButtonComponent, FastEmptyStateComponent, FastIconName, FastIconNode } from '@primecoderin/fast-ui-angular';
import { Bookmark, Clock, FileText } from 'lucide';

/**
 * Reusable empty state view displayed when a list, table, or search result has no items.
 */
@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [CommonModule, FastEmptyStateComponent, FastButtonComponent],
  template: `
    <fast-empty-state
      [title]="title()"
      [description]="description()"
      [icon]="resolvedIcon()"
      [tone]="resolvedTone()"
      className="min-h-72 bg-white dark:bg-slate-900"
    >
      @if (actionLabel()) {
        <fast-button
          variant="primary"
          size="medium"
          [icon]="resolvedActionIcon()"
          (clicked)="action.emit()"
        >
          {{ actionLabel() }}
        </fast-button>
      }
    </fast-empty-state>
  `
})
export class EmptyStateComponent {
  icon = input.required<string>();
  title = input.required<string>();
  description = input.required<string>();

  iconBgClass = input<string>('bg-slate-100 dark:bg-slate-800');
  iconColorClass = input<string>('');

  actionLabel = input<string>();
  actionIcon = input<string>();

  action = output<void>();

  readonly resolvedIcon = computed<FastIconName | FastIconNode>(() => {
    const ic = this.icon();
    if (ic.includes('file')) return FileText;
    if (ic.includes('users') || ic.includes('user')) return 'users';
    if (ic.includes('bookmark')) return Bookmark;
    if (ic.includes('history') || ic.includes('clock')) return Clock;
    if (ic.includes('comment') || ic.includes('message')) return 'messages';
    if (ic.includes('building') || ic.includes('sitemap')) return 'groups';
    if (ic.includes('exclamation') || ic.includes('warning')) return 'warning';
    return 'search';
  });

  readonly resolvedTone = computed<'neutral' | 'info' | 'success' | 'warning' | 'error'>(() => {
    const cls = `${this.iconBgClass()} ${this.iconColorClass()}`;
    if (cls.includes('emerald') || cls.includes('green')) return 'success';
    if (cls.includes('red') || cls.includes('rose')) return 'error';
    if (cls.includes('amber') || cls.includes('yellow')) return 'warning';
    if (cls.includes('blue') || cls.includes('primary') || cls.includes('indigo')) return 'info';
    return 'neutral';
  });

  readonly resolvedActionIcon = computed<FastIconName | FastIconNode | null>(() => {
    const ic = this.actionIcon() ?? '';
    if (!ic) return null;
    if (ic.includes('plus')) return 'add';
    if (ic.includes('search')) return 'search';
    return null;
  });
}
