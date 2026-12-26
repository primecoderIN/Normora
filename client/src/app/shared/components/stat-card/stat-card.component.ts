import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { FastIconName, FastIconNode, FastStatComponent, StatTrend } from '@primecoderin/fast-ui-angular';
import {
  AlertCircle,
  Building2,
  CircleCheck,
  Clock,
  Database,
  FileText,
  MessageSquare,
  Shield,
  Sparkles,
  User,
  Users,
} from 'lucide';

/**
 * Metric KPI stat card backed by Fast UI's `<fast-stat>` with direct Lucide icon and tone support.
 */
@Component({
  selector: 'app-stat-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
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
  readonly title = input.required<string>();
  readonly value = input.required<string | number | null>();
  readonly icon = input.required<FastIconNode | FastIconName | string>();
  readonly colorClass = input<string>('bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400');

  readonly trend = input<'up' | 'down' | 'neutral'>('neutral');
  readonly trendText = input<string>('');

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
    if (typeof ic !== 'string') return ic;
    if (ic.includes('file')) return FileText;
    if (ic.includes('check')) return CircleCheck;
    if (ic.includes('spinner') || ic.includes('clock')) return Clock;
    if (ic.includes('exclamation')) return AlertCircle;
    if (ic.includes('shield')) return Shield;
    if (ic.includes('building')) return Building2;
    if (ic.includes('users')) return Users;
    if (ic.includes('user')) return User;
    if (ic.includes('comment') || ic.includes('message')) return MessageSquare;
    if (ic.includes('sparkles') || ic.includes('bolt')) return Sparkles;
    if (ic.includes('database') || ic.includes('server')) return Database;
    return 'analytics';
  });
}
