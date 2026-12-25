import { Component, input, output, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';

import { Document } from '@core/services/document.service';
import { Department } from '@core/services/department.service';
import {
  FastButtonComponent,
  FastEmptyStateComponent,
  FastIconComponent,
  FastStatusBadgeComponent,
  FastTagComponent,
  FastTooltipComponent,
} from '@primecoderin/fast-ui-angular';
import { Clock, FileText, Upload } from 'lucide';

@Component({
  selector: 'app-document-list',
  standalone: true,
  imports: [
    CommonModule,
    DatePipe,
    FastButtonComponent,
    FastEmptyStateComponent,
    FastIconComponent,
    FastStatusBadgeComponent,
    FastTagComponent,
    FastTooltipComponent,
  ],
  template: `
    <div class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
      <div class="overflow-x-auto custom-scrollbar">
        <table class="w-full text-left border-collapse" aria-label="Documents">
          <thead>
            <tr class="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950">
              <th class="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Document</th>
              <th class="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Uploaded</th>
              <th class="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Status</th>
              <th class="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (doc of documents(); track doc.id) {
              <tr class="hover:bg-slate-50 dark:hover:bg-slate-950/60 transition-colors group bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800"
                  [class.last:border-0]="!isExpanded(doc.id)">
                <td class="px-5 py-3.5">
                  <div class="flex items-center gap-3">
                    <div class="w-9 h-9 rounded-lg bg-primary-50 dark:bg-primary-900/30 flex items-center justify-center text-primary-600 dark:text-primary-400 shrink-0">
                      <fast-icon [icon]="fileTextIcon" className="w-4 h-4" />
                    </div>
                    <div class="min-w-0">
                      <div class="font-medium text-slate-900 dark:text-white text-sm truncate max-w-xs">{{ doc.fileName }}</div>
                      <div class="mt-1 flex flex-wrap gap-1">
                        @if (!doc.departmentIds || doc.departmentIds.length === 0) {
                          <fast-tag tone="neutral" size="small">Everyone in {{ tenantName() }}</fast-tag>
                        } @else {
                          @for (deptId of doc.departmentIds; track deptId) {
                            <fast-tag tone="brand" size="small">{{ getDepartmentName(deptId) }}</fast-tag>
                          }
                        }
                      </div>
                    </div>
                  </div>
                </td>
                <td class="px-5 py-3.5">
                  <span class="text-sm text-slate-500 dark:text-slate-400">{{ doc.uploadedAt | date:'MMM d, y' }}</span>
                </td>
                <td class="px-5 py-3.5">
                  @if (doc.status === 'Ready') {
                    <fast-status-badge tone="success" label="Ready" [dot]="true" />
                  } @else if (doc.status === 'Failed') {
                    <fast-status-badge tone="error" label="Failed" [dot]="true" />
                  } @else if (doc.status === 'Processing') {
                    <fast-status-badge tone="info" label="Processing" [dot]="true" />
                  } @else {
                    <fast-status-badge tone="neutral" label="Uploaded" [dot]="false" />
                  }
                </td>
                <td class="px-5 py-3.5 text-right">
                  <div class="flex items-center justify-end gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                    <!-- Document Versioning (Phase 19): Action button to upload a new file for the existing Document.
                         This bypasses department assignment and inherits the document's original permissions. -->
                    <fast-tooltip content="Upload new version" placement="top">
                      <fast-button
                        variant="icon"
                        size="small"
                        [icon]="uploadIcon"
                        aria-label="Upload new version"
                        (clicked)="onUploadNewVersion.emit(doc.id)"
                      />
                    </fast-tooltip>
                    <fast-tooltip content="Version history" placement="top">
                      <fast-button
                        variant="icon"
                        size="small"
                        [icon]="clockIcon"
                        aria-label="View history"
                        [ariaExpanded]="isExpanded(doc.id)"
                        (clicked)="toggleExpand(doc.id)"
                      />
                    </fast-tooltip>
                    <fast-tooltip content="Delete document" placement="top">
                      <fast-button
                        variant="icon"
                        size="small"
                        icon="delete"
                        aria-label="Delete document"
                        className="hover:text-error-text!"
                        (clicked)="onConfirmDelete.emit(doc.id)"
                      />
                    </fast-tooltip>
                  </div>
                </td>
              </tr>
              <!-- Inline Delete Confirmation -->
              @if (documentToDeleteId() === doc.id) {
                <tr class="bg-red-50/50 dark:bg-red-900/10 border-b border-red-100 dark:border-red-900/30 animate-in fade-in slide-in-from-top-2 duration-200">
                  <td colspan="4" class="px-5 py-3">
                    <div class="flex flex-wrap items-center justify-between gap-3">
                      <div class="flex items-center gap-2 text-red-700 dark:text-red-400">
                        <fast-icon icon="warning" className="w-4 h-4 shrink-0" />
                        <span class="text-sm font-medium">Are you sure you want to delete this document?</span>
                      </div>
                      <div class="flex items-center gap-2">
                        <fast-button
                          variant="outline"
                          size="small"
                          [disabled]="isDeleting()"
                          (clicked)="onCancelDelete.emit()"
                        >
                          Cancel
                        </fast-button>
                        <fast-button
                          variant="destructive"
                          size="small"
                          [isLoading]="isDeleting()"
                          (clicked)="onExecuteDelete.emit()"
                        >
                          {{ isDeleting() ? 'Deleting...' : 'Delete document' }}
                        </fast-button>
                      </div>
                    </div>
                  </td>
                </tr>
              }
              <!-- Document Versioning (Phase 19): Expanded Version History Row -->
              @if (isExpanded(doc.id) && doc.versions) {
                <tr class="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-700 last:border-0">
                  <td colspan="4" class="p-0">
                    <div class="px-5 py-4 pl-16">
                      <h4 class="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">Version History</h4>
                      <div class="flex flex-col gap-2">
                        @for (version of doc.versions; track version.id) {
                          <div class="flex items-center justify-between p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                            <div class="flex items-center gap-3">
                              <div class="w-7 h-7 rounded bg-slate-100 dark:bg-slate-900 flex items-center justify-center text-slate-500 font-medium text-xs">
                                v{{ version.versionNumber }}
                              </div>
                              <div class="flex flex-col">
                                <span class="text-sm font-medium text-slate-900 dark:text-white">
                                  {{ version.createdAt | date:'MMM d, y, h:mm a' }}
                                </span>
                                <span class="text-xs text-slate-500 dark:text-slate-400">
                                  @if (version.isActive) {
                                    <span class="text-emerald-600 dark:text-emerald-400 font-medium">Active Version</span>
                                  } @else {
                                    <span>Superseded</span>
                                  }
                                </span>
                              </div>
                            </div>
                            <div class="flex items-center gap-3">
                              <fast-status-badge
                                size="small"
                                [tone]="version.status === 'Ready' ? 'success' : version.status === 'Failed' ? 'error' : version.status === 'Processing' ? 'info' : 'neutral'"
                                [label]="version.status"
                                [dot]="false"
                              />
                            </div>
                          </div>
                        }
                      </div>
                    </div>
                  </td>
                </tr>
              }
            } @empty {
              <tr>
                <td colspan="4" class="p-4">
                  <fast-empty-state
                    title="No documents found"
                    description="Try clearing your filters or upload a document to populate this workspace."
                    [icon]="fileTextIcon"
                    variant="inline"
                    [compact]="true"
                  />
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `
})
export class DocumentListComponent {
  protected readonly fileTextIcon = FileText;
  protected readonly uploadIcon = Upload;
  protected readonly clockIcon = Clock;
  documents = input.required<Document[]>();
  departments = input<Department[]>([]);
  tenantName = input.required<string>();
  
  // Action events
  onConfirmDelete = output<string>();
  onCancelDelete = output<void>();
  onExecuteDelete = output<void>();
  onUploadNewVersion = output<string>();

  // State inputs
  documentToDeleteId = input<string | null>(null);
  isDeleting = input<boolean>(false);

  expandedRowId = signal<string | null>(null);

  getDepartmentName(id: string): string {
    const dept = this.departments().find(d => d.id === id);
    return dept ? dept.name : 'Unknown';
  }

  isExpanded(docId: string): boolean {
    return this.expandedRowId() === docId;
  }

  toggleExpand(docId: string): void {
    if (this.expandedRowId() === docId) {
      this.expandedRowId.set(null);
    } else {
      this.expandedRowId.set(docId);
    }
  }
}
