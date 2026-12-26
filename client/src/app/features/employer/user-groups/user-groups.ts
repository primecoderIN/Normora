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
import { Building2, Plus, User, Users } from 'lucide';
import { ApiMessages } from '@core/constants/api-messages';
import { DepartmentService, Department } from '@core/services/department.service';
import { RealtimeStateService } from '@core/services/realtime-state.service';
import { TenantService, TenantEmployeeDto } from '@core/services/tenant.service';
import { UserGroupService, UserGroup, UserGroupDetail } from '@core/services/user-group.service';
import { ConfirmDialogComponent } from '@shared/components/confirm-dialog/confirm-dialog.component';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { StatCardComponent } from '@shared/components/stat-card/stat-card.component';
import { UserGroupAssignmentsComponent } from './components/user-group-assignments.component';
import { UserGroupFormComponent } from './components/user-group-form.component';
import { UserGroupListComponent } from './components/user-group-list.component';

@Component({
  selector: 'app-user-groups',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeaderComponent,
    StatCardComponent,
    ConfirmDialogComponent,
    UserGroupListComponent,
    UserGroupFormComponent,
    UserGroupAssignmentsComponent,
    FastAlertComponent,
    FastButtonComponent,
    FastEmptyStateComponent,
    FastSearchInputComponent,
    FastSkeletonItemComponent,
  ],
  templateUrl: './user-groups.html',
})
export class UserGroups implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly groupService = inject(UserGroupService);
  private readonly deptService = inject(DepartmentService);
  private readonly tenantService = inject(TenantService);
  private readonly realtimeStateService = inject(RealtimeStateService);

  protected readonly plusIcon = Plus;
  protected readonly usersIcon = Users;
  protected readonly userIcon = User;
  protected readonly buildingIcon = Building2;

  readonly groups = signal<UserGroup[]>([]);
  readonly allDepartments = signal<Department[]>([]);
  readonly allEmployees = signal<TenantEmployeeDto[]>([]);
  readonly isLoading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly isSaving = signal(false);
  readonly loadingDetail = signal(false);

  readonly showModal = signal(false);
  readonly editTarget = signal<UserGroup | null>(null);
  readonly deleteTarget = signal<UserGroup | null>(null);

  readonly showAssignmentsModal = signal(false);
  readonly assignmentTarget = signal<UserGroup | null>(null);
  readonly assignmentDetail = signal<UserGroupDetail | null>(null);

  readonly searchTerm = signal('');
  readonly formError = signal('');

  readonly filtered = computed(() => {
    const q = this.searchTerm().toLowerCase().trim();
    if (!q) return this.groups();
    return this.groups().filter(
      g => g.name.toLowerCase().includes(q) || (g.description ?? '').toLowerCase().includes(q)
    );
  });

  readonly totalMembersCount = computed(() =>
    this.groups().reduce((acc, g) => acc + (g.memberCount || 0), 0)
  );

  readonly totalDepartmentsAssignedCount = computed(() =>
    this.groups().reduce((acc, g) => acc + (g.departmentCount || 0), 0)
  );

  constructor() {
    effect(() => {
      const version = this.realtimeStateService.dataVersion();
      if (version > 1) {
        this.loadGroups();
        this.loadReferenceData();
      }
    });
  }

  ngOnInit(): void {
    this.loadGroups();
    this.loadReferenceData();
  }

  loadReferenceData(): void {
    this.deptService
      .getAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: data => this.allDepartments.set(data ?? []),
        error: () => void 0
      });

    this.tenantService
      .getEmployees(1, 1000)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: res => this.allEmployees.set(res.data?.items ?? []),
        error: () => void 0
      });
  }

  loadGroups(): void {
    this.isLoading.set(true);
    this.loadError.set(null);
    this.groupService
      .getAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: data => {
          this.groups.set(data ?? []);
          this.isLoading.set(false);
        },
        error: () => {
          this.loadError.set(ApiMessages.UserGroupsLoadFailed);
          this.isLoading.set(false);
        },
      });
  }

  openCreate(): void {
    this.editTarget.set(null);
    this.formError.set('');
    this.showModal.set(true);
  }

  openEdit(group: UserGroup): void {
    this.editTarget.set(group);
    this.formError.set('');
    this.showModal.set(true);
  }

  closeModal(): void {
    if (this.isSaving()) return;
    this.showModal.set(false);
    this.editTarget.set(null);
    this.formError.set('');
  }

  onSaveForm(payload: { name: string; description: string }): void {
    this.isSaving.set(true);
    this.formError.set('');
    const target = this.editTarget();

    const obs: Observable<unknown> = target
      ? this.groupService.update(target.id, payload)
      : this.groupService.create(payload);

    obs.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.closeModal();
        this.loadGroups();
      },
      error: (err: { error?: { message?: string } }) => {
        this.isSaving.set(false);
        this.formError.set(err?.error?.message ?? ApiMessages.UserGroupSaveFailed);
      },
    });
  }

  openAssignments(group: UserGroup): void {
    // Clear stale detail before fetching so a load failure can never save an empty/stale payload
    this.assignmentDetail.set(null);
    this.assignmentTarget.set(group);
    this.formError.set('');
    this.loadingDetail.set(true);
    this.showAssignmentsModal.set(true);

    this.groupService
      .getById(group.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: detail => {
          this.assignmentDetail.set(detail);
          this.loadingDetail.set(false);
        },
        error: () => {
          this.assignmentDetail.set(null);
          this.formError.set(ApiMessages.UserGroupAssignmentsLoadFailed);
          this.loadingDetail.set(false);
        },
      });
  }

  closeAssignmentsModal(): void {
    if (this.isSaving()) return;
    this.showAssignmentsModal.set(false);
    this.assignmentTarget.set(null);
    this.assignmentDetail.set(null);
    this.formError.set('');
  }

  onSaveAssignments(payload: { memberUserIds: string[]; departmentIds: string[] }): void {
    const target = this.assignmentTarget();
    if (!target || !this.assignmentDetail() || this.isSaving()) return;
    this.isSaving.set(true);
    this.formError.set('');

    this.groupService
      .updateAssignments(target.id, payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.closeAssignmentsModal();
          this.loadGroups();
        },
        error: (err: { error?: { message?: string } }) => {
          this.isSaving.set(false);
          this.formError.set(err?.error?.message ?? ApiMessages.UserGroupAssignmentsSaveFailed);
        },
      });
  }

  confirmDelete(group: UserGroup): void {
    this.deleteTarget.set(group);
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
    this.groupService
      .delete(target.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.deleteTarget.set(null);
          this.formError.set('');
          this.loadGroups();
        },
        error: (err: { error?: { message?: string } }) => {
          this.isSaving.set(false);
          this.formError.set(err?.error?.message ?? ApiMessages.UserGroupDeleteFailed);
        },
      });
  }
}
