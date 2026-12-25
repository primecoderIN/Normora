import { Component, EventEmitter, Input, Output, inject, signal, computed, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import {
  FastAlertComponent,
  FastButtonComponent,
  FastDrawerComponent,
  FastSkeletonTextComponent,
  FastTagComponent,
} from '@primecoderin/fast-ui-angular';
import { Compass, FileText } from 'lucide';
import { DocumentService, DocumentChunkPreviewDto } from '@core/services/document.service';
import { MarkdownSanitizerService } from '@core/services/markdown-sanitizer.service';
import { UserService } from '@core/services/user.service';
import { ApiMessages } from '@core/constants/api-messages';

/**
 * Component responsible solely for displaying document chunk citation previews in a slide-over drawer.
 * Adheres to SRP by handling citation chunk data fetching, loading state, error display, and rendering.
 */
@Component({
  selector: 'app-chunk-preview-drawer',
  standalone: true,
  imports: [
    CommonModule,
    FastDrawerComponent,
    FastSkeletonTextComponent,
    FastAlertComponent,
    FastButtonComponent,
    FastTagComponent,
  ],
  template: `
    <fast-drawer
      [open]="visible"
      (openChange)="onOpenChange($event)"
      side="end"
      size="default"
      title="Document Preview"
      [icon]="fileTextIcon"
      description="Cited excerpt from your workspace knowledge base"
    >
      @if (isLoading()) {
        <div class="space-y-4 py-2">
          <fast-skeleton-text [lines]="4" label="Loading document excerpt..." />
          <fast-skeleton-text [lines]="3" />
        </div>
      } @else if (error()) {
        <fast-alert tone="error" [description]="error()" />
      } @else if (previewData()) {
        <div class="flex flex-col gap-4">
          <div class="flex flex-col gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
            <span class="text-base font-semibold text-slate-900 dark:text-white leading-snug">
              {{ previewData()!.documentName }}
            </span>
            @if (previewData()!.section || previewData()!.pageNumber) {
              <div class="flex flex-wrap items-center gap-1.5">
                @if (previewData()!.section) {
                  <fast-tag tone="brand" size="small">Section: {{ previewData()!.section }}</fast-tag>
                }
                @if (previewData()!.pageNumber) {
                  <fast-tag tone="neutral" size="small">Page {{ previewData()!.pageNumber }}</fast-tag>
                }
              </div>
            }
          </div>
          <div
            class="text-sm leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-wrap font-serif bg-slate-50/70 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4"
            [innerHTML]="sanitizer.render(previewData()!.text)"
          ></div>
        </div>
      }

      @if (!isLoading() && !error() && previewData() && canLocateInDocuments()) {
        <div slot="actions" class="flex items-center justify-between w-full gap-3">
          <span class="text-xs text-slate-500 dark:text-slate-400">Source Passage Citation</span>
          <fast-button
            variant="primary"
            size="small"
            [icon]="compassIcon"
            (clicked)="locateInDocuments()"
          >
            Locate in Documents
          </fast-button>
        </div>
      }
    </fast-drawer>
  `
})
export class ChunkPreviewDrawerComponent {
  private documentService = inject(DocumentService);
  private router = inject(Router);
  public userService = inject(UserService);
  private cdr = inject(ChangeDetectorRef);
  public sanitizer = inject(MarkdownSanitizerService);

  protected readonly fileTextIcon = FileText;
  protected readonly compassIcon = Compass;

  @Input() visible = false;
  @Output() visibleChange = new EventEmitter<boolean>();

  previewData = signal<DocumentChunkPreviewDto | null>(null);
  currentChunkId = signal<string | null>(null);
  isLoading = signal(false);
  error = signal('');

  readonly canLocateInDocuments = computed(() => {
    return this.userService.activeTenant()?.role?.toLowerCase() === 'admin';
  });

  locateInDocuments(): void {
    const data = this.previewData();
    if (!data) return;
    const slug = this.userService.activeTenant()?.tenantSlug;
    if (!slug) return;
    this.close();
    void this.router.navigate(['/app/workspaces', slug, 'employer', 'documents'], {
      queryParams: {
        search: data.documentName,
        highlightChunk: this.currentChunkId()
      }
    });
  }

  /**
   * Opens the drawer and retrieves the document chunk citation preview.
   *
   * @param chunkId The unique ID of the document chunk
   */
  open(chunkId: string): void {
    if (!chunkId) {
      this.error.set(ApiMessages.ChunkMissing);
      this.previewData.set(null);
      this.currentChunkId.set(null);
      this.setVisible(true);
      return;
    }

    this.currentChunkId.set(chunkId);
    this.setVisible(true);
    this.isLoading.set(true);
    this.error.set('');
    this.previewData.set(null);

    this.documentService.getDocumentChunk(chunkId).subscribe({
      next: (data) => {
        this.previewData.set(data);
        this.isLoading.set(false);
        this.cdr.markForCheck();
      },
      error: () => {
        this.error.set(ApiMessages.ChunkPreviewFailed);
        this.isLoading.set(false);
        this.cdr.markForCheck();
      }
    });
  }

  close(): void {
    this.setVisible(false);
  }

  onOpenChange(val: boolean): void {
    this.setVisible(val);
  }

  onDrawerHide(): void {
    this.setVisible(false);
  }

  setVisible(val: boolean): void {
    this.visible = val;
    this.visibleChange.emit(val);
  }
}
