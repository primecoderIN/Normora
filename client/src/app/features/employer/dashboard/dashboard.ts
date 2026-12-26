import { Component, OnInit, signal, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';

import { StatCardComponent } from '@shared/components/stat-card/stat-card.component';
import { UserService } from '@core/services/user.service';
import { DashboardService, DashboardSummaryDto } from '@core/services/dashboard.service';
import { CopilotService } from '@core/services/copilot.service';
import { ApiMessages } from '@core/constants/api-messages';
import {
  FastButtonComponent,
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
import { ArrowRight, HelpCircle, RefreshCw } from 'lucide';

/**
 * Dashboard component displaying high-level tenant metrics:
 * document coverage breakdown (FastDonutChart), 7-day chat activity (FastLineChart),
 * and aggregate KPI stat cards.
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
  public userService = inject(UserService);
  private dashboardService = inject(DashboardService);
  private toastService = inject(FastUiToastService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  public copilotService = inject(CopilotService);

  protected readonly arrowRightIcon = ArrowRight;
  protected readonly refreshIcon = RefreshCw;
  protected readonly helpIcon = HelpCircle;

  summary = signal<DashboardSummaryDto | null>(null);
  isLoading = signal(true);
  searchWorkspaceQuery = signal('');

  documentChartSlices = signal<readonly DonutSlice[]>([]);
  activityChartData = signal<readonly ChartDatum[]>([]);
  readonly activitySeries: readonly ChartSeries[] = [
    { key: 'count', label: 'Conversations', color: 'var(--fast-primary)' },
  ];
  readonly qualityBands: readonly GaugeBand[] = [
    { upTo: 50, color: 'var(--fast-tone-error-solid)' },
    { upTo: 80, color: 'var(--fast-tone-warning-solid)' },
    { upTo: 100, color: 'var(--fast-tone-success-solid)' },
  ];
  readonly formatQualityPercent = (val: number): string => `${Math.round(val)}%`;

  ngOnInit() {
    // Executive Workspace Metrics Aggregation:
    // Dispatches GET /api/dashboard/summary to load:
    // 1. KPI stat cards: active members, document count, conversation turns, storage consumption.
    // 2. Fast UI Donut chart: Departmental document coverage distribution across organizational units.
    // 3. Fast UI Line chart: 30-day temporal conversational query volume.
    // Backend leverages Redis distributed caching (`dashboard:{tenantId}`) with automatic cache eviction
    // whenever documents or memberships are added or removed.
    this.dashboardService.getSummary().subscribe({
      next: (res) => {
        if (res?.data) {
          this.summary.set(res.data);
          this.initDocumentChart(res.data.documentCoverage);
          this.initActivityChart(res.data.chatActivity);
        }
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  /**
   * Initializes the document coverage donut chart slices for FastDonutChart.
   */
  initDocumentChart(coverage: DashboardSummaryDto['documentCoverage']) {
    const items =
      coverage && coverage.length > 0
        ? coverage.map(c => ({ label: c.label, value: c.value, color: c.color }))
        : [{ label: 'No Documents', value: 1 }];
    this.documentChartSlices.set(items);
  }

  initActivityChart(activity: DashboardSummaryDto['chatActivity']) {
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
      this.router.navigate(['../documents'], { relativeTo: this.route, queryParams: { search: q } });
    }
  }

  goToAuditLogs(): void {
    this.router.navigate(['../settings/audit-logs'], { relativeTo: this.route });
  }

  reviewKnowledgeBase(): void {
    const desc = this.summary()?.kbReview?.description?.toLowerCase() || '';
    if (desc.includes('attention') || desc.includes('error')) {
      this.router.navigate(['../documents'], { relativeTo: this.route, queryParams: { status: 'Failed' } });
    } else if (desc.includes('processed') || desc.includes('processing')) {
      this.router.navigate(['../documents'], { relativeTo: this.route, queryParams: { status: 'Processing' } });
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

  showRollingFilterNotice() {
    this.toastService.info(
      'Trailing Rolling Activity: Conversational metrics are automatically aggregated over the trailing 7-day rolling window.'
    );
  }
}
