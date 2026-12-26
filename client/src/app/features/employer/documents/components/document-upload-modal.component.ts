import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiMessages } from '@core/constants/api-messages';
import { Department } from '@core/services/department.service';
import { DocumentService, Document } from '@core/services/document.service';
import {
  ComboboxOption,
  FastButtonComponent,
  FastDialogComponent,
  FastFieldFrameComponent,
  FastFileUploadComponent,
  FastMultiSelectComponent,
  FileUploadRejection,
  FileUploadStatus,
} from '@primecoderin/fast-ui-angular';
import { Upload } from 'lucide';

/**
 * Modal dialog for uploading new company documents or publishing revisions to existing documents.
 * Waits for the authoritative HTTP response (`event.document`) before emitting success and locks dismissal while uploading.
 */
@Component({
  selector: 'app-document-upload-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FastDialogComponent,
    FastFieldFrameComponent,
    FastMultiSelectComponent,
    FastFileUploadComponent,
    FastButtonComponent,
  ],
  template: `
    <fast-dialog
      [open]="visible()"
      (openChange)="onDialogOpenChange($event)"
      [modalType]="isUploading() ? 'alert' : 'modal'"
      [closeLabel]="isUploading() ? undefined : 'Close dialog'"
      [title]="documentId() ? 'Upload new version' : 'Upload document'"
      [description]="documentId() ? 'Publish a revised file while keeping existing department permissions.' : 'Add a file to your organization knowledge base.'"
      [icon]="uploadIcon"
      size="default"
    >
      <div class="flex flex-col gap-4">
        @if (!isPersonal() && !documentId()) {
          <fast-field-frame
            label="Who has access"
            hint="If no departments are selected, all employees can search this document."
          >
            <fast-multi-select
              [value]="selectedDeptIds()"
              (valueChange)="selectedDeptIds.set($event)"
              [options]="departmentOptions()"
              [placeholder]="'Everyone in ' + tenantName() + ' (Select departments to restrict access)'"
              [disabled]="isUploading()"
            />
          </fast-field-frame>
        }

        <fast-field-frame
          label="File"
          [required]="true"
          [errorMessage]="fileError() || undefined"
        >
          <fast-file-upload
            [files]="selectedFiles()"
            (filesChange)="onFilesChange($event)"
            accept=".pdf,.docx,.txt,.png,.jpg,.jpeg,.webp"
            [maxSizeBytes]="20971520"
            [multiple]="false"
            [maxFiles]="1"
            [statuses]="uploadStatuses()"
            [disabled]="isUploading()"
            description="PDF, DOCX, TXT, PNG, JPG, or WEBP up to 20 MB"
            (rejected)="onFilesRejected($event)"
          />
        </fast-field-frame>
      </div>

      <div slot="actions" class="flex items-center justify-end gap-2 w-full">
        <fast-button
          variant="outline"
          size="medium"
          (clicked)="cancel()"
          [disabled]="isUploading()"
        >
          Cancel
        </fast-button>
        <fast-button
          variant="primary"
          size="medium"
          (clicked)="upload()"
          [disabled]="!selectedFile() || isUploading()"
          [isLoading]="isUploading()"
          [icon]="uploadIcon"
        >
          Upload
        </fast-button>
      </div>
    </fast-dialog>
  `
})
export class DocumentUploadModalComponent {
  private readonly documentService = inject(DocumentService);
  private readonly destroyRef = inject(DestroyRef);

  readonly visible = input.required<boolean>();
  readonly departments = input.required<Department[]>();
  readonly isPersonal = input<boolean>(false);
  readonly tenantName = input<string>('your organization');
  readonly documentId = input<string | null>(null);
  readonly visibleChange = output<boolean>();
  readonly uploadSuccess = output<Document | undefined>();
  readonly uploadError = output<unknown>();

  protected readonly uploadIcon = Upload;

  readonly selectedDeptIds = signal<string[]>([]);
  readonly selectedFiles = signal<File[]>([]);
  readonly uploadProgress = signal<number | null>(null);
  readonly fileError = signal<string | null>(null);
  readonly isUploading = signal<boolean>(false);

  readonly selectedFile = computed<File | null>(() => this.selectedFiles()[0] ?? null);

  readonly departmentOptions = computed<ComboboxOption[]>(() =>
    this.departments().map(dept => ({ value: dept.id, label: dept.name }))
  );

  readonly uploadStatuses = computed<ReadonlyMap<File, FileUploadStatus> | undefined>(() => {
    const file = this.selectedFile();
    const progress = this.uploadProgress();
    if (!file || progress === null) return undefined;
    return new Map<File, FileUploadStatus>([[file, { progress }]]);
  });

  onDialogOpenChange(open: boolean): void {
    if (!open && !this.isUploading()) {
      this.cancel();
    }
  }

  onFilesChange(files: File[]): void {
    this.fileError.set(null);
    this.uploadProgress.set(null);
    this.selectedFiles.set(files.slice(0, 1));
  }

  onFilesRejected(rejections: FileUploadRejection[]): void {
    if (rejections.length === 0) return;
    const first = rejections[0];
    if (first.reason === 'size') {
      this.fileError.set(ApiMessages.DocumentUploadRejectedSize(first.file.name));
    } else if (first.reason === 'type') {
      this.fileError.set(ApiMessages.DocumentUploadRejectedType(first.file.name));
    } else {
      this.fileError.set(ApiMessages.DocumentUploadRejectedCount);
    }
  }

  upload(): void {
    const file = this.selectedFile();
    if (!file || this.isUploading()) return;

    this.isUploading.set(true);
    this.uploadProgress.set(5);
    this.fileError.set(null);

    let completedDoc: Document | undefined;
    let receivedServerResponse = false;

    this.documentService
      .uploadDocument(file, this.selectedDeptIds(), this.documentId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (event) => {
          if (typeof event.percent === 'number') {
            // Cap progress at 95% until the server confirms persistence
            const visualPercent = event.document !== undefined ? 100 : Math.min(95, event.percent);
            this.uploadProgress.set(visualPercent);
          }
          if (event.document !== undefined) {
            receivedServerResponse = true;
            completedDoc = event.document;
          }
        },
        error: (err: unknown) => {
          this.isUploading.set(false);
          this.uploadProgress.set(null);
          this.uploadError.emit(err);
        },
        complete: () => {
          this.isUploading.set(false);
          this.selectedFiles.set([]);
          this.selectedDeptIds.set([]);
          this.uploadProgress.set(null);
          if (receivedServerResponse) {
            this.uploadSuccess.emit(completedDoc);
          }
        },
      });
  }

  cancel(): void {
    this.selectedFiles.set([]);
    this.selectedDeptIds.set([]);
    this.uploadProgress.set(null);
    this.fileError.set(null);
    this.visibleChange.emit(false);
  }
}
