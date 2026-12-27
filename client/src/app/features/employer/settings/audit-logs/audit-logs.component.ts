import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, TemplateRef, computed, inject, signal, viewChild } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuditLogService, AuditLogDto } from '@core/services/audit-log.service';
import { ApiMessages } from '@core/constants/api-messages';
import {
  DataTableColumn,
  DescriptionListItem,
  FastAlertComponent,
  FastAvatarComponent,
  FastButtonComponent,
  FastDataTableComponent,
  FastDescriptionListComponent,
  FastDialogComponent,
  FastEmptyStateComponent,
  FastIconComponent,
  FastPaginationComponent,
  FastSearchInputComponent,
  FastSelectFieldComponent,
  FastTagComponent,
  SelectOption,
} from '@primecoderin/fast-ui-angular';
import { FastCodeBlockComponent } from '@primecoderin/fast-ui-angular/ai';
import { FastHighlightDirective } from '@primecoderin/fast-ui-angular/directives';
import { Eye, RefreshCw, Shield } from 'lucide';

type AuditLogRow = {
  id: string;
  occurredAt: string | Date;
  action: string;
  actorName: string;
  actorEmail: string;
  actorUserId: string;
  targetType: string;
  targetId: string;
  metadata: string;
  raw: AuditLogDto;
};

@Component({
  selector: 'app-audit-logs',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    DatePipe,
    FastAlertComponent,
    FastAvatarComponent,
    FastButtonComponent,
    FastCodeBlockComponent,
    FastDataTableComponent,
    FastDescriptionListComponent,
    FastDialogComponent,
    FastEmptyStateComponent,
    FastHighlightDirective,
    FastIconComponent,
    FastPaginationComponent,
    FastSearchInputComponent,
    FastSelectFieldComponent,
    FastTagComponent,
  ],
  templateUrl: './audit-logs.component.html'
})
export class AuditLogsComponent implements OnInit {
  private readonly auditLogService = inject(AuditLogService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly shieldIcon = Shield;
  protected readonly refreshIcon = RefreshCw;
  protected readonly eyeIcon = Eye;

  logs = signal<AuditLogDto[]>([]);
  isLoading = signal(true);
  errorMessage = signal<string | null>(null);

  currentPage = signal(1);
  pageSize = signal(20);
  totalRecords = signal(0);
  searchQuery = signal('');
  selectedAction = signal<string>('');
  selectedDateRange = signal<string>('all');

  selectedLog = signal<AuditLogDto | null>(null);
  isDetailDialogOpen = signal(false);

  timestampTpl = viewChild<TemplateRef<{ $implicit: AuditLogRow; row: AuditLogRow }>>('timestampTpl');
  actionTpl = viewChild<TemplateRef<{ $implicit: AuditLogRow; row: AuditLogRow }>>('actionTpl');
  actorTpl = viewChild<TemplateRef<{ $implicit: AuditLogRow; row: AuditLogRow }>>('actorTpl');
  targetTpl = viewChild<TemplateRef<{ $implicit: AuditLogRow; row: AuditLogRow }>>('targetTpl');
  metadataTpl = viewChild<TemplateRef<{ $implicit: AuditLogRow; row: AuditLogRow }>>('metadataTpl');
  detailsTpl = viewChild<TemplateRef<{ $implicit: AuditLogRow; row: AuditLogRow }>>('detailsTpl');

  readonly trackByLogId = (row: AuditLogRow): string => row.id;

  readonly rows = computed<AuditLogRow[]>(() =>
    this.logs().map(log => ({
      id: log.id,
      occurredAt: log.occurredAt,
      action: log.action,
      actorName: log.actorName || '',
      actorEmail: log.actorEmail || '',
      actorUserId: log.actorUserId || '',
      targetType: log.targetType || '',
      targetId: log.targetId || '',
      metadata: log.metadata || '',
      raw: log,
    }))
  );

  readonly columns = computed<readonly DataTableColumn<AuditLogRow>[]>(() => [
    { key: 'occurredAt', header: 'Timestamp (UTC)', cellTemplate: this.timestampTpl() },
    { key: 'action', header: 'Action', cellTemplate: this.actionTpl() },
    { key: 'actorName', header: 'Actor', cellTemplate: this.actorTpl() },
    { key: 'targetType', header: 'Target', cellTemplate: this.targetTpl() },
    { key: 'metadata', header: 'Metadata', cellTemplate: this.metadataTpl() },
    { key: 'details', header: 'Details', align: 'end', width: '96px', pinned: 'end', cellTemplate: this.detailsTpl() },
  ]);

  readonly selectedLogDetails = computed<readonly DescriptionListItem[]>(() => {
    const log = this.selectedLog();
    if (!log) return [];
    return [
      { term: 'Actor Name', description: log.actorName || 'N/A' },
      { term: 'Actor Email', description: log.actorEmail || 'N/A' },
      { term: 'Event ID', description: log.id },
      { term: 'Target ID', description: log.targetId || 'N/A' },
    ];
  });

  readonly actionOptions: SelectOption[] = [
    { label: 'All Actions', value: '' },
    { label: 'Document Uploaded', value: 'Document.Uploaded' },
    { label: 'Document Version Created', value: 'Document.VersionCreated' },
    { label: 'Document Deleted', value: 'Document.Deleted' },
    { label: 'Invitation Sent', value: 'Invitation.Sent' },
    { label: 'Invitation Accepted', value: 'Invitation.Accepted' },
    { label: 'Employee Removed', value: 'Employee.Removed' },
    { label: 'Department Created', value: 'Department.Created' },
    { label: 'Department Updated', value: 'Department.Updated' },
    { label: 'Department Deleted', value: 'Department.Deleted' },
    { label: 'User Group Created', value: 'UserGroup.Created' },
    { label: 'User Group Updated', value: 'UserGroup.Updated' },
    { label: 'User Group Deleted', value: 'UserGroup.Deleted' },
    { label: 'Branding Updated', value: 'Branding.Updated' },
    { label: 'Tenant Suspended', value: 'Tenant.Suspended' }
  ];

  readonly dateRangeOptions: SelectOption[] = [
    { label: 'All Time', value: 'all' },
    { label: 'Past 24 Hours', value: '24h' },
    { label: 'Past 7 Days', value: '7d' },
    { label: 'Past 30 Days', value: '30d' }
  ];

  ngOnInit(): void {
    this.loadLogs();
  }

  loadLogs(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    let from: string | undefined;
    const now = Date.now();

    if (this.selectedDateRange() === '24h') {
      from = new Date(now - 24 * 60 * 60 * 1000).toISOString();
    } else if (this.selectedDateRange() === '7d') {
      from = new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString();
    } else if (this.selectedDateRange() === '30d') {
      from = new Date(now - 30 * 24 * 60 * 60 * 1000).toISOString();
    }

    this.auditLogService
      .getAuditLogs({
        page: this.currentPage(),
        pageSize: this.pageSize(),
        action: this.selectedAction() || undefined,
        search: this.searchQuery().trim() || undefined,
        from
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.logs.set(result.items);
          this.totalRecords.set(result.totalCount);
          this.isLoading.set(false);
        },
        error: () => {
          this.errorMessage.set(ApiMessages.AuditLogsLoadFailed.detail);
          this.isLoading.set(false);
        }
      });
  }

