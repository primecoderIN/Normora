import { ChangeDetectionStrategy, Component, TemplateRef, computed, inject, input, output, signal, viewChild } from '@angular/core';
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
import { FastHighlightDirective } from '@primecoderin/fast-ui-angular/directives';
import { EllipsisVertical, SlidersHorizontal } from 'lucide';
import { UserGroup } from '@core/services/user-group.service';
import { sanitizeCsvValue } from '@core/utils/format.utils';

type UserGroupRow = {
  id: string;
  name: string;
  description: string;
  memberCount: number;
  departmentCount: number;
  createdAt: string;
  raw: UserGroup;
};

/**
 * Presentational table component rendering user groups, assigned department counts,
 * multi-column sorting, search match highlighting, CSV export, and pinned actions.
 */
@Component({
  selector: 'app-user-group-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [DatePipe],
  imports: [
    DatePipe,
    FastAvatarComponent,
    FastButtonComponent,
    FastDataTableComponent,
    FastHighlightDirective,
    FastMenuComponent,
    FastMenuItemComponent,
    FastMenuSeparatorComponent,
    FastTagComponent,
  ],
  template: `
    <fast-data-table
      [rows]="rows()"
      [columns]="columns()"
      [rowKey]="trackById"
      [multiSort]="true"
      [(sorts)]="sortsState"
      [exportable]="true"
      exportFilename="normora-user-groups.csv"
      [dense]="true"
      emptyText="No user groups found."
      aria-label="User groups"
      className="border-0! rounded-none!"
    />

    <ng-template #nameTpl let-row>
      <div class="flex items-center gap-2.5">
        <fast-avatar [name]="row.name" size="small" tone="solid" shape="rounded" />
        <span
          class="font-semibold text-slate-900 dark:text-white"
          [fastHighlight]="searchQuery()"
          [fastHighlightText]="row.name"
        ></span>
      </div>
    </ng-template>

    <ng-template #descTpl let-row>
      <span
        class="truncate block max-w-55 text-slate-500 dark:text-slate-400"
        [fastHighlight]="searchQuery()"
        [fastHighlightText]="row.description || '—'"
      ></span>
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
  private readonly datePipe = inject(DatePipe);
  protected readonly ellipsisIcon = EllipsisVertical;
  protected readonly slidersIcon = SlidersHorizontal;

  readonly groups = input.required<UserGroup[]>();
  readonly searchQuery = input<string>('');
  readonly manage = output<UserGroup>();
  readonly edit = output<UserGroup>();
  readonly delete = output<UserGroup>();

  readonly nameTpl = viewChild<TemplateRef<{ $implicit: UserGroupRow; row: UserGroupRow }>>('nameTpl');
  readonly descTpl = viewChild<TemplateRef<{ $implicit: UserGroupRow; row: UserGroupRow }>>('descTpl');
  readonly membersTpl = viewChild<TemplateRef<{ $implicit: UserGroupRow; row: UserGroupRow }>>('membersTpl');
  readonly deptsTpl = viewChild<TemplateRef<{ $implicit: UserGroupRow; row: UserGroupRow }>>('deptsTpl');
  readonly createdTpl = viewChild<TemplateRef<{ $implicit: UserGroupRow; row: UserGroupRow }>>('createdTpl');
  readonly actionsTpl = viewChild<TemplateRef<{ $implicit: UserGroupRow; row: UserGroupRow }>>('actionsTpl');

  readonly sortsState = signal<readonly DataTableSort[]>([]);
  readonly trackById = (row: UserGroupRow): string => row.id;

  readonly rows = computed<UserGroupRow[]>(() =>
    this.groups().map(g => {
      const parsed = new Date(g.createdAt);
      return {
        id: g.id,
        name: g.name,
        description: g.description || '',
        memberCount: g.memberCount,
        departmentCount: g.departmentCount,
        createdAt: Number.isNaN(parsed.getTime()) ? String(g.createdAt) : parsed.toISOString(),
        raw: g,
      };
    })
  );

  readonly columns = computed<readonly DataTableColumn<UserGroupRow>[]>(() => [
    {
      key: 'name',
      header: 'Group',
      sortable: true,
      accessor: (row) => sanitizeCsvValue(row.name),
      cellTemplate: this.nameTpl(),
    },
    {
      key: 'description',
      header: 'Description',
      accessor: (row) => sanitizeCsvValue(row.description),
      cellTemplate: this.descTpl(),
    },
    {
      key: 'memberCount',
      header: 'Members',
      sortable: true,
      accessor: (row) => String(row.memberCount),
      cellTemplate: this.membersTpl(),
    },
    {
      key: 'departmentCount',
      header: 'Departments',
      sortable: true,
      accessor: (row) => String(row.departmentCount),
      cellTemplate: this.deptsTpl(),
    },
    {
      key: 'createdAt',
      header: 'Created',
      sortable: true,
      accessor: (row) => this.datePipe.transform(row.createdAt, 'yyyy-MM-dd') ?? '',
      cellTemplate: this.createdTpl(),
    },
    { key: 'actions', header: 'Actions', align: 'end', width: '72px', pinned: 'end', accessor: () => '', cellTemplate: this.actionsTpl() },
  ]);
}
