import { Component, OnDestroy, OnInit, computed, inject, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { DocumentService, Document } from '@core/services/document.service';
import { AuthService } from '@core/services/auth.service';
import { environment } from '@env/environment';
import { CopilotService } from '@core/services/copilot.service';

import { StatCardComponent } from '@shared/components/stat-card/stat-card.component';
import { DocumentListComponent } from '@shared/components/document-list/document-list.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { DocumentUploadModalComponent } from './components/document-upload-modal.component';

import { UserService } from '@core/services/user.service';
import { DocumentRealtimeService, DocumentStatusChanged } from '@core/services/document-realtime.service';
import { DepartmentService, Department } from '@core/services/department.service';
import { RealtimeStateService } from '@core/services/realtime-state.service';
import { ApiMessages } from '@core/constants/api-messages';
import {
  FastButtonComponent,
  FastSearchInputComponent,
  FastSegmentedControlComponent,
  FastSkeletonItemComponent,
  FastUiToastService,
  SegmentedItem,
} from '@primecoderin/fast-ui-angular';
import { Upload } from 'lucide';

@Component({
  selector: 'app-documents',
  standalone: true,
  imports: [
    CommonModule,
    StatCardComponent,
    DocumentListComponent,
    EmptyStateComponent,
    DocumentUploadModalComponent,
    FastButtonComponent,
    FastSearchInputComponent,
    FastSegmentedControlComponent,
    FastSkeletonItemComponent,
  ],
  templateUrl: './documents.html',
})
export class Documents implements OnInit, OnDestroy {
  private documentService = inject(DocumentService);
  private documentRealtimeService = inject(DocumentRealtimeService);
  private toastService = inject(FastUiToastService);
  protected readonly uploadIcon = Upload;
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private departmentService = inject(DepartmentService);
  public userService = inject(UserService);
  public copilotService = inject(CopilotService);
  private realtimeStateService = inject(RealtimeStateService);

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

  departments = signal<Department[]>([]);

  documents = signal<Document[]>([]);
  uploadUrl = `${environment.apiUrl}/api/documents/upload`;

  showUploadDialog = signal(false);
  uploadingDocumentId = signal<string | null>(null);
  isLoading = signal(true);
  selectedStatus = signal<'All' | Document['status']>('All');
  searchTerm = signal('');

  // Phase 20: Inline delete confirmation state
  documentToDelete = signal<string | null>(null);
  isDeleting = signal(false);

  isPersonalWorkspace = this.userService.isPersonalWorkspace;
  activeTenantName = this.userService.activeTenantName;

  filteredDocuments = computed(() => {
    const status = this.selectedStatus();
    const query = this.searchTerm().trim().toLowerCase();

    return this.documents().filter(document => {
      const matchesStatus = status === 'All' || document.status === status;
      const matchesQuery = !query || document.fileName.toLowerCase().includes(query);
      return matchesStatus && matchesQuery;
    });
  });

  readyCount = computed(() => this.countByStatus('Ready'));
  processingCount = computed(() => this.countByStatus('Processing'));
  failedCount = computed(() => this.countByStatus('Failed'));

  statusFilterItems = computed<SegmentedItem[]>(() => [
    { value: 'All', label: `All (${this.documents().length})` },
    { value: 'Ready', label: `Ready (${this.readyCount()})` },
    { value: 'Processing', label: `Processing (${this.processingCount()})` },
    { value: 'Failed', label: `Failed (${this.failedCount()})` },
  ]);

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      if (params['search']) {
        this.searchTerm.set(params['search']);
      }
    });

    this.loadDocuments();
    this.loadDepartments();

    // SignalR Real-Time Ingestion Subscriptions:
    // Resolves current tenant workspace ID and joins the tenant-isolated SignalR notification group.
    // Listens for:
    // 1. DocumentStatusChanged: Updates status badges in real-time as Hangfire processes chunks (Uploaded -> Processing -> Ready/Failed).
    // 2. DocumentDeleted: Immediately removes deleted document rows from the reactive signal list without page reload.
    const activeId = this.userService.activeTenantId();
    const tenantId = activeId || this.userService.currentUser()?.memberships[0]?.tenantId;
    if (tenantId) {
      void this.documentRealtimeService
        .connect(
          tenantId, 
          event => this.onDocumentStatusChanged(event),
          documentId => this.onDocumentDeleted(documentId)
        )
        .catch(error => console.error('Failed to connect to document realtime events:', error));
    }
  }

  ngOnDestroy() {
    // Teardown: Disconnect from SignalR hub group when leaving employer documents view
    void this.documentRealtimeService.disconnect();
  }

  loadDocuments() {
    this.isLoading.set(true);
    this.documentService.getDocuments().subscribe({
      next: (docs) => { this.documents.set(docs || []); this.isLoading.set(false); },
      error: (err) => { console.error('Failed to load documents', err); this.isLoading.set(false); }
    });
  }

  loadDepartments() {
    this.departmentService.getAll().subscribe({
      next: (depts) => this.departments.set(depts || [])
    });
  }

  onUploadSuccess(_event: unknown) {
    this.toastService.success(ApiMessages.DocumentUploaded.detail);
    this.showUploadDialog.set(false);
    this.uploadingDocumentId.set(null);
    this.loadDocuments();
  }

  onUploadError(event: unknown) {
    let errorDetail: string = ApiMessages.UploadFailed.detail;
    const errorObj = event as { error?: { error?: string; message?: string } } | null;
    if (errorObj?.error?.error && typeof errorObj.error.error === 'string') {
      errorDetail = errorObj.error.error;
    } else if (errorObj?.error?.message && typeof errorObj.error.message === 'string') {
      errorDetail = errorObj.error.message;
    }
    this.toastService.error(`${ApiMessages.UploadFailed.summary}: ${errorDetail}`);
  }

  private onDocumentStatusChanged(event: DocumentStatusChanged) {
    const currentDocuments = this.documents();
    const documentExists = currentDocuments.some(document => document.id === event.documentId);

    if (!documentExists) {
      this.loadDocuments();
      return;
    }

    this.documents.set(currentDocuments.map(document =>
      document.id === event.documentId
        ? { ...document, status: event.status }
        : document));

    if (event.status === 'Ready') {
      this.toastService.success(`${ApiMessages.DocumentReady.summary}: ${event.fileName} is ready for search.`);
    } else if (event.status === 'Failed') {
      this.toastService.error(`${ApiMessages.DocumentProcessingFailed.summary}: ${event.fileName} could not be processed.`);
    }
  }

  private onDocumentDeleted(documentId: string) {
    this.documents.set(this.documents().filter(d => d.id !== documentId));
  }

  confirmDelete(id: string) {
    this.documentToDelete.set(id);
  }

  cancelDelete() {
    this.documentToDelete.set(null);
  }

  executeDelete() {
    const id = this.documentToDelete();
    if (!id) return;
    
    this.isDeleting.set(true);
    const documentToRemove = this.documents().find(d => d.id === id);
    
    // Optimistic UI removal
    this.documents.set(this.documents().filter(d => d.id !== id));
    this.documentToDelete.set(null);

    this.documentService.deleteDocument(id).subscribe({
      next: () => {
        this.toastService.success(ApiMessages.DocumentDeleted.detail);
        this.isDeleting.set(false);
      },
      error: (err) => {
        console.error('Failed to delete', err);
        // Revert optimistic removal
        if (documentToRemove) {
          this.documents.set([...this.documents(), documentToRemove]);
        }
        this.toastService.error(ApiMessages.DocumentDeleteFailed.detail);
        this.isDeleting.set(false);
      }
    });
  }

  openUploadDialog() {
    this.uploadingDocumentId.set(null);
    this.showUploadDialog.set(true);
  }

  // Document Versioning (Phase 19): Triggered from the document list to upload a new file version.
  // It passes the documentId to the DocumentUploadModalComponent.
  openUploadNewVersion(documentId: string) {
    this.uploadingDocumentId.set(documentId);
    this.showUploadDialog.set(true);
  }

  selectStatus(status: 'All' | Document['status']) {
    this.selectedStatus.set(status);
  }

  onStatusFilterChange(value: string) {
    if (value === 'All' || value === 'Uploaded' || value === 'Processing' || value === 'Ready' || value === 'Failed') {
      this.selectedStatus.set(value);
    }
  }

  private countByStatus(status: Document['status']) {
    return this.documents().filter(document => document.status === status).length;
  }
}
