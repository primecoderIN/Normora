import { Component, input, output } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import {
  FastButtonComponent,
  FastMenuComponent,
  FastMenuItemComponent,
  FastMenuSeparatorComponent,
  FastTagComponent,
} from '@primecoderin/fast-ui-angular';
import { EllipsisVertical } from 'lucide';
import { Department } from '@core/services/department.service';

/**
 * Presentational table component rendering department listings, actions menu, and member counts.
 */
@Component({
  selector: 'app-department-list',
  standalone: true,
  imports: [
    CommonModule,
    DatePipe,
    FastButtonComponent,
    FastMenuComponent,
    FastMenuItemComponent,
    FastMenuSeparatorComponent,
    FastTagComponent,
  ],
  template: `
    <div class="overflow-x-auto custom-scrollbar">
      <table class="w-full text-left text-sm border-collapse">
        <thead>
          <tr class="border-b border-slate-200 dark:border-slate-700">
            <th class="px-6 py-3 font-semibold text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider bg-white dark:bg-slate-900">Department</th>
            <th class="px-6 py-3 font-semibold text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider bg-white dark:bg-slate-900">Description</th>
            <th class="px-6 py-3 font-semibold text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider bg-white dark:bg-slate-900">Employees</th>
            <th class="px-6 py-3 font-semibold text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider bg-white dark:bg-slate-900">Documents</th>
            <th class="px-6 py-3 font-semibold text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider bg-white dark:bg-slate-900">Created</th>
            <th class="px-6 py-3 font-semibold text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider bg-white dark:bg-slate-900 w-16">Actions</th>
          </tr>
        </thead>
        <tbody>
          @for (dept of departments(); track dept.id) {
          <tr class="hover:bg-slate-50 dark:hover:bg-slate-950 transition-colors group border-b border-slate-100 dark:border-slate-800 last:border-0 bg-white dark:bg-slate-900">
            <td class="px-6 py-4 whitespace-nowrap">
              <div class="flex items-center gap-3">
                <div class="flex items-center justify-center flex-none w-9 h-9 rounded-lg font-bold text-base text-white"
                     [style.background-color]="getAvatarColor(dept.name)">
                  {{ dept.name.charAt(0).toUpperCase() }}
                </div>
                <span class="font-semibold text-slate-900 dark:text-white">{{ dept.name }}</span>
              </div>
            </td>
            <td class="px-6 py-4 text-slate-500 dark:text-slate-400">
              <span class="truncate block max-w-55">{{ dept.description || '—' }}</span>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <fast-tag tone="info" size="small">0 employees</fast-tag>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <fast-tag tone="brand" size="small">0 documents</fast-tag>
            </td>
            <td class="px-6 py-4 text-slate-500 dark:text-slate-400 whitespace-nowrap text-sm">
              {{ dept.createdAt | date:'MMM dd, yyyy' }}
            </td>
            <td class="px-6 py-4">
              <fast-menu placement="bottom-end" ariaLabel="Department actions">
                <fast-button
                  slot="trigger"
                  variant="icon"
                  size="small"
                  [icon]="ellipsisIcon"
                  aria-label="Department actions"
                  className="opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-within:opacity-100 transition-opacity"
                />
                <fast-menu-item icon="edit" (selected)="edit.emit(dept)">Edit</fast-menu-item>
                <fast-menu-separator />
                <fast-menu-item icon="delete" tone="danger" (selected)="delete.emit(dept)">Delete</fast-menu-item>
              </fast-menu>
            </td>
          </tr>
          } @empty {
            <tr>
              <td colspan="6" class="px-6 py-8 text-center text-slate-500 dark:text-slate-400 text-sm bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800">
                No departments found.
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `
})
export class DepartmentListComponent {
  protected readonly ellipsisIcon = EllipsisVertical;

  departments = input.required<Department[]>();
  edit = output<Department>();
  delete = output<Department>();

  private readonly avatarColors = [
    '#e11d48', '#db2777', '#9333ea', '#7c3aed',
    '#2563eb', '#0891b2', '#059669', '#d97706'
  ];

  getAvatarColor(name: string): string {
    const idx = name.charCodeAt(0) % this.avatarColors.length;
    return this.avatarColors[idx];
  }
}
