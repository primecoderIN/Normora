import { Component, computed, input, output, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FastButtonComponent,
  FastCheckboxBoxComponent,
  FastDialogComponent,
  FastIconComponent,
  FastSearchInputComponent,
  FastSkeletonItemComponent,
  FastTagComponent,
} from '@primecoderin/fast-ui-angular';
import { SlidersHorizontal } from 'lucide';
import { FormErrorComponent } from '@shared/components/form-error/form-error.component';
import { UserGroup, UserGroupDetail } from '@core/services/user-group.service';
import { Department } from '@core/services/department.service';
import { TenantEmployeeDto } from '@core/services/tenant.service';

/**
 * Modal dialog component for assigning members and departments to a user group.
 */
@Component({
  selector: 'app-user-group-assignments',
  standalone: true,
  imports: [
    CommonModule,
    FastButtonComponent,
    FastCheckboxBoxComponent,
    FastDialogComponent,
    FastIconComponent,
    FastSearchInputComponent,
    FastSkeletonItemComponent,
    FastTagComponent,
    FormErrorComponent,
  ],
  template: `
    <fast-dialog
      [open]="true"
      (openChange)="!$event && onCancel()"
      [title]="'Manage assignments — ' + (userGroup()?.name || '')"
      description="Select employees belonging to this group and the departments they can search."
      [icon]="slidersIcon"
      size="wide"
    >
      <div>
        @if (isLoadingDetail()) {
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6 py-2">
            <div class="space-y-2.5">
              <fast-skeleton-item width="8rem" height="1rem" />
              <fast-skeleton-item width="100%" height="3.25rem" />
              <fast-skeleton-item width="100%" height="3.25rem" />
              <fast-skeleton-item width="100%" height="3.25rem" />
            </div>
            <div class="space-y-2.5">
              <fast-skeleton-item width="8rem" height="1rem" />
              <fast-skeleton-item width="100%" height="3rem" />
              <fast-skeleton-item width="100%" height="3rem" />
              <fast-skeleton-item width="100%" height="3rem" />
            </div>
          </div>
        } @else {
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <!-- Members Section -->
            <div class="bg-slate-50 dark:bg-slate-950 rounded-xl p-4 border border-slate-200 dark:border-slate-800 flex flex-col gap-3">
              <div class="flex items-center justify-between gap-2">
                <div>
                  <h4 class="text-sm font-bold text-slate-900 dark:text-white m-0 flex items-center gap-2">
                    <fast-icon icon="users" className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                    Members
                  </h4>
                  <p class="text-xs text-slate-500 dark:text-slate-400 m-0 mt-0.5">Select employees to add to this group.</p>
                </div>
                <fast-tag tone="brand" size="small">{{ selectedUserIds().length }} selected</fast-tag>
              </div>

              <fast-search-input
                [value]="memberQuery()"
                (valueChange)="memberQuery.set($event)"
                placeholder="Filter employees..."
                size="small"
                aria-label="Filter employees"
              />

              <div class="grid grid-cols-1 gap-2 max-h-60 overflow-y-auto custom-scrollbar pr-1">
                @for (emp of filteredEmployees(); track emp.userId) {
                  <div
                    class="flex items-center gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg cursor-pointer hover:bg-primary-50/50 dark:hover:bg-slate-800 hover:border-primary-200 dark:hover:border-slate-700 transition-colors"
                    (click)="toggleUser(emp.userId)"
                  >
                    <fast-checkbox-box
                      [checked]="selectedUserIds().includes(emp.userId)"
                      [stopClickPropagation]="true"
                      (checkedChange)="toggleUser(emp.userId)"
                    />
                    <div class="flex items-center gap-3 min-w-0">
                      <div class="flex-none w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-950/70 text-primary-700 dark:text-primary-300 border border-primary-200 dark:border-primary-800/50 flex items-center justify-center font-bold text-xs">
                        {{ emp.displayName ? emp.displayName.charAt(0).toUpperCase() : (emp.email ? emp.email.charAt(0).toUpperCase() : '?') }}
                      </div>
                      <div class="truncate">
                        <p class="font-semibold text-slate-900 dark:text-white text-sm m-0 truncate">{{ emp.displayName || '—' }}</p>
                        <p class="text-slate-500 dark:text-slate-400 text-xs m-0 mt-0.5 truncate">{{ emp.email }}</p>
                      </div>
                    </div>
                  </div>
                }
                @if (filteredEmployees().length === 0) {
                  <p class="text-sm text-slate-500 dark:text-slate-400 italic py-4 text-center m-0">No matching employees.</p>
                }
              </div>
            </div>

            <!-- Departments Section -->
            <div class="bg-slate-50 dark:bg-slate-950 rounded-xl p-4 border border-slate-200 dark:border-slate-800 flex flex-col gap-3">
              <div class="flex items-center justify-between gap-2">
                <div>
                  <h4 class="text-sm font-bold text-slate-900 dark:text-white m-0 flex items-center gap-2">
                    <fast-icon icon="groups" className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                    Departments
                  </h4>
                  <p class="text-xs text-slate-500 dark:text-slate-400 m-0 mt-0.5">Grant access to documents in these departments.</p>
                </div>
                <fast-tag tone="brand" size="small">{{ selectedDeptIds().length }} selected</fast-tag>
              </div>

              <fast-search-input
                [value]="deptQuery()"
                (valueChange)="deptQuery.set($event)"
                placeholder="Filter departments..."
                size="small"
                aria-label="Filter departments"
              />

              <div class="grid grid-cols-1 gap-2 max-h-60 overflow-y-auto custom-scrollbar pr-1">
                @for (dept of filteredDepartments(); track dept.id) {
                  <div
                    class="flex items-center gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg cursor-pointer hover:bg-primary-50/50 dark:hover:bg-slate-800 hover:border-primary-200 dark:hover:border-slate-700 transition-colors"
                    (click)="toggleDept(dept.id)"
                  >
                    <fast-checkbox-box
                      [checked]="selectedDeptIds().includes(dept.id)"
                      [stopClickPropagation]="true"
                      (checkedChange)="toggleDept(dept.id)"
                    />
                    <span class="text-sm font-medium text-slate-900 dark:text-white truncate">{{ dept.name }}</span>
                  </div>
                }
                @if (filteredDepartments().length === 0) {
                  <p class="text-sm text-slate-500 dark:text-slate-400 italic py-4 text-center m-0">No matching departments.</p>
                }
              </div>
            </div>
          </div>
        }

        <app-form-error [error]="error()"></app-form-error>
      </div>

      <div slot="actions" class="flex items-center justify-end gap-2 w-full">
        <fast-button variant="outline" size="medium" [disabled]="isSaving()" (clicked)="onCancel()">Cancel</fast-button>
        <fast-button
          variant="primary"
          size="medium"
          (clicked)="onSave()"
          [disabled]="isSaving() || isLoadingDetail()"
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

  userGroup = input.required<UserGroup>();
  detail = input<UserGroupDetail | null>(null);
  allDepartments = input.required<Department[]>();
  allEmployees = input<TenantEmployeeDto[]>([]);

  isLoadingDetail = input<boolean>(true);
  isSaving = input<boolean>(false);
  error = input<string | null | undefined>('');

  save = output<{ memberUserIds: string[]; departmentIds: string[] }>();
  cancel = output<void>();

  selectedDeptIds = signal<string[]>([]);
  selectedUserIds = signal<string[]>([]);
  memberQuery = signal('');
  deptQuery = signal('');

  readonly filteredEmployees = computed(() => {
    const q = this.memberQuery().trim().toLowerCase();
    const list = this.allEmployees();
    if (!q) return list;
    return list.filter(
      emp =>
        (emp.displayName || '').toLowerCase().includes(q) ||
        (emp.email || '').toLowerCase().includes(q)
    );
  });

  readonly filteredDepartments = computed(() => {
    const q = this.deptQuery().trim().toLowerCase();
    const list = this.allDepartments();
    if (!q) return list;
    return list.filter(dept => dept.name.toLowerCase().includes(q));
  });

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
    }, { allowSignalWrites: true });
  }

  toggleDept(id: string) {
    const current = this.selectedDeptIds();
    if (current.includes(id)) {
      this.selectedDeptIds.set(current.filter(x => x !== id));
    } else {
      this.selectedDeptIds.set([...current, id]);
    }
  }

  toggleUser(id: string) {
    const current = this.selectedUserIds();
    if (current.includes(id)) {
      this.selectedUserIds.set(current.filter(x => x !== id));
    } else {
      this.selectedUserIds.set([...current, id]);
    }
  }

  onSave() {
    this.save.emit({
      memberUserIds: this.selectedUserIds(),
      departmentIds: this.selectedDeptIds()
    });
  }

  onCancel() {
    this.cancel.emit();
  }
}

