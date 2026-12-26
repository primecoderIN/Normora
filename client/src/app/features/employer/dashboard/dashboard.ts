import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  FastButtonComponent,
  FastIconComponent,
  FastResultComponent,
  FastSearchInputComponent,
  FastSkeletonCardComponent,
  FastSkeletonItemComponent,
  FastStatusBadgeComponent,
  FastTagComponent,
  FastUiToastService,
} from '@primecoderin/fast-ui-angular';
import {
  ChartDatum,
  ChartSeries,
  DonutSlice,
  FastDonutChartComponent,
  FastGaugeChartComponent,
  FastLineChartComponent,
  GaugeBand,
} from '@primecoderin/fast-ui-angular/charts';
import { ArrowRight, FileText, HelpCircle, MessageSquare, RefreshCw, Users } from 'lucide';
import { ApiMessages } from '@core/constants/api-messages';
import { CopilotService } from '@core/services/copilot.service';
import { DashboardService, DashboardSummaryDto } from '@core/services/dashboard.service';
import { UserService } from '@core/services/user.service';
import { StatCardComponent } from '@shared/components/stat-card/stat-card.component';

/**
 * Employer dashboard displaying tenant KPI metrics, document coverage donut,
 * 7-day chat activity trend, answer quality gauge, and recent activity lists.
 */
@Component({
  selector: 'app-dashboard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    DatePipe,
    RouterLink,
    StatCardComponent,
    FastButtonComponent,
    FastIconComponent,
    FastResultComponent,
    FastSearchInputComponent,
    FastSkeletonCardComponent,
    FastSkeletonItemComponent,
    FastStatusBadgeComponent,
    FastTagComponent,
    FastDonutChartComponent,
    FastGaugeChartComponent,
    FastLineChartComponent,
  ],
  templateUrl: './dashboard.html',
})
export class Dashboard implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  protected readonly userService = inject(UserService);
  private readonly dashboardService = inject(DashboardService);
  private readonly toastService = inject(FastUiToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly copilotService = inject(CopilotService);

  protected readonly arrowRightIcon = ArrowRight;
  protected readonly refreshIcon = RefreshCw;
  protected readonly helpIcon = HelpCircle;
  protected readonly fileTextIcon = FileText;
  protected readonly usersIcon = Users;
  protected readonly messageIcon = MessageSquare;

  readonly summary = signal<DashboardSummaryDto | null>(null);
  readonly isLoading = signal(true);
  readonly searchWorkspaceQuery = signal('');

  readonly documentChartSlices = signal<readonly DonutSlice[]>([]);
  readonly activityChartData = signal<readonly ChartDatum[]>([]);
  readonly activitySeries: readonly ChartSeries[] = [
    { key: 'count', label: 'Conversations', color: 'var(--fast-primary)' },
  ];
  readonly qualityBands: readonly GaugeBand[] = [
    { upTo: 50, color: 'var(--fast-tone-error-solid)' },
    { upTo: 80, color: 'var(--fast-tone-warning-solid)' },
    { upTo: 100, color: 'var(--fast-tone-success-solid)' },
  ];
  readonly formatQualityPercent = (val: number): string => `${Math.round(val)}%`;

  ngOnInit(): void {
    this.loadSummary();
  }

  loadSummary(): void {
    this.isLoading.set(true);
    this.dashboardService
      .getSummary()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          if (res?.data) {
            this.summary.set(res.data);
            this.initDocumentChart(res.data.documentCoverage);
            this.initActivityChart(res.data.chatActivity);
          }
          this.isLoading.set(false);
        },
        error: () => {
          this.summary.set(null);
          this.isLoading.set(false);
        }
      });
  }

  private initDocumentChart(coverage: DashboardSummaryDto['documentCoverage']): void {
    const items =
      coverage && coverage.length > 0
        ? coverage.map(c => ({ label: c.label, value: c.value, color: c.color }))
        : [{ label: 'No Documents', value: 1 }];
    this.documentChartSlices.set(items);
  }

  private initActivityChart(activity: DashboardSummaryDto['chatActivity']): void {
    const labels = activity?.labels ?? [];
    const data = activity?.data ?? [];
    this.activityChartData.set(
      labels.map((label, idx) => ({
        label,
        count: data[idx] ?? 0,
      }))
    );
  }

  onSearchWorkspace(): void {
    const q = this.searchWorkspaceQuery().trim();
    if (q) {
      void this.router.navigate(['../documents'], { relativeTo: this.route, queryParams: { search: q } });
    }
  }

  goToAuditLogs(): void {
    void this.router.navigate(['../settings/audit-logs'], { relativeTo: this.route });
  }

  reviewKnowledgeBase(): void {
    const desc = this.summary()?.kbReview?.description?.toLowerCase() || '';
    if (desc.includes('attention') || desc.includes('error')) {
      void this.router.navigate(['../documents'], { relativeTo: this.route, queryParams: { status: 'Failed' } });
    } else if (desc.includes('processed') || desc.includes('processing')) {
      void this.router.navigate(['../documents'], { relativeTo: this.route, queryParams: { status: 'Processing' } });
    } else {
      this.copilotService.open();
    }
  }

  getDocumentTypeClass(type: string): string {
    const t = (type || '').toLowerCase();
    if (t.includes('pdf')) return 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20';
    if (t.includes('doc') || t.includes('docx') || t.includes('word')) return 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20';
    if (t.includes('xls') || t.includes('csv') || t.includes('sheet')) return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20';
    return 'bg-purple-500/10 text-primary-600 dark:text-primary-400 border border-primary-500/20';
  }

  showRollingFilterNotice(): void {
    this.toastService.info(
      `${ApiMessages.RollingActivityInfo.summary}: ${ApiMessages.RollingActivityInfo.detail}`
    );
  }
}
