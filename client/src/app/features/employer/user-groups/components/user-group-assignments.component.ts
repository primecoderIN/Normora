import { ChangeDetectionStrategy, Component, computed, effect, input, output, signal } from '@angular/core';
import {
  FastButtonComponent,
  FastDialogComponent,
  FastIconComponent,
  FastSkeletonItemComponent,
  FastTagComponent,
  FastTransferListComponent,
  TransferListItem,
} from '@primecoderin/fast-ui-angular';
import { SlidersHorizontal } from 'lucide';
import { FormErrorComponent } from '@shared/components/form-error/form-error.component';
import { UserGroup, UserGroupDetail } from '@core/services/user-group.service';
import { Department } from '@core/services/department.service';
import { TenantEmployeeDto } from '@core/services/tenant.service';

/**
 * Modal dialog component for assigning members and departments to a user group.
 * Prevents saving empty payloads if loading group details fails.
 */
@Component({
  selector: 'app-user-group-assignments',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FastButtonComponent,
    FastDialogComponent,
    FastIconComponent,
    FastSkeletonItemComponent,
    FastTagComponent,
    FastTransferListComponent,
    FormErrorComponent,
  ],
  template: `
    <fast-dialog
      [open]="true"
      (openChange)="!$event && onCancel()"
      [modalType]="isSaving() ? 'alert' : 'modal'"
      [title]="'Manage assignments — ' + (userGroup().name || '')"
      description="Move employees and departments between available and assigned lists."
      [icon]="slidersIcon"
      size="wide"
    >
      <div>
        @if (isLoadingDetail()) {
          <div class="grid grid-cols-1 gap-5 py-2">
            <div class="space-y-2.5">
              <fast-skeleton-item width="8rem" height="1rem" />
              <fast-skeleton-item width="100%" height="9rem" />
            </div>
            <div class="space-y-2.5">
              <fast-skeleton-item width="8rem" height="1rem" />
              <fast-skeleton-item width="100%" height="8rem" />
            </div>
          </div>
        } @else if (detail()) {
          <div class="space-y-5">
            <div class="space-y-2">
              <div class="flex items-center justify-between gap-2">
                <h4 class="text-sm font-bold text-slate-900 dark:text-white m-0 flex items-center gap-2">
                  <fast-icon icon="users" className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                  Group Members
                </h4>
                <fast-tag tone="brand" size="small">{{ selectedUserIds().length }} assigned</fast-tag>
              </div>
              <fast-transfer-list
                [items]="employeeTransferItems()"
                [value]="selectedUserIds()"
                (valueChange)="selectedUserIds.set($event)"
                [searchable]="true"
                [listHeight]="180"
                [labels]="{ available: 'Available employees', chosen: 'Group members' }"
                aria-label="Assign employees to user group"
              />
            </div>

            <div class="space-y-2">
              <div class="flex items-center justify-between gap-2">
                <h4 class="text-sm font-bold text-slate-900 dark:text-white m-0 flex items-center gap-2">
                  <fast-icon icon="groups" className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                  Department Access
                </h4>
                <fast-tag tone="brand" size="small">{{ selectedDeptIds().length }} granted</fast-tag>
              </div>
              <fast-transfer-list
                [items]="departmentTransferItems()"
                [value]="selectedDeptIds()"
                (valueChange)="selectedDeptIds.set($event)"
                [searchable]="true"
                [listHeight]="160"
                [labels]="{ available: 'Available departments', chosen: 'Accessible departments' }"
                aria-label="Assign departments to user group"
              />
            </div>
          </div>
        }

        <app-form-error [error]="error()" />
      </div>

      <div slot="actions" class="flex items-center justify-end gap-2 w-full">
        <fast-button variant="outline" size="small" [disabled]="isSaving()" (clicked)="onCancel()">Cancel</fast-button>
        <fast-button
          variant="primary"
          size="small"
          (clicked)="onSave()"
          [disabled]="isSaving() || isLoadingDetail() || !detail()"
          [isLoading]="isSaving()"
        >
          Save assignments
        </fast-button>
      </div>
    </fast-dialog>
  `
})
export class UserGroupAssignmentsComponent {
  protected readonly slidersIcon = SlidersHorizontal;

  readonly userGroup = input.required<UserGroup>();
  readonly detail = input<UserGroupDetail | null>(null);
  readonly allDepartments = input.required<Department[]>();
  readonly allEmployees = input<TenantEmployeeDto[]>([]);

  readonly isLoadingDetail = input<boolean>(true);
  readonly isSaving = input<boolean>(false);
  readonly error = input<string | null | undefined>('');

  readonly save = output<{ memberUserIds: string[]; departmentIds: string[] }>();
  readonly cancel = output<void>();

  readonly selectedDeptIds = signal<string[]>([]);
  readonly selectedUserIds = signal<string[]>([]);

  readonly employeeTransferItems = computed<readonly TransferListItem[]>(() =>
    this.allEmployees().map(emp => ({
      id: emp.userId,
      label: emp.displayName ? `${emp.displayName} (${emp.email})` : emp.email,
    }))
  );

  readonly departmentTransferItems = computed<readonly TransferListItem[]>(() =>
    this.allDepartments().map(dept => ({
      id: dept.id,
      label: dept.name,
    }))
  );

  constructor() {
    effect(() => {
      const d = this.detail();
      if (d) {
        this.selectedDeptIds.set([...(d.departmentIds ?? [])]);
        this.selectedUserIds.set([...(d.memberUserIds ?? [])]);
      } else {
        this.selectedDeptIds.set([]);
        this.selectedUserIds.set([]);
      }
    });
  }

  onSave(): void {
    if (!this.detail() || this.isSaving() || this.isLoadingDetail()) return;
    this.save.emit({
      memberUserIds: this.selectedUserIds(),
      departmentIds: this.selectedDeptIds()
    });
  }

  onCancel(): void {
    if (!this.isSaving()) {
      this.cancel.emit();
    }
  }
}
