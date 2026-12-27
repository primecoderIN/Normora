import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  model,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import {
  DescriptionListItem,
  FastAlertComponent,
  FastButtonComponent,
  FastDescriptionListComponent,
  FastDrawerComponent,
  FastSkeletonTextComponent,
} from '@primecoderin/fast-ui-angular';
import { FastWatermarkComponent } from '@primecoderin/fast-ui-angular/data';
import { Compass, FileText } from 'lucide';
import { DocumentService, DocumentChunkPreviewDto } from '@core/services/document.service';
import { MarkdownSanitizerService } from '@core/services/markdown-sanitizer.service';
import { UserService } from '@core/services/user.service';
import { ApiMessages } from '@core/constants/api-messages';
import { isAdminRole } from '@core/utils/format.utils';

/**
 * Displays cited source document excerpts in a slide-over drawer with a subtle
 * enterprise DLP watermark (<fast-watermark>) and cancels stale requests on switch.
 */
@Component({
  selector: 'app-chunk-preview-drawer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FastDrawerComponent,
    FastDescriptionListComponent,
    FastSkeletonTextComponent,
    FastAlertComponent,
    FastButtonComponent,
    FastWatermarkComponent,
  ],
  template: `
    <fast-drawer
      [open]="visible()"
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
          <div class="pb-3 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
            <span class="text-sm font-semibold text-slate-900 dark:text-white leading-snug block">
              {{ previewData()!.documentName }}
            </span>
            <fast-description-list
              [items]="citationMetadata()"
              [columns]="2"
              orientation="stacked"
              [divided]="false"
            />
          </div>
          <fast-watermark
            [text]="watermarkText()"
            [subtext]="watermarkSubtext()"
            [opacity]="0.045"
            [gap]="120"
            [fontSize]="12"
            className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60"
          >
            <div
              class="prose-normora text-sm leading-relaxed text-slate-700 dark:text-slate-300 p-4"
              [innerHTML]="sanitizer.render(previewData()!.text)"
            ></div>
          </fast-watermark>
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
  private readonly documentService = inject(DocumentService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  public readonly userService = inject(UserService);
  public readonly sanitizer = inject(MarkdownSanitizerService);

  protected readonly fileTextIcon = FileText;
  protected readonly compassIcon = Compass;

  readonly visible = model<boolean>(false);

  previewData = signal<DocumentChunkPreviewDto | null>(null);
  currentChunkId = signal<string | null>(null);
  isLoading = signal(false);
  error = signal('');

  private activeRequest?: Subscription;

  readonly canLocateInDocuments = computed(() =>
    isAdminRole(this.userService.activeTenant()?.role)
  );

  readonly watermarkText = computed(
    () => this.userService.activeTenantName() || 'Normora Confidential'
  );

  readonly watermarkSubtext = computed(
    () => this.userService.currentUser()?.email || 'Internal Knowledge Base'
  );

  readonly citationMetadata = computed<readonly DescriptionListItem[]>(() => {
    const data = this.previewData();
    if (!data) return [];
    const items: DescriptionListItem[] = [
      { term: 'Source Document', description: data.documentName || 'Untitled' },
    ];
    if (data.section) {
      items.push({ term: 'Section', description: data.section });
    }
    if (data.pageNumber) {
      items.push({ term: 'Page', description: `Page ${data.pageNumber}` });
    }
    return items;
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.cancelActiveRequest());
  }

  locateInDocuments(): void {
    const data = this.previewData();
    if (!data) return;
    const slug = this.userService.activeTenant()?.tenantSlug;
    if (!slug) return;
    this.close();
    void this.router.navigate(['/app/workspaces', slug, 'employer', 'documents'], {
      queryParams: {
        search: data.documentName,
        highlightChunk: this.currentChunkId(),
      },
    });
  }

  open(chunkId: string): void {
    this.cancelActiveRequest();

    if (!chunkId) {
      this.error.set(ApiMessages.ChunkMissing);
      this.previewData.set(null);
      this.currentChunkId.set(null);
      this.isLoading.set(false);
      this.visible.set(true);
      return;
    }

    this.currentChunkId.set(chunkId);
    this.visible.set(true);
    this.isLoading.set(true);
    this.error.set('');
    this.previewData.set(null);

    this.activeRequest = this.documentService.getDocumentChunk(chunkId).subscribe({
      next: (data) => {
        if (this.currentChunkId() !== chunkId) return;
        this.previewData.set(data);
        this.isLoading.set(false);
      },
      error: () => {
        if (this.currentChunkId() !== chunkId) return;
        this.error.set(ApiMessages.ChunkPreviewFailed);
        this.isLoading.set(false);
      },
    });
  }

  close(): void {
    this.cancelActiveRequest();
    this.visible.set(false);
  }

  onOpenChange(val: boolean): void {
    if (!val) {
      this.cancelActiveRequest();
    }
    this.visible.set(val);
  }

  private cancelActiveRequest(): void {
    this.activeRequest?.unsubscribe();
    this.activeRequest = undefined;
  }
}
