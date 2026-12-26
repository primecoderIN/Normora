import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';
import {
  FastAlertComponent,
  FastButtonComponent,
  FastEmptyStateComponent,
  FastSearchInputComponent,
  FastSkeletonItemComponent,
} from '@primecoderin/fast-ui-angular';
import { Building2, FileText, Plus, Users } from 'lucide';
import { ApiMessages } from '@core/constants/api-messages';
import { DepartmentService, Department } from '@core/services/department.service';
import { DocumentService } from '@core/services/document.service';
import { RealtimeStateService } from '@core/services/realtime-state.service';
import { TenantService, TenantEmployeeDto } from '@core/services/tenant.service';
import { ConfirmDialogComponent } from '@shared/components/confirm-dialog/confirm-dialog.component';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { StatCardComponent } from '@shared/components/stat-card/stat-card.component';
import { DepartmentFormComponent } from './components/department-form.component';
import { DepartmentListComponent } from './components/department-list.component';

/**
 * Employer department management view.
 * Computes live per-department employee and document counts and surfaces API errors cleanly.
 */
@Component({
  selector: 'app-departments',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeaderComponent,
    StatCardComponent,
    ConfirmDialogComponent,
    DepartmentListComponent,
    DepartmentFormComponent,
    FastAlertComponent,
    FastButtonComponent,
    FastEmptyStateComponent,
    FastSearchInputComponent,
    FastSkeletonItemComponent,
  ],
  templateUrl: './departments.html',
})
export class Departments implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly deptService = inject(DepartmentService);
  private readonly tenantService = inject(TenantService);
  private readonly documentService = inject(DocumentService);
  private readonly realtimeStateService = inject(RealtimeStateService);

  protected readonly plusIcon = Plus;
  protected readonly buildingIcon = Building2;
  protected readonly usersIcon = Users;
  protected readonly fileTextIcon = FileText;

  readonly departments = signal<Department[]>([]);
  readonly assignedEmployeesCount = signal<number>(0);
  readonly scopedDocumentsCount = signal<number>(0);
  readonly employeeCountsByDept = signal<ReadonlyMap<string, number>>(new Map());
  readonly documentCountsByDept = signal<ReadonlyMap<string, number>>(new Map());
  readonly isLoading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly isSaving = signal(false);

  readonly showModal = signal(false);
  readonly editTarget = signal<Department | null>(null);
  readonly deleteTarget = signal<Department | null>(null);

  readonly searchTerm = signal('');
  readonly formError = signal('');

  readonly filtered = computed(() => {
    const q = this.searchTerm().toLowerCase().trim();
    if (!q) return this.departments();
    return this.departments().filter(
      d => d.name.toLowerCase().includes(q) || (d.description ?? '').toLowerCase().includes(q)
    );
  });

  constructor() {
    effect(() => {
      const version = this.realtimeStateService.dataVersion();
      if (version > 1) {
        this.loadDepartments();
      }
    });
  }

  ngOnInit(): void {
    this.loadDepartments();
  }

  loadDepartments(): void {
    this.isLoading.set(true);
    this.loadError.set(null);

    this.deptService
      .getAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: data => {
          this.departments.set(data ?? []);
          this.isLoading.set(false);
        },
        error: () => {
          this.loadError.set(ApiMessages.DepartmentsLoadFailed);
          this.isLoading.set(false);
        },
      });

    this.tenantService
      .getEmployees(1, 500)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          const list: TenantEmployeeDto[] = res.data?.items || [];
          const counts = new Map<string, number>();
          let assignedCount = 0;
          for (const emp of list) {
            if (emp.departments && emp.departments.length > 0) {
              assignedCount++;
              for (const d of emp.departments) {
                counts.set(d.id, (counts.get(d.id) ?? 0) + 1);
              }
            }
          }
          this.assignedEmployeesCount.set(assignedCount);
          this.employeeCountsByDept.set(counts);
        },
        error: () => void 0
      });

    this.documentService
      .getDocuments()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (docs) => {
          const list = docs || [];
          const counts = new Map<string, number>();
          let scopedCount = 0;
          for (const doc of list) {
            if (doc.departmentIds && doc.departmentIds.length > 0) {
              scopedCount++;
              for (const id of doc.departmentIds) {
                counts.set(id, (counts.get(id) ?? 0) + 1);
              }
            }
          }
          this.scopedDocumentsCount.set(scopedCount);
          this.documentCountsByDept.set(counts);
        },
        error: () => void 0
      });
  }

  openCreate(): void {
    this.editTarget.set(null);
    this.formError.set('');
    this.showModal.set(true);
  }

  openEdit(dept: Department): void {
    this.editTarget.set(dept);
    this.formError.set('');
    this.showModal.set(true);
  }

  closeModal(): void {
    if (this.isSaving()) return;
    this.showModal.set(false);
    this.editTarget.set(null);
    this.formError.set('');
  }

  onSave(payload: { name: string; description?: string }): void {
    this.isSaving.set(true);
    this.formError.set('');
    const target = this.editTarget();

    const obs: Observable<unknown> = target
      ? this.deptService.update(target.id, payload)
      : this.deptService.create(payload);

    obs.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.closeModal();
        this.loadDepartments();
      },
      error: (err: { error?: { message?: string } }) => {
        this.isSaving.set(false);
        this.formError.set(err?.error?.message ?? ApiMessages.DepartmentSaveFailed);
      },
    });
  }

  confirmDelete(dept: Department): void {
    this.deleteTarget.set(dept);
    this.formError.set('');
  }

  cancelDelete(): void {
    if (this.isSaving()) return;
    this.deleteTarget.set(null);
    this.formError.set('');
  }

  onDelete(): void {
    const target = this.deleteTarget();
    if (!target || this.isSaving()) return;
    this.isSaving.set(true);
    this.deptService
      .delete(target.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.deleteTarget.set(null);
          this.formError.set('');
          this.loadDepartments();
        },
        error: (err: { error?: { message?: string } }) => {
          this.isSaving.set(false);
          this.formError.set(err?.error?.message ?? ApiMessages.DepartmentDeleteFailed);
        },
      });
  }
}
