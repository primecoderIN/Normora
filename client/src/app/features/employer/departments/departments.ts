import { Component, OnInit, inject, signal, computed, effect } from '@angular/core';
import { Observable } from 'rxjs';
import { CommonModule } from '@angular/common';
import { DepartmentService, Department } from '@core/services/department.service';
import { TenantService, TenantEmployeeDto } from '@core/services/tenant.service';
import { DocumentService } from '@core/services/document.service';
import { RealtimeStateService } from '@core/services/realtime-state.service';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { StatCardComponent } from '@shared/components/stat-card/stat-card.component';
import { ConfirmDialogComponent } from '@shared/components/confirm-dialog/confirm-dialog.component';
import { DepartmentListComponent } from './components/department-list.component';
import { DepartmentFormComponent } from './components/department-form.component';
import {
  FastButtonComponent,
  FastEmptyStateComponent,
  FastSearchInputComponent,
  FastSkeletonItemComponent,
} from '@primecoderin/fast-ui-angular';

/**
 * Employer department management feature view.
 * Handles department creation, updating, deletion, and search filtering using Angular signals.
 */
@Component({
  selector: 'app-departments',
  standalone: true,
  imports: [
    CommonModule,
    PageHeaderComponent,
    StatCardComponent,
    ConfirmDialogComponent,
    DepartmentListComponent,
    DepartmentFormComponent,
    FastButtonComponent,
    FastEmptyStateComponent,
    FastSearchInputComponent,
    FastSkeletonItemComponent,
  ],
  templateUrl: './departments.html',
})
export class Departments implements OnInit {
  private deptService = inject(DepartmentService);
  private tenantService = inject(TenantService);
  private documentService = inject(DocumentService);
  private realtimeStateService = inject(RealtimeStateService);

  constructor() {
    effect(() => {
      const version = this.realtimeStateService.dataVersion();
      if (version > 1) {
        this.loadDepartments();
      }
    });
  }

  departments = signal<Department[]>([]);
  assignedEmployeesCount = signal<number>(0);
  scopedDocumentsCount = signal<number>(0);
  isLoading = signal(true);

  isSaving = signal(false);

  showModal = signal(false);
  editTarget = signal<Department | null>(null);
  deleteTarget = signal<Department | null>(null);

  searchTerm = signal('');
  formError = signal('');

  filtered = computed(() => {
    const q = this.searchTerm().toLowerCase().trim();
    if (!q) return this.departments();
    return this.departments().filter(d => d.name.toLowerCase().includes(q) || (d.description ?? '').toLowerCase().includes(q));
  });

  ngOnInit() {
    this.loadDepartments();
  }

  loadDepartments() {
    this.isLoading.set(true);
    this.deptService.getAll().subscribe({
      next: data => { this.departments.set(data ?? []); this.isLoading.set(false); },
      error: () => this.isLoading.set(false),
    });

    this.tenantService.getEmployees(1, 100).subscribe({
      next: (res) => {
        const list: TenantEmployeeDto[] = res.data?.items || [];
        const count = list.filter((e: TenantEmployeeDto) => e.departments && e.departments.length > 0).length;
        this.assignedEmployeesCount.set(count);
      },
      error: () => {}
    });

    this.documentService.getDocuments().subscribe({
      next: (docs) => {
        const count = (docs || []).filter(d => d.departmentIds && d.departmentIds.length > 0).length;
        this.scopedDocumentsCount.set(count);
      },
      error: () => {}
    });
  }

  openCreate() {
    this.editTarget.set(null);
    this.formError.set('');
    this.showModal.set(true);
  }

  openEdit(dept: Department) {
    this.editTarget.set(dept);
    this.formError.set('');
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
    this.editTarget.set(null);
    this.formError.set('');
  }

  onSave(payload: { name: string; description: string }) {
    // Department Mutation Dispatch (Create vs Update):
    // 1. If editTarget is set, issues PUT /api/departments/{id} verifying BOLA tenant ownership.
    // 2. If editTarget is null, issues POST /api/departments checking case-insensitive name uniqueness.
    // 3. On success: Dismisses modal, resets editing state, and refreshes the reactive department signal.
    this.isSaving.set(true);
    this.formError.set('');
    const target = this.editTarget();

    const obs: Observable<unknown> = target
      ? this.deptService.update(target.id, payload)
      : this.deptService.create(payload);

    obs.subscribe({
      next: () => { this.isSaving.set(false); this.closeModal(); this.loadDepartments(); },
      error: (err: { error?: { message?: string } }) => {
        this.isSaving.set(false);
        this.formError.set(err?.error?.message ?? 'Something went wrong. Please try again.');
      },
    });
  }

  confirmDelete(dept: Department) {
    this.deleteTarget.set(dept);
    this.formError.set('');
  }

  onDelete() {
    // Department Cascade Deletion:
    // Dispatches DELETE /api/departments/{id}.
    // Removing the department cascades across relational mappings, unlinking employee direct assignments
    // and user group department links without deleting the underlying users.
    const target = this.deleteTarget();
    if (!target) return;
    this.isSaving.set(true);
    this.deptService.delete(target.id).subscribe({
      next: () => { this.isSaving.set(false); this.deleteTarget.set(null); this.loadDepartments(); },
      error: (err: { error?: { message?: string } }) => {
        this.isSaving.set(false);
        this.formError.set(err?.error?.message ?? 'Failed to delete department.');
      },
    });
  }
}
