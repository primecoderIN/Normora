import { ChangeDetectionStrategy, Component, TemplateRef, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Document } from '@core/services/document.service';
import { Department } from '@core/services/department.service';
import {
  DataTableColumn,
  DataTableSort,
  FastButtonComponent,
  FastDataTableComponent,
  FastEmptyStateComponent,
  FastIconComponent,
  FastPopconfirmComponent,
  FastStatusBadgeComponent,
  FastTagComponent,
  FastTimelineComponent,
  FastTooltipComponent,
  TimelineEvent,
} from '@primecoderin/fast-ui-angular';
import { FastHighlightDirective } from '@primecoderin/fast-ui-angular/directives';
import { Clock, FileText, Trash2, Upload } from 'lucide';
import { sanitizeCsvValue } from '@core/utils/format.utils';

type DocumentRow = {
  id: string;
  fileName: string;
  departmentIds: string[];
  uploadedAt: string;
  status: Document['status'];
  raw: Document;
};

@Component({
  selector: 'app-document-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    DatePipe,
    FastButtonComponent,
    FastDataTableComponent,
    FastEmptyStateComponent,
    FastHighlightDirective,
    FastIconComponent,
    FastPopconfirmComponent,
    FastStatusBadgeComponent,
    FastTagComponent,
    FastTimelineComponent,
    FastTooltipComponent,
  ],
  providers: [DatePipe],
  template: `
    <div class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
      @if (documents().length === 0) {
        <div class="p-6">
          <fast-empty-state
            title="No documents found"
            description="Try clearing your filters or upload a document to populate this workspace."
            [icon]="fileTextIcon"
            variant="inline"
            [compact]="true"
          />
        </div>
      } @else {
        <fast-data-table
          [rows]="rows()"
          [columns]="columns()"
          [rowKey]="trackById"
          [multiSort]="true"
          [(sorts)]="sortsState"
          [exportable]="true"
          exportFilename="normora-documents.csv"
          [expandable]="true"
          [(expandedKeys)]="expandedDocKeys"
          [expandedTemplate]="versionHistoryTpl"
          [dense]="true"
          expandLabel="Version history"
          aria-label="Workspace documents"
          className="border-0! rounded-none!"
        />
      }
    </div>

    <ng-template #docTpl let-row>
      <div class="flex items-center gap-2.5">
        <div class="w-8 h-8 rounded-lg bg-primary-50 dark:bg-primary-900/30 flex items-center justify-center text-primary-600 dark:text-primary-400 shrink-0">
          <fast-icon [icon]="fileTextIcon" className="w-4 h-4" />
        </div>
        <div class="min-w-0">
          <div
            class="font-medium text-slate-900 dark:text-white text-sm truncate max-w-xs"
            [fastHighlight]="searchQuery()"
            [fastHighlightText]="row.fileName"
          ></div>
          <div class="mt-0.5 flex flex-wrap gap-1">
            @if (!row.departmentIds || row.departmentIds.length === 0) {
              <fast-tag tone="neutral" size="small">Everyone in {{ tenantName() }}</fast-tag>
            } @else {
              @for (deptId of row.departmentIds; track deptId) {
                <fast-tag tone="brand" size="small">{{ getDepartmentName(deptId) }}</fast-tag>
              }
            }
          </div>
        </div>
      </div>
    </ng-template>

    <ng-template #uploadedTpl let-row>
      <span class="text-xs text-slate-500 dark:text-slate-400">{{ row.uploadedAt | date:'MMM d, y' }}</span>
    </ng-template>

    <ng-template #statusTpl let-row>
      <fast-status-badge
        size="small"
        [tone]="getStatusTone(row.status)"
        [label]="row.status"
        [dot]="row.status !== 'Uploaded'"
      />
    </ng-template>

    <ng-template #actionsTpl let-row>
      <div class="flex items-center justify-end gap-1">
        <fast-tooltip content="Upload new version" placement="top">
          <fast-button
            variant="icon"
            size="small"
            [icon]="uploadIcon"
            aria-label="Upload new version"
            (clicked)="onUploadNewVersion.emit(row.id)"
          />
        </fast-tooltip>
        <fast-tooltip content="Toggle version history" placement="top">
          <fast-button
            variant="icon"
            size="small"
            [icon]="clockIcon"
            aria-label="Toggle version history"
            [aria-expanded]="isExpanded(row.id)"
            (clicked)="toggleExpand(row.id)"
          />
        </fast-tooltip>
        <fast-popconfirm
          title="Delete this document?"
          [description]="'Remove ' + row.fileName + ' permanently from this workspace.'"
          confirmLabel="Delete"
          cancelLabel="Cancel"
          tone="danger"
          placement="bottom-end"
          [loading]="isDeleting() && documentToDeleteId() === row.id"
          (confirmed)="confirmAndDelete(row.id)"
          (cancelled)="onCancelDelete.emit()"
        >
          <span slot="trigger">
            <fast-tooltip content="Delete document" placement="top">
              <fast-button
                variant="icon"
                size="small"
                [icon]="trashIcon"
                aria-label="Delete document"
                className="hover:text-error-text!"
              />
            </fast-tooltip>
          </span>
        </fast-popconfirm>
      </div>
    </ng-template>

    <ng-template #versionHistoryTpl let-row>
      <div class="px-4 py-3 bg-slate-50/70 dark:bg-slate-950/60 rounded-lg border border-slate-200/70 dark:border-slate-800">
        <div class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
          Version History
        </div>
        @if (getVersionTimeline(row.raw).length > 0) {
          <fast-timeline [events]="getVersionTimeline(row.raw)" [compact]="true" />
        } @else {
          <p class="text-xs text-slate-500 dark:text-slate-400 m-0">No historical versions recorded yet.</p>
        }
      </div>
    </ng-template>
  `
})
export class DocumentListComponent {
  private readonly datePipe = inject(DatePipe);

