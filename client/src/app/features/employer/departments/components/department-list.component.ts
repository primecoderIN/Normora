import { Component, TemplateRef, computed, input, output, signal, viewChild } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import {
  DataTableColumn,
  DataTableSort,
  FastAvatarComponent,
  FastButtonComponent,
  FastDataTableComponent,
  FastMenuComponent,
  FastMenuItemComponent,
  FastMenuSeparatorComponent,
  FastTagComponent,
} from '@primecoderin/fast-ui-angular';
import { EllipsisVertical } from 'lucide';
import { Department } from '@core/services/department.service';

type DepartmentRow = {
  id: string;
  name: string;
  description?: string;
  createdAt: string | Date;
  raw: Department;
};

/**
 * Presentational table component rendering department listings, actions menu, and member counts.
 */
@Component({
  selector: 'app-department-list',
  standalone: true,
  imports: [
    CommonModule,
    DatePipe,
    FastAvatarComponent,
    FastButtonComponent,
    FastDataTableComponent,
    FastMenuComponent,
    FastMenuItemComponent,
    FastMenuSeparatorComponent,
    FastTagComponent,
  ],
  template: `
    <fast-data-table
      [rows]="sortedRows()"
      [columns]="columns()"
      [rowKey]="trackById"
      [(sort)]="sortState"
      [dense]="true"
      emptyText="No departments found."
      aria-label="Departments"
      className="border-0! rounded-none!"
    />

    <ng-template #nameTpl let-row>
      <div class="flex items-center gap-2.5">
        <fast-avatar [name]="row.name" size="small" tone="solid" shape="rounded" />
        <span class="font-semibold text-slate-900 dark:text-white">{{ row.name }}</span>
      </div>
    </ng-template>

    <ng-template #descTpl let-row>
      <span class="truncate block max-w-55 text-slate-500 dark:text-slate-400">{{ row.description || '—' }}</span>
    </ng-template>

    <ng-template #employeesTpl>
      <fast-tag tone="info" size="small">0 employees</fast-tag>
    </ng-template>

    <ng-template #documentsTpl>
      <fast-tag tone="brand" size="small">0 documents</fast-tag>
    </ng-template>

    <ng-template #createdTpl let-row>
      <span class="text-slate-500 dark:text-slate-400 text-xs">{{ row.createdAt | date:'MMM dd, yyyy' }}</span>
    </ng-template>

    <ng-template #actionsTpl let-row>
      <fast-menu placement="bottom-end" ariaLabel="Department actions">
        <fast-button
          slot="trigger"
          variant="icon"
          size="small"
          [icon]="ellipsisIcon"
          aria-label="Department actions"
        />
        <fast-menu-item icon="edit" (selected)="edit.emit(row.raw)">Edit</fast-menu-item>
        <fast-menu-separator />
        <fast-menu-item icon="delete" tone="danger" (selected)="delete.emit(row.raw)">Delete</fast-menu-item>
      </fast-menu>
    </ng-template>
  `
})
export class DepartmentListComponent {
  protected readonly ellipsisIcon = EllipsisVertical;

  departments = input.required<Department[]>();
  edit = output<Department>();
  delete = output<Department>();

  nameTpl = viewChild<TemplateRef<{ $implicit: DepartmentRow; row: DepartmentRow }>>('nameTpl');
  descTpl = viewChild<TemplateRef<{ $implicit: DepartmentRow; row: DepartmentRow }>>('descTpl');
  employeesTpl = viewChild<TemplateRef<{ $implicit: DepartmentRow; row: DepartmentRow }>>('employeesTpl');
  documentsTpl = viewChild<TemplateRef<{ $implicit: DepartmentRow; row: DepartmentRow }>>('documentsTpl');
  createdTpl = viewChild<TemplateRef<{ $implicit: DepartmentRow; row: DepartmentRow }>>('createdTpl');
  actionsTpl = viewChild<TemplateRef<{ $implicit: DepartmentRow; row: DepartmentRow }>>('actionsTpl');

  sortState = signal<DataTableSort | null>(null);

  readonly trackById = (row: DepartmentRow): string => row.id;

  readonly sortedRows = computed<DepartmentRow[]>(() => {
    const rows: DepartmentRow[] = this.departments().map(d => ({
      id: d.id,
      name: d.name,
      description: d.description,
      createdAt: d.createdAt,
      raw: d,
    }));

    const sort = this.sortState();
    if (!sort) return rows;

    const factor = sort.direction === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => {
      if (sort.key === 'createdAt') {
        return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * factor;
      }
      return a.name.localeCompare(b.name) * factor;
    });
  });

  readonly columns = computed<readonly DataTableColumn<DepartmentRow>[]>(() => [
    { key: 'name', header: 'Department', sortable: true, cellTemplate: this.nameTpl() },
    { key: 'description', header: 'Description', cellTemplate: this.descTpl() },
    { key: 'employees', header: 'Employees', cellTemplate: this.employeesTpl() },
    { key: 'documents', header: 'Documents', cellTemplate: this.documentsTpl() },
    { key: 'createdAt', header: 'Created', sortable: true, cellTemplate: this.createdTpl() },
    { key: 'actions', header: 'Actions', align: 'end', width: '72px', cellTemplate: this.actionsTpl() },
  ]);
}
