import { Component, OnInit, inject, signal, computed, effect } from '@angular/core';
import { Observable } from 'rxjs';
import { CommonModule } from '@angular/common';
import { UserGroupService, UserGroup, UserGroupDetail } from '@core/services/user-group.service';
import { DepartmentService, Department } from '@core/services/department.service';
import { TenantService, TenantEmployeeDto } from '@core/services/tenant.service';
import { RealtimeStateService } from '@core/services/realtime-state.service';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { StatCardComponent } from '@shared/components/stat-card/stat-card.component';
import { ConfirmDialogComponent } from '@shared/components/confirm-dialog/confirm-dialog.component';
import { UserGroupListComponent } from './components/user-group-list.component';
import { UserGroupFormComponent } from './components/user-group-form.component';
import { UserGroupAssignmentsComponent } from './components/user-group-assignments.component';
import {
  FastButtonComponent,
  FastEmptyStateComponent,
  FastSearchInputComponent,
  FastSkeletonItemComponent,
} from '@primecoderin/fast-ui-angular';

@Component({
  selector: 'app-user-groups',
  standalone: true,
  imports: [
    CommonModule,
    PageHeaderComponent,
    StatCardComponent,
    ConfirmDialogComponent,
    UserGroupListComponent,
    UserGroupFormComponent,
    UserGroupAssignmentsComponent,
    FastButtonComponent,
    FastEmptyStateComponent,
    FastSearchInputComponent,
    FastSkeletonItemComponent,
  ],
  templateUrl: './user-groups.html',
})
export class UserGroups implements OnInit {
  private groupService = inject(UserGroupService);
  private deptService = inject(DepartmentService);
  private tenantService = inject(TenantService);
  private realtimeStateService = inject(RealtimeStateService);

  constructor() {
    effect(() => {
      const version = this.realtimeStateService.dataVersion();
      if (version > 1) {
        this.loadGroups();
      }
    });
  }

  groups = signal<UserGroup[]>([]);
  allDepartments = signal<Department[]>([]);
  allEmployees = signal<TenantEmployeeDto[]>([]);
  isLoading = signal(true);
  isSaving = signal(false);
  loadingDetail = signal(false);

  showModal = signal(false);
  editTarget = signal<UserGroup | null>(null);
  deleteTarget = signal<UserGroup | null>(null);

  showAssignmentsModal = signal(false);
  assignmentTarget = signal<UserGroup | null>(null);
  assignmentDetail = signal<UserGroupDetail | null>(null);

  searchTerm = signal('');
  formError = signal('');

  filtered = computed(() => {
    const q = this.searchTerm().toLowerCase().trim();
    if (!q) return this.groups();
    return this.groups().filter(g =>
      g.name.toLowerCase().includes(q) || (g.description ?? '').toLowerCase().includes(q)
    );
  });

  totalMembersCount = computed(() => {
    return this.groups().reduce((acc, g) => acc + (g.memberCount || 0), 0);
  });

  totalDepartmentsAssignedCount = computed(() => {
    return this.groups().reduce((acc, g) => acc + (g.departmentCount || 0), 0);
  });

  ngOnInit() {
    this.loadGroups();
    this.deptService.getAll().subscribe({ next: data => this.allDepartments.set(data ?? []) });
    this.tenantService.getEmployees(1, 1000).subscribe({ next: res => this.allEmployees.set(res.data?.items ?? []) });
  }

  loadGroups() {
    this.isLoading.set(true);
    this.groupService.getAll().subscribe({
      next: data => { this.groups.set(data ?? []); this.isLoading.set(false); },
      error: () => this.isLoading.set(false),
    });
  }

  openCreate() {
    this.editTarget.set(null);
    this.formError.set('');
    this.showModal.set(true);
  }

  openEdit(group: UserGroup) {
    this.editTarget.set(group);
    this.formError.set('');
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
    this.editTarget.set(null);
    this.formError.set('');
  }

  onSaveForm(payload: { name: string; description: string }) {
    // User Group Metadata Save (Create vs Update):
    // 1. If editTarget is set, issues PUT /api/user-groups/{id} verifying BOLA tenant ownership.
    // 2. If editTarget is null, issues POST /api/user-groups verifying case-insensitive name uniqueness.
    // 3. On completion, dismisses modal and refreshes the reactive groups signal.
    this.isSaving.set(true);
    this.formError.set('');
    const target = this.editTarget();

    const obs: Observable<unknown> = target
      ? this.groupService.update(target.id, payload)
      : this.groupService.create(payload);

    obs.subscribe({
      next: () => { this.isSaving.set(false); this.closeModal(); this.loadGroups(); },
      error: (err: { error?: { message?: string } }) => {
        this.isSaving.set(false);
        this.formError.set(err?.error?.message ?? 'Something went wrong.');
      },
    });
  }

  // --- Assignments ---

  async openAssignments(group: UserGroup) {
    // Group Assignment Drawer Activation:
    // Fetches full detail (assigned members and departments) to populate the dual multi-select selector.
    this.assignmentTarget.set(group);
    this.formError.set('');
    this.loadingDetail.set(true);
    this.showAssignmentsModal.set(true);

    this.groupService.getById(group.id).subscribe({
      next: detail => {
        this.assignmentDetail.set(detail);
        this.loadingDetail.set(false);
      },
      error: () => this.loadingDetail.set(false),
    });
  }

  closeAssignmentsModal() {
    this.showAssignmentsModal.set(false);
    this.assignmentTarget.set(null);
    this.assignmentDetail.set(null);
    this.formError.set('');
  }

  onSaveAssignments(payload: { memberUserIds: string[]; departmentIds: string[] }) {
    // Group Assignment Synchronization:
    // Posts memberUserIds and departmentIds to PUT /api/user-groups/{id}/assignments.
    // The backend validates that all departmentIds and userIds strictly belong to the current active tenant
    // (SEC-17 defense) before synchronizing relational join tables.
    const target = this.assignmentTarget();
    if (!target) return;
    this.isSaving.set(true);
    this.formError.set('');

    this.groupService.updateAssignments(target.id, payload).subscribe({
      next: () => { this.isSaving.set(false); this.closeAssignmentsModal(); this.loadGroups(); },
      error: (err: { error?: { message?: string } }) => {
        this.isSaving.set(false);
        this.formError.set(err?.error?.message ?? 'Failed to save assignments.');
      },
    });
  }

  // --- Delete ---

  confirmDelete(group: UserGroup) {
    this.deleteTarget.set(group);
    this.formError.set('');
  }

  onDelete() {
    // User Group Deletion:
    // Dispatches DELETE /api/user-groups/{id}.
    // Unlinks group memberships and department associations while preserving the underlying users and departments.
    const target = this.deleteTarget();
    if (!target) return;
    this.isSaving.set(true);
    this.groupService.delete(target.id).subscribe({
      next: () => { this.isSaving.set(false); this.deleteTarget.set(null); this.loadGroups(); },
      error: (err: { error?: { message?: string } }) => {
        this.isSaving.set(false);
        this.formError.set(err?.error?.message ?? 'Failed to delete group.');
      },
    });
  }
}

