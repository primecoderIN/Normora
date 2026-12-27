import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, TemplateRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  DataTableColumn,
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
  FastToastService,
  SelectOption,
} from '@primecoderin/fast-ui-angular';
import { FastFormTextFieldComponent } from '@primecoderin/fast-ui-angular/forms';
import { FastHighlightDirective } from '@primecoderin/fast-ui-angular/directives';
import { Clock, EllipsisVertical, Send, Shield, UserMinus, Users } from 'lucide';
import { ApiMessages } from '@core/constants/api-messages';
import { DepartmentService, Department } from '@core/services/department.service';
import { InvitationService } from '@core/services/invitation.service';
import { RealtimeStateService } from '@core/services/realtime-state.service';
import { TenantService, TenantEmployeeDto } from '@core/services/tenant.service';
import { downloadBlob } from '@core/utils/download.utils';
import { escapeCsvCell } from '@core/utils/format.utils';
import { StatCardComponent } from '@shared/components/stat-card/stat-card.component';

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
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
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
    FastHighlightDirective,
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
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder);
  private readonly invitationService = inject(InvitationService);
  private readonly tenantService = inject(TenantService);
  private readonly departmentService = inject(DepartmentService);
  private readonly toastService = inject(FastToastService);
  private readonly realtimeStateService = inject(RealtimeStateService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly ellipsisIcon = EllipsisVertical;
  protected readonly sendIcon = Send;
  protected readonly userMinusIcon = UserMinus;
  protected readonly usersIcon = Users;
  protected readonly clockIcon = Clock;
  protected readonly shieldIcon = Shield;

  readonly formatInviteEmailError = (): string => 'Please enter a valid work email address.';

  readonly inviteForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
  });

  readonly isInviting = signal(false);
  readonly isLoadingEmployees = signal(true);
  readonly loadError = signal<string | null>(null);

  readonly employees = signal<TenantEmployeeDto[]>([]);
  readonly departments = signal<Department[]>([]);
  readonly departmentOptions = computed<SelectOption[]>(() => [
    { value: '', label: 'All departments' },
    ...this.departments().map(d => ({ value: d.id, label: d.name })),
  ]);

  readonly pendingInvites = signal<number>(0);
  readonly adminSeats = signal<number>(0);
  readonly totalEmployees = signal<number>(0);

  readonly successMessage = signal('');
  readonly errorMessage = signal('');

  readonly currentPage = signal(1);
  readonly pageSize = signal(10);
  readonly totalRecords = signal(0);
  readonly totalPages = signal(0);
  readonly searchQuery = signal('');
  readonly selectedDepartmentId = signal<string | null>(null);

  readonly employeeToRemoveId = signal<string | null>(null);
  readonly isRemoving = signal(false);

  private searchTimeout: ReturnType<typeof setTimeout> | null = null;

  readonly skeletonRows = [1, 2, 3, 4, 5];

  readonly userTpl = viewChild<TemplateRef<{ $implicit: EmployeeRow; row: EmployeeRow }>>('userTpl');
  readonly roleTpl = viewChild<TemplateRef<{ $implicit: EmployeeRow; row: EmployeeRow }>>('roleTpl');
  readonly deptsTpl = viewChild<TemplateRef<{ $implicit: EmployeeRow; row: EmployeeRow }>>('deptsTpl');
  readonly joinedTpl = viewChild<TemplateRef<{ $implicit: EmployeeRow; row: EmployeeRow }>>('joinedTpl');
  readonly actionsTpl = viewChild<TemplateRef<{ $implicit: EmployeeRow; row: EmployeeRow }>>('actionsTpl');

  readonly trackByMembershipId = (row: EmployeeRow): string => row.membershipId;

  readonly hasActiveFilters = computed(
    () => Boolean(this.searchQuery().trim() || this.selectedDepartmentId())
  );

  readonly employeeRows = computed<EmployeeRow[]>(() =>
    this.employees().map(e => ({
      membershipId: e.membershipId,
      userId: e.userId,
      displayName: e.displayName || '',
      email: e.email || '',
      role: e.role || 'Employee',
      departments: e.departments || [],
      joinedAt: e.joinedAt || '',
    }))
  );

  readonly employeeColumns = computed<readonly DataTableColumn<EmployeeRow>[]>(() => [
    { key: 'displayName', header: 'User', cellTemplate: this.userTpl() },
    { key: 'role', header: 'Role', cellTemplate: this.roleTpl() },
    { key: 'departments', header: 'Departments', cellTemplate: this.deptsTpl() },
    { key: 'joinedAt', header: 'Joined', cellTemplate: this.joinedTpl() },
    { key: 'actions', header: 'Actions', align: 'end', width: '72px', pinned: 'end', cellTemplate: this.actionsTpl() },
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

  constructor() {
    effect(() => {
      const version = this.realtimeStateService.dataVersion();
      if (version > 1) {
        this.loadEmployees();
        this.loadStats();
      }
    });

    this.destroyRef.onDestroy(() => {
      if (this.searchTimeout) {
        clearTimeout(this.searchTimeout);
        this.searchTimeout = null;
      }
    });
  }

  ngOnInit(): void {
    this.loadDepartments();
    this.loadEmployees();
    this.loadStats();
  }

  openAssignmentsSettings(memberName?: string): void {
    void this.router.navigate(['../settings/user-groups'], { relativeTo: this.route });
    this.toastService.info(
      `${ApiMessages.ManageAssignmentsInfo.summary}: ${ApiMessages.ManageAssignmentsInfo.detail(memberName || 'workspace members')}`
    );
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

  loadEmployees(): void {
    this.isLoadingEmployees.set(true);
    this.loadError.set(null);

    this.tenantService
      .getEmployees(
        this.currentPage(),
        this.pageSize(),
        this.searchQuery(),
        this.selectedDepartmentId() ?? undefined
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          if (res.success && res.data) {
            const items = res.data.items || [];
            // Guard against stranded empty page after deleting the last record on page N > 1
            if (items.length === 0 && this.currentPage() > 1 && res.data.totalCount > 0) {
              this.currentPage.update(p => Math.max(1, p - 1));
              this.loadEmployees();
              return;
            }
            this.employees.set(items);
            this.totalRecords.set(res.data.totalCount || 0);
            this.totalPages.set(res.data.totalPages || 0);

            if (!this.hasActiveFilters()) {
              this.totalEmployees.set(res.data.totalCount || 0);
            }
          }
          this.isLoadingEmployees.set(false);
        },
        error: () => {
          this.loadError.set(ApiMessages.EmployeesLoadFailed);
          this.isLoadingEmployees.set(false);
        }
      });
  }

  loadStats(): void {
    this.tenantService
      .getEmployeeStats()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          if (res.success && res.data) {
            this.pendingInvites.set(res.data.pendingInvites);
            this.adminSeats.set(res.data.adminSeats);
          }
        },
        error: () => void 0
      });
  }

  onPageChange(page: number): void {
    this.currentPage.set(page);
    this.loadEmployees();
  }

  onPageSizeChange(size: number): void {
    this.pageSize.set(size);
    this.currentPage.set(1);
    this.loadEmployees();
  }

  onSearchChange(value: string): void {
    if (this.searchTimeout) {
      clearTimeout(this.searchTimeout);
    }
    this.searchTimeout = setTimeout(() => {
      this.searchTimeout = null;
      this.searchQuery.set(value);
      this.currentPage.set(1);
      this.loadEmployees();
    }, 350);
  }

  onDepartmentChange(value: string): void {
    this.selectedDepartmentId.set(value || null);
    this.currentPage.set(1);
    this.loadEmployees();
  }

  clearFilters(): void {
    if (this.searchTimeout) {
      clearTimeout(this.searchTimeout);
      this.searchTimeout = null;
    }
    this.searchQuery.set('');
    this.selectedDepartmentId.set(null);
    this.currentPage.set(1);
    this.loadEmployees();
  }

  confirmRemove(membershipId: string): void {
    this.employeeToRemoveId.set(membershipId);
  }

  cancelRemove(): void {
    if (!this.isRemoving()) {
      this.employeeToRemoveId.set(null);
    }
  }

  executeRemove(): void {
    const membershipId = this.employeeToRemoveId();
    if (!membershipId || this.isRemoving()) return;

    this.isRemoving.set(true);

    this.tenantService
      .removeEmployee(membershipId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isRemoving.set(false);
          this.employeeToRemoveId.set(null);
          if (this.hasActiveFilters()) {
            this.totalEmployees.update(v => Math.max(0, v - 1));
          }
          if (this.employees().length <= 1 && this.currentPage() > 1) {
            this.currentPage.update(p => p - 1);
          }
          this.toastService.success(ApiMessages.EmployeeRemoved.detail);
          this.loadEmployees();
          this.loadStats();
        },
        error: (err: { error?: { message?: string } }) => {
          this.isRemoving.set(false);
          this.toastService.error(err.error?.message || ApiMessages.EmployeeRemoveFailed.detail);
        }
      });
  }

  onSubmit(): void {
    if (this.inviteForm.invalid || this.isInviting()) return;

    this.isInviting.set(true);
    this.successMessage.set('');
    this.errorMessage.set('');

    const email = String(this.inviteForm.value.email || '').trim();

    this.invitationService
      .inviteEmployee(email)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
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

  exportEmployees(): void {
    const list = this.employees();
    if (!list || list.length === 0) {
      this.toastService.warning(`${ApiMessages.CsvExportEmpty.summary}: ${ApiMessages.CsvExportEmpty.detail}`);
      return;
    }

    const headers = ['Name', 'Email', 'Role', 'Department', 'Joined Date'];
    const rows = list.map(e => [
      escapeCsvCell(e.displayName),
      escapeCsvCell(e.email),
      escapeCsvCell(e.role),
      escapeCsvCell(e.departments?.map(d => d.name).join('; ') || 'Unassigned'),
      escapeCsvCell(e.joinedAt ? new Date(e.joinedAt).toISOString().slice(0, 10) : ''),
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    downloadBlob(blob, `normora_employees_${new Date().toISOString().slice(0, 10)}.csv`);

    this.toastService.success(
      `${ApiMessages.CsvExportSuccess.summary}: ${ApiMessages.CsvExportSuccess.detail(list.length)}`
    );
  }
}
