import { Component, computed, input } from '@angular/core';
import { FastIconName, FastIconNode, FastStatComponent, StatTrend } from '@primecoderin/fast-ui-angular';
import { Clock, Database, FileText, Sparkles } from 'lucide';

/**
 * Metric KPI stat card backed by Fast UI's `<fast-stat>` with automatic Lucide icon and tone mapping.
 */
@Component({
  selector: 'app-stat-card',
  standalone: true,
  imports: [FastStatComponent],
  template: `
    <fast-stat
      [label]="title()"
      [value]="displayValue()"
      [delta]="trendText() || undefined"
      [trend]="mappedTrend()"
      [tone]="mappedTone()"
      [icon]="mappedIcon()"
      className="h-full min-h-28 shadow-xs hover:shadow-md transition-shadow"
    />
  `
})
export class StatCardComponent {
  title = input.required<string>();
  value = input.required<string | number | null>();
  icon = input.required<string>();
  colorClass = input<string>('bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400');

  trend = input<'up' | 'down' | 'neutral'>('neutral');
  trendText = input<string>('');

  readonly displayValue = computed(() => {
    const val = this.value();
    return val === null || val === undefined || val === '' ? '—' : String(val);
  });

  readonly mappedTrend = computed<StatTrend>(() => {
    const t = this.trend();
    return t === 'neutral' ? 'flat' : t;
  });

  readonly mappedTone = computed<'brand' | 'success' | 'error' | 'info' | 'warning' | 'neutral'>(() => {
    const cls = this.colorClass();
    if (cls.includes('emerald') || cls.includes('green')) return 'success';
    if (cls.includes('rose') || cls.includes('red')) return 'error';
    if (cls.includes('blue') || cls.includes('sky')) return 'info';
    if (cls.includes('amber') || cls.includes('yellow')) return 'warning';
    if (cls.includes('slate') || cls.includes('gray')) return 'neutral';
    return 'brand';
  });

  readonly mappedIcon = computed<FastIconName | FastIconNode>(() => {
    const ic = this.icon();
    if (ic.includes('file')) return FileText;
    if (ic.includes('check')) return 'check';
    if (ic.includes('spinner') || ic.includes('clock')) return Clock;
    if (ic.includes('exclamation')) return 'error';
    if (ic.includes('users') || ic.includes('user')) return 'users';
    if (ic.includes('comment') || ic.includes('message')) return 'messages';
    if (ic.includes('sparkles') || ic.includes('bolt')) return Sparkles;
    if (ic.includes('database') || ic.includes('server')) return Database;
    return 'analytics';
  });
}

