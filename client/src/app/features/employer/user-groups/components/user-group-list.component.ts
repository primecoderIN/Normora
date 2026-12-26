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
import { EllipsisVertical, SlidersHorizontal } from 'lucide';
import { UserGroup } from '@core/services/user-group.service';

type UserGroupRow = {
  id: string;
  name: string;
  description?: string;
  memberCount: number;
  departmentCount: number;
  createdAt: string | Date;
  raw: UserGroup;
};

/**
 * Presentational table component rendering user groups, assigned department counts, and action menus.
 */
@Component({
  selector: 'app-user-group-list',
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
      emptyText="No user groups found."
      aria-label="User groups"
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

    <ng-template #membersTpl let-row>
      <fast-tag tone="info" size="small">
        {{ row.memberCount }} member{{ row.memberCount === 1 ? '' : 's' }}
      </fast-tag>
    </ng-template>

    <ng-template #deptsTpl let-row>
      @if (row.departmentCount > 0) {
        <fast-tag tone="brand" size="small">
          {{ row.departmentCount }} dept{{ row.departmentCount === 1 ? '' : 's' }}
        </fast-tag>
      } @else {
        <span class="text-slate-400 text-xs">—</span>
      }
    </ng-template>

    <ng-template #createdTpl let-row>
      <span class="text-slate-500 dark:text-slate-400 text-xs">{{ row.createdAt | date:'MMM dd, yyyy' }}</span>
    </ng-template>

    <ng-template #actionsTpl let-row>
      <fast-menu placement="bottom-end" aria-label="User group actions">
        <fast-button
          slot="trigger"
          variant="icon"
          size="small"
          [icon]="ellipsisIcon"
          aria-label="User group actions"
        />
        <fast-menu-item [icon]="slidersIcon" (selected)="manage.emit(row.raw)">Manage members</fast-menu-item>
        <fast-menu-item icon="edit" (selected)="edit.emit(row.raw)">Edit</fast-menu-item>
        <fast-menu-separator />
        <fast-menu-item icon="delete" tone="danger" (selected)="delete.emit(row.raw)">Delete</fast-menu-item>
      </fast-menu>
    </ng-template>
  `
})
export class UserGroupListComponent {
  protected readonly ellipsisIcon = EllipsisVertical;
  protected readonly slidersIcon = SlidersHorizontal;

  readonly groups = input.required<UserGroup[]>();
  readonly manage = output<UserGroup>();
  readonly edit = output<UserGroup>();
  readonly delete = output<UserGroup>();

  readonly nameTpl = viewChild<TemplateRef<{ $implicit: UserGroupRow; row: UserGroupRow }>>('nameTpl');
  readonly descTpl = viewChild<TemplateRef<{ $implicit: UserGroupRow; row: UserGroupRow }>>('descTpl');
  readonly membersTpl = viewChild<TemplateRef<{ $implicit: UserGroupRow; row: UserGroupRow }>>('membersTpl');
  readonly deptsTpl = viewChild<TemplateRef<{ $implicit: UserGroupRow; row: UserGroupRow }>>('deptsTpl');
  readonly createdTpl = viewChild<TemplateRef<{ $implicit: UserGroupRow; row: UserGroupRow }>>('createdTpl');
  readonly actionsTpl = viewChild<TemplateRef<{ $implicit: UserGroupRow; row: UserGroupRow }>>('actionsTpl');

  readonly sortState = signal<DataTableSort | null>(null);
  readonly trackById = (row: UserGroupRow): string => row.id;

  readonly sortedRows = computed<UserGroupRow[]>(() => {
    const rows: UserGroupRow[] = this.groups().map(g => ({
      id: g.id,
      name: g.name,
      description: g.description,
      memberCount: g.memberCount,
      departmentCount: g.departmentCount,
      createdAt: g.createdAt,
      raw: g,
    }));

    const sort = this.sortState();
    if (!sort) return rows;

    const factor = sort.direction === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => {
      if (sort.key === 'memberCount') return (a.memberCount - b.memberCount) * factor;
      if (sort.key === 'createdAt') return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * factor;
      return a.name.localeCompare(b.name) * factor;
    });
  });

  readonly columns = computed<readonly DataTableColumn<UserGroupRow>[]>(() => [
    { key: 'name', header: 'Group', sortable: true, cellTemplate: this.nameTpl() },
    { key: 'description', header: 'Description', cellTemplate: this.descTpl() },
    { key: 'memberCount', header: 'Members', sortable: true, cellTemplate: this.membersTpl() },
    { key: 'departmentCount', header: 'Departments', cellTemplate: this.deptsTpl() },
    { key: 'createdAt', header: 'Created', sortable: true, cellTemplate: this.createdTpl() },
    { key: 'actions', header: 'Actions', align: 'end', width: '72px', cellTemplate: this.actionsTpl() },
  ]);
}