  onSearch(): void {
    this.currentPage.set(1);
    this.loadLogs();
  }

  onFilterChange(): void {
    this.currentPage.set(1);
    this.loadLogs();
  }

  onPageChange(page: number): void {
    this.currentPage.set(page);
    this.loadLogs();
  }

  onPageSizeChange(size: number): void {
    this.pageSize.set(size);
    this.currentPage.set(1);
    this.loadLogs();
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.selectedAction.set('');
    this.selectedDateRange.set('all');
    this.currentPage.set(1);
    this.loadLogs();
  }

  getActionTone(action: string): 'error' | 'success' | 'info' | 'warning' {
    if (action.includes('Deleted') || action.includes('Removed') || action.includes('Suspended')) {
      return 'error';
    }
    if (action.includes('Uploaded') || action.includes('Created') || action.includes('Accepted')) {
      return 'success';
    }
    if (action.includes('Updated') || action.includes('VersionCreated')) {
      return 'info';
    }
    return 'warning';
  }

  viewDetails(log: AuditLogDto): void {
    this.selectedLog.set(log);
    this.isDetailDialogOpen.set(true);
  }

  closeDetails(): void {
    this.isDetailDialogOpen.set(false);
    this.selectedLog.set(null);
  }

  formatMetadata(metadata: string | null): string {
    if (!metadata) return 'No additional metadata';
    try {
      const parsed = JSON.parse(metadata);
      return JSON.stringify(parsed, null, 2);
    } catch {
      return metadata;
    }
  }
}
