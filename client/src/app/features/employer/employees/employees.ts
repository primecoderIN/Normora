import { Component, OnInit, TemplateRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { DatePipe, CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { InvitationService } from '@core/services/invitation.service';
import { TenantService, TenantEmployeeDto } from '@core/services/tenant.service';
import { DepartmentService, Department } from '@core/services/department.service';
import { RealtimeStateService } from '@core/services/realtime-state.service';
import { ApiMessages } from '@core/constants/api-messages';
import { StatCardComponent } from '@shared/components/stat-card/stat-card.component';
import {
  DataTableColumn,
  DataTableSort,
  FastAlertComponent,
  FastAvatarComponent,
  FastButtonComponent,
  FastDataTableComponent,
  FastDialogComponent,
  FastEmptyStateComponent,
  FastMenuComponent,
  FastMenuItemComponent,
  FastMenuSeparatorComponent,
  FastPaginationComponent,
  FastSearchInputComponent,
  FastSelectFieldComponent,
  FastSkeletonItemComponent,
  FastTagComponent,
  FastUiToastService,
  SelectOption,
} from '@primecoderin/fast-ui-angular';
import { FastFormTextFieldComponent } from '@primecoderin/fast-ui-angular/forms';
import { EllipsisVertical, Send, UserMinus } from 'lucide';

type EmployeeRow = {
  membershipId: string;
  userId: string;
  displayName: string;
  email: string;
  role: string;
  departments: { id: string; name: string }[];
  joinedAt: string | Date;
};

@Component({
  selector: 'app-employees',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    DatePipe,
    StatCardComponent,
    FastAlertComponent,
    FastAvatarComponent,
    FastButtonComponent,
    FastDataTableComponent,
    FastDialogComponent,
    FastEmptyStateComponent,
    FastFormTextFieldComponent,
    FastMenuComponent,
    FastMenuItemComponent,
    FastMenuSeparatorComponent,
    FastPaginationComponent,
    FastSearchInputComponent,
    FastSelectFieldComponent,
    FastSkeletonItemComponent,
    FastTagComponent,
  ],
  templateUrl: './employees.html',
})
export class Employees implements OnInit {
  private fb = inject(FormBuilder);
  private invitationService = inject(InvitationService);
  private tenantService = inject(TenantService);
  private departmentService = inject(DepartmentService);
  private toastService = inject(FastUiToastService);
  private realtimeStateService = inject(RealtimeStateService);
  private router = inject(Router);

  protected readonly ellipsisIcon = EllipsisVertical;
  protected readonly sendIcon = Send;
  protected readonly userMinusIcon = UserMinus;

  readonly formatInviteEmailError = (): string => 'Please enter a valid work email address.';

  constructor() {
    effect(() => {
      const version = this.realtimeStateService.dataVersion();
      if (version > 1) {
        this.loadEmployees();
        this.loadStats();
      }
    });
  }

  inviteForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
  });

  isInviting = signal(false);
  isLoadingEmployees = signal(true);
  
  // Data
  employees = signal<TenantEmployeeDto[]>([]);
  departments = signal<Department[]>([]);
  readonly departmentOptions = computed<SelectOption[]>(() => [
    { value: '', label: 'All departments' },
    ...this.departments().map(d => ({ value: d.id, label: d.name })),
  ]);
  
  // Stats
  pendingInvites = signal<number>(0);
  adminSeats = signal<number>(0);
  totalEmployees = signal<number>(0);
  
  // UI Messages
  successMessage = signal('');
  errorMessage = signal('');

  // Pagination & Filtering
  currentPage = signal(1);
  pageSize = signal(10);
  totalRecords = signal(0);
  totalPages = signal(0);
  searchQuery = signal('');
  selectedDepartmentId = signal<string | null>(null);

  employeeToRemoveId = signal<string | null>(null);
  isRemoving = signal(false);

  private searchTimeout: ReturnType<typeof setTimeout> | null = null;

  readonly skeletonRows = [1, 2, 3, 4, 5];

  userTpl = viewChild<TemplateRef<{ $implicit: EmployeeRow; row: EmployeeRow }>>('userTpl');
  roleTpl = viewChild<TemplateRef<{ $implicit: EmployeeRow; row: EmployeeRow }>>('roleTpl');
  deptsTpl = viewChild<TemplateRef<{ $implicit: EmployeeRow; row: EmployeeRow }>>('deptsTpl');
  joinedTpl = viewChild<TemplateRef<{ $implicit: EmployeeRow; row: EmployeeRow }>>('joinedTpl');
  actionsTpl = viewChild<TemplateRef<{ $implicit: EmployeeRow; row: EmployeeRow }>>('actionsTpl');

  sortState = signal<DataTableSort | null>(null);

  readonly trackByMembershipId = (row: EmployeeRow): string => row.membershipId;

  readonly sortedEmployeeRows = computed<EmployeeRow[]>(() => {
    const rows: EmployeeRow[] = this.employees().map(e => ({
      membershipId: e.membershipId,
      userId: e.userId,
      displayName: e.displayName || '',
      email: e.email || '',
      role: e.role || 'Employee',
      departments: e.departments || [],
      joinedAt: e.joinedAt || '',
    }));

    const sort = this.sortState();
    if (!sort) return rows;

    const factor = sort.direction === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => {
      if (sort.key === 'role') return a.role.localeCompare(b.role) * factor;
      if (sort.key === 'joinedAt') {
        return (new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime()) * factor;
      }
      return (a.displayName || a.email).localeCompare(b.displayName || b.email) * factor;
    });
  });

  readonly employeeColumns = computed<readonly DataTableColumn<EmployeeRow>[]>(() => [
    { key: 'displayName', header: 'User', sortable: true, cellTemplate: this.userTpl() },
    { key: 'role', header: 'Role', sortable: true, cellTemplate: this.roleTpl() },
    { key: 'departments', header: 'Departments', cellTemplate: this.deptsTpl() },
    { key: 'joinedAt', header: 'Joined', sortable: true, cellTemplate: this.joinedTpl() },
    { key: 'actions', header: 'Actions', align: 'end', width: '72px', cellTemplate: this.actionsTpl() },
  ]);

  readonly employeeToRemove = computed(() => {
    const id = this.employeeToRemoveId();
    if (!id) return null;
    return this.employees().find(e => e.membershipId === id) ?? null;
  });

  readonly removeConfirmDescription = computed(() => {
    const target = this.employeeToRemove();
    const label = target?.displayName || target?.email || 'this member';
    return `Remove ${label} from this workspace? They will lose access immediately.`;
  });

  ngOnInit() {
    this.loadDepartments();
    this.loadEmployees();
    this.loadStats();
  }

  openAssignmentsSettings() {
    this.router.navigate(['../settings/user-groups']);
    this.toastService.info(
      'User Assignments: Manage department and user group access in the User Groups settings.'
    );
  }

  loadDepartments() {
    this.departmentService.getAll().subscribe({
      next: (depts) => {
        this.departments.set(depts || []);
      },
      error: (err: unknown) => console.error('Failed to load departments', err)
    });
  }

  loadEmployees() {
    this.isLoadingEmployees.set(true);
    
    this.tenantService.getEmployees(
      this.currentPage(),
      this.pageSize(),
      this.searchQuery(),
      this.selectedDepartmentId() ?? undefined
    ).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.employees.set(res.data.items || []);
          this.totalRecords.set(res.data.totalCount || 0);
          this.totalPages.set(res.data.totalPages || 0);
          
          // Update total active employees stat only if no filters are applied
          if (!this.searchQuery() && !this.selectedDepartmentId()) {
            this.totalEmployees.set(res.data.totalCount || 0);
          }
        }
        this.isLoadingEmployees.set(false);
      },
      error: (err: unknown) => {
        console.error('Failed to load employees', err);
        this.isLoadingEmployees.set(false);
      }
    });
  }

  loadStats() {
    this.tenantService.getEmployeeStats().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.pendingInvites.set(res.data.pendingInvites);
          this.adminSeats.set(res.data.adminSeats);
        }
      },
      error: (err: unknown) => console.error('Failed to load stats', err)
    });
  }

  onPageChange(page: number) {
    this.currentPage.set(page);
    this.loadEmployees();
  }

  onPageSizeChange(size: number) {
    this.pageSize.set(size);
    this.currentPage.set(1);
    this.loadEmployees();
  }

  onSearchChange(value: string) {
    // 350ms Debounced Server-Side Search:
    // Prevents issuing an HTTP query on every individual keystroke.
    // Resets currentPage back to 1 to view initial results of the filtered set.
    if (this.searchTimeout) {
      clearTimeout(this.searchTimeout);
    }
    this.searchTimeout = setTimeout(() => {
      this.searchQuery.set(value);
      this.currentPage.set(1);
      this.loadEmployees();
    }, 350);
  }

  onDepartmentChange(value: string) {
    // Relational Department Roster Filtering:
    // Filters employees belonging to a specific department either directly or through user groups.
    this.selectedDepartmentId.set(value || null);
    this.currentPage.set(1);
    this.loadEmployees();
  }

  clearFilters() {
    this.searchQuery.set('');
    this.selectedDepartmentId.set(null);
    this.currentPage.set(1);
    this.loadEmployees();
  }

  confirmRemove(membershipId: string) {
    this.employeeToRemoveId.set(membershipId);
  }

  cancelRemove() {
    this.employeeToRemoveId.set(null);
  }

  executeRemove() {
    // Employee Membership Soft-Deletion & Invariant Enforcement:
    // Dispatches to RemoveEmployeeCommandHandler in Tenants module.
    // Enforces:
    // 1. Self-removal guard: Admins cannot delete their own active membership.
    // 2. Last-admin invariant: If this employee is the only remaining admin, removal is blocked.
    // 3. Soft-delete: Sets RemovedAt timestamp while preserving historical message citations and audit logs.
    const membershipId = this.employeeToRemoveId();
    if (!membershipId) return;

    this.isRemoving.set(true);
    
    this.tenantService.removeEmployee(membershipId).subscribe({
      next: () => {
        this.isRemoving.set(false);
        this.employeeToRemoveId.set(null);
        this.toastService.success(ApiMessages.EmployeeRemoved.detail);
        this.loadEmployees();
        this.loadStats();
      },
      error: (err: { error?: { message?: string } }) => {
        console.error('Failed to remove employee', err);
        this.isRemoving.set(false);
        this.toastService.error(err.error?.message || ApiMessages.EmployeeRemoveFailed.detail);
      }
    });
  }

  onSubmit() {
    if (this.inviteForm.invalid) return;

    this.isInviting.set(true);
    this.successMessage.set('');
    this.errorMessage.set('');

    const payload = this.inviteForm.value;

    this.invitationService.inviteEmployee(payload.email).subscribe({
      next: (res) => {
        this.isInviting.set(false);
        if (res.success) {
          this.successMessage.set(res.message);
          this.inviteForm.reset();
          this.loadStats();
        } else {
          this.errorMessage.set(res.message);
        }
      },
      error: (err: { error?: { message?: string } }) => {
        this.isInviting.set(false);
        this.errorMessage.set(err.error?.message || ApiMessages.InvitationSendFailed.detail);
      },
    });
  }

  exportEmployees() {
    const list = this.employees();
    if (!list || list.length === 0) {
      this.toastService.warning('Export Notice: No employee records currently available to export.');
      return;
    }

    const headers = ['Name', 'Email', 'Role', 'Department', 'Joined Date'];
    const rows = list.map(e => [
      `"${(e.displayName || '').replace(/"/g, '""')}"`,
      `"${(e.email || '').replace(/"/g, '""')}"`,
      `"${(e.role || '').replace(/"/g, '""')}"`,
      `"${(e.departments?.map(d => d.name).join('; ') || 'Unassigned').replace(/"/g, '""')}"`,
      `"${e.joinedAt ? new Date(e.joinedAt).toLocaleDateString() : ''}"`
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `normora_employees_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    this.toastService.success(`Successfully downloaded CSV report with ${list.length} employee records.`);
  }
}
