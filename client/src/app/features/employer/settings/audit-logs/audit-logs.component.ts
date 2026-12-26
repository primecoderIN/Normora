import { Component, OnInit, TemplateRef, computed, inject, signal, viewChild } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { AuditLogService, AuditLogDto } from '@core/services/audit-log.service';
import { ApiMessages } from '@core/constants/api-messages';
import {
  DataTableColumn,
  DataTableSort,
  DescriptionListItem,
  FastAlertComponent,
  FastAvatarComponent,
  FastButtonComponent,
  FastCodeSnippetComponent,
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
  imports: [
    CommonModule,
    DatePipe,
    FastAlertComponent,
    FastAvatarComponent,
    FastButtonComponent,
    FastCodeSnippetComponent,
    FastDataTableComponent,
    FastDescriptionListComponent,
    FastDialogComponent,
    FastEmptyStateComponent,
    FastIconComponent,
    FastPaginationComponent,
    FastSearchInputComponent,
    FastSelectFieldComponent,
    FastTagComponent,
  ],
  templateUrl: './audit-logs.component.html'
})
export class AuditLogsComponent implements OnInit {
  private auditLogService = inject(AuditLogService);

  protected readonly shieldIcon = Shield;
  protected readonly refreshIcon = RefreshCw;
  protected readonly eyeIcon = Eye;

  // Data & State
  logs = signal<AuditLogDto[]>([]);
  isLoading = signal(true);
  errorMessage = signal<string | null>(null);

  // Pagination & Filtering
  currentPage = signal(1);
  pageSize = signal(20);
  totalRecords = signal(0);
  searchQuery = signal('');
  selectedAction = signal<string>('');
  selectedDateRange = signal<string>('all');

  // Inspection Drawer
  selectedLog = signal<AuditLogDto | null>(null);
  isDetailDialogOpen = signal(false);

  timestampTpl = viewChild<TemplateRef<{ $implicit: AuditLogRow; row: AuditLogRow }>>('timestampTpl');
  actionTpl = viewChild<TemplateRef<{ $implicit: AuditLogRow; row: AuditLogRow }>>('actionTpl');
  actorTpl = viewChild<TemplateRef<{ $implicit: AuditLogRow; row: AuditLogRow }>>('actorTpl');
  targetTpl = viewChild<TemplateRef<{ $implicit: AuditLogRow; row: AuditLogRow }>>('targetTpl');
  metadataTpl = viewChild<TemplateRef<{ $implicit: AuditLogRow; row: AuditLogRow }>>('metadataTpl');
  detailsTpl = viewChild<TemplateRef<{ $implicit: AuditLogRow; row: AuditLogRow }>>('detailsTpl');

  sortState = signal<DataTableSort | null>(null);

  readonly trackByLogId = (row: AuditLogRow): string => row.id;

  readonly sortedRows = computed<AuditLogRow[]>(() => {
    const rows: AuditLogRow[] = this.logs().map(log => ({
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
    }));

    const sort = this.sortState();
    if (!sort) return rows;

    const factor = sort.direction === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => {
      if (sort.key === 'action') return a.action.localeCompare(b.action) * factor;
      if (sort.key === 'actorName') {
        return (a.actorName || a.actorEmail).localeCompare(b.actorName || b.actorEmail) * factor;
      }
      return (new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime()) * factor;
    });
  });

  readonly columns = computed<readonly DataTableColumn<AuditLogRow>[]>(() => [
    { key: 'occurredAt', header: 'Timestamp (UTC)', sortable: true, cellTemplate: this.timestampTpl() },
    { key: 'action', header: 'Action', sortable: true, cellTemplate: this.actionTpl() },
    { key: 'actorName', header: 'Actor', sortable: true, cellTemplate: this.actorTpl() },
    { key: 'targetType', header: 'Target', cellTemplate: this.targetTpl() },
    { key: 'metadata', header: 'Metadata', cellTemplate: this.metadataTpl() },
    { key: 'details', header: 'Details', align: 'end', width: '96px', cellTemplate: this.detailsTpl() },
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

  // Filter Dropdown Options
  actionOptions: SelectOption[] = [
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

  dateRangeOptions: SelectOption[] = [
    { label: 'All Time', value: 'all' },
    { label: 'Past 24 Hours', value: '24h' },
    { label: 'Past 7 Days', value: '7d' },
    { label: 'Past 30 Days', value: '30d' }
  ];

  ngOnInit(): void {
    this.loadLogs();
  }

  loadLogs(): void {
    // Multi-Tenant Audit Log Querying & Filtering:
    // Fetches immutable administrative logs recorded for this tenant.
    // Supports:
    // 1. Time-window filtering (past 24h, 7 days, 30 days) converted to UTC ISO strings.
    // 2. Exact action filtering (e.g. "Department.Created", "Member.Removed").
    // 3. Multi-field ILike search matching actor email, name, or metadata payload.
    // 4. Server-side pagination with PageSize = 20.
    this.isLoading.set(true);
    this.errorMessage.set(null);

    let from: string | undefined;
    const now = new Date();

    if (this.selectedDateRange() === '24h') {
      const past24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      from = past24h.toISOString();
    } else if (this.selectedDateRange() === '7d') {
      const past7d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      from = past7d.toISOString();
    } else if (this.selectedDateRange() === '30d') {
      const past30d = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      from = past30d.toISOString();
    }

    this.auditLogService.getAuditLogs({
      page: this.currentPage(),
      pageSize: this.pageSize(),
      action: this.selectedAction() || undefined,
      search: this.searchQuery().trim() || undefined,
      from
    }).subscribe({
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
