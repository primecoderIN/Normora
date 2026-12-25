import { Component, computed, input, output, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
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
 * Allows employers to scope document access to specific departments or designate them as Company-Wide.
 */
@Component({
  selector: 'app-document-upload-modal',
  standalone: true,
  imports: [
    CommonModule,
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
  visible = input.required<boolean>();
  departments = input.required<Department[]>();
  uploadUrl = input<string>();
  isPersonal = input<boolean>(false);
  tenantName = input<string>('your organization');
  documentId = input<string | null>(null);
  visibleChange = output<boolean>();
  uploadSuccess = output<Document | undefined>();
  uploadError = output<unknown>();

  protected readonly uploadIcon = Upload;

  selectedDeptIds = signal<string[]>([]);
  selectedFiles = signal<File[]>([]);
  uploadProgress = signal<number | null>(null);
  fileError = signal<string | null>(null);
  isUploading = signal<boolean>(false);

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

  private documentService = inject(DocumentService);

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
      this.fileError.set(`${first.file.name} exceeds the 20 MB upload limit.`);
    } else if (first.reason === 'type') {
      this.fileError.set(`${first.file.name} is not a supported document or image type.`);
    } else {
      this.fileError.set(`Only one file can be uploaded at a time.`);
    }
  }

  // Upload Dispatcher:
  // Submits the multipart form payload with selected department scopes to the DocumentService.
  // Tracks upload progress events and emits uploadSuccess on completion.
  upload(): void {
    const file = this.selectedFile();
    if (!file || this.isUploading()) return;

    this.isUploading.set(true);
    this.uploadProgress.set(5);
    this.fileError.set(null);

    this.documentService.uploadDocument(file, this.selectedDeptIds(), this.documentId()).subscribe({
      next: (event) => {
        if (typeof event.percent === 'number') {
          this.uploadProgress.set(event.percent);
        }
        if (event.percent === 100) {
          this.isUploading.set(false);
          this.selectedFiles.set([]);
          this.selectedDeptIds.set([]);
          this.uploadProgress.set(null);
          this.uploadSuccess.emit(event.document);
        }
      },
      error: (err: unknown) => {
        this.isUploading.set(false);
        this.uploadProgress.set(null);
        this.uploadError.emit(err);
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