  protected readonly fileTextIcon = FileText;
  protected readonly uploadIcon = Upload;
  protected readonly clockIcon = Clock;
  protected readonly trashIcon = Trash2;

  documents = input.required<Document[]>();
  departments = input<Department[]>([]);
  tenantName = input.required<string>();
  searchQuery = input<string>('');

  onConfirmDelete = output<string>();
  onCancelDelete = output<void>();
  onExecuteDelete = output<void>();
  onUploadNewVersion = output<string>();

  documentToDeleteId = input<string | null>(null);
  isDeleting = input<boolean>(false);

  docTpl = viewChild<TemplateRef<{ $implicit: DocumentRow; row: DocumentRow }>>('docTpl');
  uploadedTpl = viewChild<TemplateRef<{ $implicit: DocumentRow; row: DocumentRow }>>('uploadedTpl');
  statusTpl = viewChild<TemplateRef<{ $implicit: DocumentRow; row: DocumentRow }>>('statusTpl');
  actionsTpl = viewChild<TemplateRef<{ $implicit: DocumentRow; row: DocumentRow }>>('actionsTpl');

  sortsState = signal<readonly DataTableSort[]>([]);
  expandedDocKeys = signal<string[]>([]);

  readonly trackById = (row: DocumentRow): string => row.id;

  readonly rows = computed<DocumentRow[]>(() =>
    this.documents().map(d => {
      const parsed = new Date(d.uploadedAt);
      const isoUploadedAt = Number.isNaN(parsed.getTime()) ? String(d.uploadedAt) : parsed.toISOString();
      return {
        id: d.id,
        fileName: d.fileName,
        departmentIds: d.departmentIds || [],
        uploadedAt: isoUploadedAt,
        status: d.status,
        raw: d,
      };
    })
  );

  readonly columns = computed<readonly DataTableColumn<DocumentRow>[]>(() => [
    {
      key: 'fileName',
      header: 'Document',
      sortable: true,
      accessor: (row) => sanitizeCsvValue(row.fileName),
      cellTemplate: this.docTpl(),
    },
    {
      key: 'uploadedAt',
      header: 'Uploaded',
      sortable: true,
      accessor: (row) => this.datePipe.transform(row.uploadedAt, 'yyyy-MM-dd') ?? '',
      cellTemplate: this.uploadedTpl(),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      accessor: (row) => sanitizeCsvValue(row.status),
      cellTemplate: this.statusTpl(),
    },
    { key: 'actions', header: 'Actions', align: 'end', width: '124px', pinned: 'end', accessor: () => '', cellTemplate: this.actionsTpl() },
  ]);

  getStatusTone(status: Document['status']): 'success' | 'error' | 'info' | 'neutral' {
    if (status === 'Ready') return 'success';
    if (status === 'Failed') return 'error';
    if (status === 'Processing') return 'info';
    return 'neutral';
  }

  getDepartmentName(id: string): string {
    const dept = this.departments().find(d => d.id === id);
    return dept ? dept.name : 'Unknown';
  }

  isExpanded(docId: string): boolean {
    return this.expandedDocKeys().includes(docId);
  }

  toggleExpand(docId: string): void {
    this.expandedDocKeys.update(keys =>
      keys.includes(docId) ? keys.filter(k => k !== docId) : [...keys, docId]
    );
  }

  confirmAndDelete(docId: string): void {
    this.onConfirmDelete.emit(docId);
    this.onExecuteDelete.emit();
  }

  getVersionTimeline(doc: Document): readonly TimelineEvent[] {
    return (doc.versions ?? []).map(version => ({
      id: version.id,
      title: `Version v${version.versionNumber} — ${version.isActive ? 'Active Version' : 'Superseded'}`,
      description: `Ingestion status: ${version.status}`,
      time: this.datePipe.transform(version.createdAt, 'MMM d, y, h:mm a') ?? '',
      tone: this.getStatusTone(version.status as Document['status']),
    }));
  }
}
