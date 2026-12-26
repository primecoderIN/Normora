import { ChangeDetectionStrategy, Component, DestroyRef, OnDestroy, OnInit, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import {
  FastAlertComponent,
  FastButtonComponent,
  FastSearchInputComponent,
  FastSegmentedControlComponent,
  FastSkeletonItemComponent,
  FastUiToastService,
  SegmentedItem,
} from '@primecoderin/fast-ui-angular';
import { AlertCircle, CircleCheck, Clock, FileText, FolderOpen, Upload } from 'lucide';
import { ApiMessages } from '@core/constants/api-messages';
import { CopilotService } from '@core/services/copilot.service';
import { DepartmentService, Department } from '@core/services/department.service';
import { DocumentRealtimeService, DocumentStatusChanged } from '@core/services/document-realtime.service';
import { DocumentService, Document } from '@core/services/document.service';
import { RealtimeStateService } from '@core/services/realtime-state.service';
import { UserService } from '@core/services/user.service';
import { DocumentListComponent } from '@shared/components/document-list/document-list.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { StatCardComponent } from '@shared/components/stat-card/stat-card.component';
import { DocumentUploadModalComponent } from './components/document-upload-modal.component';

const VALID_STATUSES: ReadonlySet<string> = new Set(['All', 'Uploaded', 'Processing', 'Ready', 'Failed']);

@Component({
  selector: 'app-documents',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    StatCardComponent,
    DocumentListComponent,
    EmptyStateComponent,
    DocumentUploadModalComponent,
    FastAlertComponent,
    FastButtonComponent,
    FastSearchInputComponent,
    FastSegmentedControlComponent,
    FastSkeletonItemComponent,
  ],
  templateUrl: './documents.html',
})
export class Documents implements OnInit, OnDestroy {
  private readonly destroyRef = inject(DestroyRef);
  private readonly documentService = inject(DocumentService);
  private readonly documentRealtimeService = inject(DocumentRealtimeService);
  private readonly toastService = inject(FastUiToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly departmentService = inject(DepartmentService);
  private readonly realtimeStateService = inject(RealtimeStateService);
  protected readonly userService = inject(UserService);
  protected readonly copilotService = inject(CopilotService);

  protected readonly uploadIcon = Upload;
  protected readonly fileTextIcon = FileText;
  protected readonly checkCircleIcon = CircleCheck;
  protected readonly clockIcon = Clock;
  protected readonly alertCircleIcon = AlertCircle;
  protected readonly folderOpenIcon = FolderOpen;

  readonly departments = signal<Department[]>([]);
  readonly documents = signal<Document[]>([]);
  readonly showUploadDialog = signal(false);
  readonly uploadingDocumentId = signal<string | null>(null);
  readonly isLoading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly selectedStatus = signal<'All' | Document['status']>('All');
  readonly searchTerm = signal('');
  readonly documentToDelete = signal<string | null>(null);
  readonly isDeleting = signal(false);

  readonly isPersonalWorkspace = this.userService.isPersonalWorkspace;
  readonly activeTenantName = this.userService.activeTenantName;

  readonly filteredDocuments = computed(() => {
    const status = this.selectedStatus();
    const query = this.searchTerm().trim().toLowerCase();

    return this.documents().filter(document => {
      const matchesStatus = status === 'All' || document.status === status;
      const matchesQuery = !query || document.fileName.toLowerCase().includes(query);
      return matchesStatus && matchesQuery;
    });
  });

  readonly readyCount = computed(() => this.countByStatus('Ready'));
  readonly processingCount = computed(() => this.countByStatus('Processing'));
  readonly failedCount = computed(() => this.countByStatus('Failed'));

  readonly statusFilterItems = computed<SegmentedItem[]>(() => [
    { value: 'All', label: `All (${this.documents().length})` },
    { value: 'Ready', label: `Ready (${this.readyCount()})` },
    { value: 'Processing', label: `Processing (${this.processingCount()})` },
    { value: 'Failed', label: `Failed (${this.failedCount()})` },
  ]);

  constructor() {
    effect(() => {
      const modal = this.copilotService.modalActuation();
      if (modal === 'upload_document') {
        this.showUploadDialog.set(true);
        this.copilotService.clearModalActuation();
      }
    });

    effect(() => {
      const version = this.realtimeStateService.dataVersion();
      if (version > 1) {
        this.loadDocuments();
      }
    });
  }

  ngOnInit(): void {
    this.route.queryParams
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(params => {
        if (typeof params['search'] === 'string') {
          this.searchTerm.set(params['search']);
        }
        if (typeof params['status'] === 'string' && VALID_STATUSES.has(params['status'])) {
          this.selectedStatus.set(params['status'] as 'All' | Document['status']);
        }
      });

    this.loadDocuments();
    this.loadDepartments();

    const activeId = this.userService.activeTenantId();
    const tenantId = activeId || this.userService.currentUser()?.memberships[0]?.tenantId;
    if (tenantId) {
      void this.documentRealtimeService
        .connect(
          tenantId,
          event => this.onDocumentStatusChanged(event),
          documentId => this.onDocumentDeleted(documentId)
        )
        .catch(() => void 0);
    }
  }

  ngOnDestroy(): void {
    void this.documentRealtimeService.disconnect();
  }

  loadDocuments(): void {
    this.isLoading.set(true);
    this.loadError.set(null);
    this.documentService
      .getDocuments()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (docs) => {
          this.documents.set(docs || []);
          this.isLoading.set(false);
        },
        error: () => {
          this.loadError.set(ApiMessages.DocumentsLoadFailed);
          this.isLoading.set(false);
        }
      });
  }

  loadDepartments(): void {
    this.departmentService
      .getAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (depts) => this.departments.set(depts || []),
        error: () => this.departments.set([])
      });
  }

  onUploadSuccess(_event: unknown): void {
    this.toastService.success(ApiMessages.DocumentUploaded.detail);
    this.showUploadDialog.set(false);
    this.uploadingDocumentId.set(null);
    this.loadDocuments();
  }

  onUploadError(event: unknown): void {
    let errorDetail: string = ApiMessages.UploadFailed.detail;
    const errorObj = event as { error?: { error?: string; message?: string } } | null;
    if (errorObj?.error?.error && typeof errorObj.error.error === 'string') {
      errorDetail = errorObj.error.error;
    } else if (errorObj?.error?.message && typeof errorObj.error.message === 'string') {
      errorDetail = errorObj.error.message;
    }
    this.toastService.error(`${ApiMessages.UploadFailed.summary}: ${errorDetail}`);
  }

  private onDocumentStatusChanged(event: DocumentStatusChanged): void {
    const currentDocuments = this.documents();
    const documentExists = currentDocuments.some(document => document.id === event.documentId);

    if (!documentExists) {
      this.loadDocuments();
      return;
    }

    this.documents.set(
      currentDocuments.map(document =>
        document.id === event.documentId
          ? { ...document, status: event.status }
          : document
      )
    );

    if (event.status === 'Ready') {
      this.toastService.success(
        `${ApiMessages.DocumentReady.summary}: ${ApiMessages.DocumentReadyDetail(event.fileName)}`
      );
    } else if (event.status === 'Failed') {
      this.toastService.error(
        `${ApiMessages.DocumentProcessingFailed.summary}: ${ApiMessages.DocumentProcessingFailedDetail(event.fileName)}`
      );
    }
  }

  private onDocumentDeleted(documentId: string): void {
    this.documents.set(this.documents().filter(d => d.id !== documentId));
  }

  confirmDelete(id: string): void {
    this.documentToDelete.set(id);
  }

  cancelDelete(): void {
    this.documentToDelete.set(null);
  }

  executeDelete(): void {
    const id = this.documentToDelete();
    if (!id) return;

    this.isDeleting.set(true);
    const snapshot = this.documents();
    const originalIndex = snapshot.findIndex(d => d.id === id);
    const documentToRemove = originalIndex >= 0 ? snapshot[originalIndex] : undefined;

    this.documents.set(snapshot.filter(d => d.id !== id));
    this.documentToDelete.set(null);

    this.documentService
      .deleteDocument(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.toastService.success(ApiMessages.DocumentDeleted.detail);
          this.isDeleting.set(false);
        },
        error: () => {
          if (documentToRemove) {
            const restored = [...this.documents()];
            restored.splice(Math.min(originalIndex, restored.length), 0, documentToRemove);
            this.documents.set(restored);
          }
          this.toastService.error(ApiMessages.DocumentDeleteFailed.detail);
          this.isDeleting.set(false);
        }
      });
  }

  openUploadDialog(): void {
    this.uploadingDocumentId.set(null);
    this.showUploadDialog.set(true);
  }

  openUploadNewVersion(documentId: string): void {
    this.uploadingDocumentId.set(documentId);
    this.showUploadDialog.set(true);
  }

  selectStatus(status: 'All' | Document['status']): void {
    this.selectedStatus.set(status);
  }

  onStatusCardKeydown(event: KeyboardEvent, status: 'All' | Document['status']): void {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.selectStatus(status);
    }
  }

  onStatusFilterChange(value: string): void {
    if (VALID_STATUSES.has(value)) {
      this.selectedStatus.set(value as 'All' | Document['status']);
    }
  }

  private countByStatus(status: Document['status']): number {
    return this.documents().filter(document => document.status === status).length;
  }
}
