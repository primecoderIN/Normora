import { ChangeDetectionStrategy, Component, TemplateRef, computed, input, output, signal, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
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
  employeeCount: number;
  documentCount: number;
  createdAt?: string | Date;
  raw: Department;
};

/**
 * Presentational table component rendering department listings, real employee/document counts, and actions.
 */
@Component({
  selector: 'app-department-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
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

    <ng-template #employeesTpl let-row>
      <fast-tag tone="info" size="small">
        {{ row.employeeCount }} employee{{ row.employeeCount === 1 ? '' : 's' }}
      </fast-tag>
    </ng-template>

    <ng-template #documentsTpl let-row>
      <fast-tag tone="brand" size="small">
        {{ row.documentCount }} document{{ row.documentCount === 1 ? '' : 's' }}
      </fast-tag>
    </ng-template>

    <ng-template #createdTpl let-row>
      <span class="text-slate-500 dark:text-slate-400 text-xs">
        {{ row.createdAt ? (row.createdAt | date:'MMM dd, yyyy') : '—' }}
      </span>
    </ng-template>

    <ng-template #actionsTpl let-row>
      <fast-menu placement="bottom-end" aria-label="Department actions">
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

  readonly departments = input.required<Department[]>();
  readonly employeeCounts = input<ReadonlyMap<string, number>>(new Map());
  readonly documentCounts = input<ReadonlyMap<string, number>>(new Map());
  readonly edit = output<Department>();
  readonly delete = output<Department>();

  readonly nameTpl = viewChild<TemplateRef<{ $implicit: DepartmentRow; row: DepartmentRow }>>('nameTpl');
  readonly descTpl = viewChild<TemplateRef<{ $implicit: DepartmentRow; row: DepartmentRow }>>('descTpl');
  readonly employeesTpl = viewChild<TemplateRef<{ $implicit: DepartmentRow; row: DepartmentRow }>>('employeesTpl');
  readonly documentsTpl = viewChild<TemplateRef<{ $implicit: DepartmentRow; row: DepartmentRow }>>('documentsTpl');
  readonly createdTpl = viewChild<TemplateRef<{ $implicit: DepartmentRow; row: DepartmentRow }>>('createdTpl');
  readonly actionsTpl = viewChild<TemplateRef<{ $implicit: DepartmentRow; row: DepartmentRow }>>('actionsTpl');

  readonly sortState = signal<DataTableSort | null>(null);
  readonly trackById = (row: DepartmentRow): string => row.id;

  readonly sortedRows = computed<DepartmentRow[]>(() => {
    const empMap = this.employeeCounts();
    const docMap = this.documentCounts();

    const rows: DepartmentRow[] = this.departments().map(d => ({
      id: d.id,
      name: d.name,
      description: d.description,
      employeeCount: empMap.get(d.id) ?? 0,
      documentCount: docMap.get(d.id) ?? 0,
      createdAt: d.createdAt,
      raw: d,
    }));

    const sort = this.sortState();
    if (!sort) return rows;

    const factor = sort.direction === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => {
      if (sort.key === 'employeeCount') return (a.employeeCount - b.employeeCount) * factor;
      if (sort.key === 'documentCount') return (a.documentCount - b.documentCount) * factor;
      return a.name.localeCompare(b.name) * factor;
    });
  });

  readonly columns = computed<readonly DataTableColumn<DepartmentRow>[]>(() => [
    { key: 'name', header: 'Department', sortable: true, cellTemplate: this.nameTpl() },
    { key: 'description', header: 'Description', cellTemplate: this.descTpl() },
    { key: 'employeeCount', header: 'Employees', sortable: true, cellTemplate: this.employeesTpl() },
    { key: 'documentCount', header: 'Documents', sortable: true, cellTemplate: this.documentsTpl() },
    { key: 'createdAt', header: 'Created', cellTemplate: this.createdTpl() },
    { key: 'actions', header: 'Actions', align: 'end', width: '72px', cellTemplate: this.actionsTpl() },
  ]);
}
